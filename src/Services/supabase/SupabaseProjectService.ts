import type { CreateProjectInput, ProjectModel, RoomModel, RoomObject } from "@/Models/domain";
import { normalizeProjectRendering } from "@/Resources/Assets/renderWorkflows";
import type { ProjectService } from "@/Services/contracts";
import { createBlankProject } from "@/Resources/Assets/sampleData";
import { supabase } from "@/Services/supabase/client";

const ensureClient = () => {
  if (!supabase) {
    throw new Error("Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_* env vars.");
  }

  return supabase;
};

const mapRoomObject = (item: any): RoomObject => ({
  id: item.id,
  roomId: item.room_id,
  category: item.category,
  name: item.name,
  modelUrl: item.model_url ?? undefined,
  primitive: item.primitive,
  size: item.size,
  position: item.position,
  rotation: item.rotation,
  scale: item.scale,
  materialId: item.material_id ?? undefined,
  color: item.color,
  locked: item.locked,
  metadata: item.metadata ?? {},
  createdAt: item.created_at,
  updatedAt: item.updated_at,
});

const mapRoom = (room: any, objects: RoomObject[]): RoomModel => ({
  id: room.id,
  projectId: room.project_id,
  name: room.name,
  type: room.type,
  polygonPoints: room.polygon_points,
  dimensions: room.dimensions,
  wallHeight: room.wall_height,
  ceilingHeight: room.ceiling_height,
  floorHeight: room.floor_height,
  wallThickness: room.wall_thickness,
  doorCount: room.door_count,
  windowCount: room.window_count,
  floorMaterialId: room.floor_material_id ?? undefined,
  wallMaterialId: room.wall_material_id ?? undefined,
  ceilingMaterialId: room.ceiling_material_id ?? undefined,
  wallColor: room.wall_color,
  ceilingColor: room.ceiling_color,
  floorColor: room.floor_color,
  presetId: room.preset_id ?? undefined,
  notes: room.notes ?? undefined,
  objects,
  createdAt: room.created_at,
  updatedAt: room.updated_at,
});

