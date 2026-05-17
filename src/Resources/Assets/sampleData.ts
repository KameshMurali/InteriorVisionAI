import type {
  CreateProjectInput,
  FloorPlanAsset,
  ProjectModel,
  PropertyType,
  RoomModel,
  RoomType,
  UserProfile,
} from "@/Models/domain";
import {
  createMockRenderVariants,
  normalizeProjectRendering,
} from "@/Resources/Assets/renderWorkflows";
import { materialCatalog } from "@/Resources/Textures/materialCatalog";
import { createId } from "@/Utilities/id";
import { deriveRoomDimensions } from "@/Utilities/geometry";

const createRoom = ({
  projectId,
  name,
  type,
  polygonPoints,
}: {
  projectId: string;
  name: string;
  type: RoomType;
  polygonPoints: { x: number; y: number }[];
}): RoomModel => {
  const now = new Date().toISOString();

  return {
    id: createId("room"),
    projectId,
    name,
    type,
    polygonPoints,
    dimensions: deriveRoomDimensions(polygonPoints),
    wallHeight: 3,
    ceilingHeight: 3,
    floorHeight: 0,
    wallThickness: 0.18,
    doorCount: 1,
    windowCount: 2,
    floorMaterialId: materialCatalog[4]?.id,
    wallMaterialId: materialCatalog[5]?.id,
    ceilingMaterialId: materialCatalog[8]?.id,
    wallColor: "#F7F2EB",
    ceilingColor: "#FFF9F2",
    floorColor: "#E9E0D2",
    objects: [],
    createdAt: now,
    updatedAt: now,
  };
};

export const sampleUser = (): UserProfile => ({
  id: "demo-user",
  name: "Ayesha Rahman",
  email: "demo@interiorvision.ai",
  createdAt: new Date().toISOString(),
});

export const createSampleFloorPlanAsset = (): FloorPlanAsset => ({
  id: createId("asset"),
  uri: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
  fileName: "villa-floorplan-reference.jpg",
  mimeType: "image/jpeg",
  source: "gallery",
  uploadedAt: new Date().toISOString(),
});

export const createSampleProject = (
  userId: string,
  propertyType: PropertyType = "villa",
): ProjectModel => {
  const projectId = createId("project");
  const now = new Date().toISOString();
  const floorPlan = createSampleFloorPlanAsset();
  const livingRoom = createRoom({
    projectId,
    name: "Grand Living Room",
    type: "living_room",
    polygonPoints: [
      { x: 80, y: 90 },
      { x: 330, y: 90 },
      { x: 330, y: 260 },
      { x: 80, y: 260 },
    ],
  });
  const kitchen = createRoom({
    projectId,
    name: "Open Kitchen",
    type: "kitchen",
    polygonPoints: [
      { x: 360, y: 90 },
      { x: 530, y: 90 },
      { x: 530, y: 220 },
      { x: 360, y: 220 },
    ],
  });

  const project = normalizeProjectRendering({
    id: projectId,
    userId,
    projectName: "Palm Jumeirah Villa",
    propertyType,
    status: "in_progress",
    notes: "4 bedroom villa, open kitchen, modern luxury theme.",
    dimensionsNote: "Approx. 720 sqm built-up area",
    floorPlan,
    thumbnailUrl: floorPlan.uri,
    recentRoomId: livingRoom.id,
    stylePresetId: "modern_luxury",
    workflow: "whole_home",
    targetRoomType: "living_room",
    designGoals: [
      "Consistent design language across rooms",
      "Luxury presentation visuals for clients",
      "Material continuity from living to kitchen",
    ],
    deliverables: ["still_render", "alt_variations", "material_board", "furniture_plan"],
    rooms: [livingRoom, kitchen],
    createdAt: now,
    updatedAt: now,
  });

  return {
    ...project,
    renderVariants: createMockRenderVariants(project, 3),
  };
};

export const createBlankProject = (
  userId: string,
  input: CreateProjectInput,
): ProjectModel => {
  const now = new Date().toISOString();

  return normalizeProjectRendering({
    id: createId("project"),
    userId,
    projectName: input.projectName,
    propertyType: input.propertyType,
    status: "draft",
    notes: input.notes,
    dimensionsNote: input.dimensionsNote,
    floorPlan: input.floorPlan,
    thumbnailUrl: input.floorPlan?.mimeType.startsWith("image/")
      ? input.floorPlan.uri
      : undefined,
    stylePresetId: input.stylePresetId,
    workflow: input.workflow,
    targetRoomType: input.targetRoomType,
    designGoals: input.designGoals,
    deliverables: input.deliverables,
    rooms: [],
    createdAt: now,
    updatedAt: now,
  });
};