export class SupabaseProjectService implements ProjectService {
  async listProjects(userId: string) {
    const client = ensureClient();
    const { data, error } = await client
      .from("projects")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []).map((project) =>
      normalizeProjectRendering({
        id: project.id,
        userId: project.user_id,
        projectName: project.project_name,
        propertyType: project.property_type,
        status: project.status,
        notes: project.notes ?? "",
        dimensionsNote: project.dimensions_note ?? undefined,
        floorPlan: project.floor_plan_url
          ? {
              id: `${project.id}-floorplan`,
              uri: project.floor_plan_url,
              fileName: "floorplan",
              mimeType: "application/octet-stream",
              source: "document",
              uploadedAt: project.updated_at,
            }
          : undefined,
        thumbnailUrl: project.thumbnail_url ?? undefined,
        recentRoomId: project.last_selected_room_id ?? undefined,
        stylePresetId: project.style_preset_id ?? undefined,
        rooms: [],
        createdAt: project.created_at,
        updatedAt: project.updated_at,
      }),
    ) satisfies ProjectModel[];
  }

  async getProject(projectId: string) {
    const client = ensureClient();
    const { data: project, error: projectError } = await client
      .from("projects")
      .select("*")
      .eq("id", projectId)
      .single();

    if (projectError) {
      if (projectError.code === "PGRST116") {
        return null;
      }
      throw new Error(projectError.message);
    }

    const { data: rooms, error: roomsError } = await client
      .from("project_rooms")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true });

    if (roomsError) {
      throw new Error(roomsError.message);
    }

    const roomIds = (rooms ?? []).map((room) => room.id);
    const { data: objects, error: objectsError } = await client
      .from("room_objects")
      .select("*")
      .in("room_id", roomIds.length ? roomIds : [""]);

    if (objectsError) {
      throw new Error(objectsError.message);
    }

    const mappedObjects = (objects ?? []).map(mapRoomObject);
    const mappedRooms = (rooms ?? []).map((room) =>
      mapRoom(
        room,
        mappedObjects.filter((item) => item.roomId === room.id),
      ),
    );

    return normalizeProjectRendering({
      id: project.id,
      userId: project.user_id,
      projectName: project.project_name,
      propertyType: project.property_type,
      status: project.status,
      notes: project.notes ?? "",
      dimensionsNote: project.dimensions_note ?? undefined,
      floorPlan: project.floor_plan_url
        ? {
            id: `${project.id}-floorplan`,
            uri: project.floor_plan_url,
            fileName: "floorplan",
            mimeType: "application/octet-stream",
            source: "document",
            uploadedAt: project.updated_at,
          }
        : undefined,
      thumbnailUrl: project.thumbnail_url ?? undefined,
      recentRoomId: project.last_selected_room_id ?? undefined,
      stylePresetId: project.style_preset_id ?? undefined,
      rooms: mappedRooms,
      createdAt: project.created_at,
      updatedAt: project.updated_at,
    } satisfies ProjectModel);
  }

  async createProject(userId: string, input: CreateProjectInput) {
    const project = createBlankProject(userId, input);
    return this.saveProject(project);
  }

  async saveProject(project: ProjectModel) {
    const client = ensureClient();
    const now = new Date().toISOString();
    const normalizedProject = {
      id: project.id,
      user_id: project.userId,
      project_name: project.projectName,
      property_type: project.propertyType,
      floor_plan_url: project.floorPlan?.uri ?? null,
      thumbnail_url: project.thumbnailUrl ?? null,
      status: project.status,
      notes: project.notes,
      dimensions_note: project.dimensionsNote ?? null,
      last_selected_room_id: project.recentRoomId ?? null,
      style_preset_id: project.stylePresetId ?? null,
      created_at: project.createdAt,
      updated_at: now,
    };

    const { error: projectError } = await client.from("projects").upsert(normalizedProject);
    if (projectError) {
      throw new Error(projectError.message);
    }

    const rooms = project.rooms.map((room) => ({
      id: room.id,
      project_id: room.projectId,
      name: room.name,
      type: room.type,
      polygon_points: room.polygonPoints,
      dimensions: room.dimensions,
      wall_height: room.wallHeight,
      ceiling_height: room.ceilingHeight,
      floor_height: room.floorHeight,
      wall_thickness: room.wallThickness,
      door_count: room.doorCount,
      window_count: room.windowCount,
      floor_material_id: room.floorMaterialId ?? null,
      wall_material_id: room.wallMaterialId ?? null,
      ceiling_material_id: room.ceilingMaterialId ?? null,
      wall_color: room.wallColor,
      ceiling_color: room.ceilingColor,
      floor_color: room.floorColor,
      preset_id: room.presetId ?? null,
      notes: room.notes ?? null,
      created_at: room.createdAt,
      updated_at: now,
    }));

    const { error: roomsError } = await client.from("project_rooms").upsert(rooms);
    if (roomsError) {
      throw new Error(roomsError.message);
    }

    const objects = project.rooms.flatMap((room) =>
      room.objects.map((item) => ({
        id: item.id,
        room_id: room.id,
        category: item.category,
        name: item.name,
        model_url: item.modelUrl ?? null,
        primitive: item.primitive,
        size: item.size,
        position: item.position,
        rotation: item.rotation,
        scale: item.scale,
        material_id: item.materialId ?? null,
        color: item.color,
        locked: item.locked,
        metadata: item.metadata ?? {},
        created_at: item.createdAt,
        updated_at: now,
      })),
    );

    if (objects.length) {
      const { error: objectsError } = await client.from("room_objects").upsert(objects);
      if (objectsError) {
        throw new Error(objectsError.message);
      }
    }

    return normalizeProjectRendering({
      ...project,
      updatedAt: now,
      rooms: project.rooms.map((room) => ({
        ...room,
        updatedAt: now,
        objects: room.objects.map((item) => ({
          ...item,
          updatedAt: now,
        })),
      })),
    });
  }

  async deleteProject(projectId: string) {
    const client = ensureClient();
    const { error } = await client.from("projects").delete().eq("id", projectId);
    if (error) {
      throw new Error(error.message);
    }
  }
}
