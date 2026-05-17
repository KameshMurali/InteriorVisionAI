import AsyncStorage from "@react-native-async-storage/async-storage";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PropsWithChildren } from "react";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

import type {
  CreateRoomInput,
  DesignPresetId,
  FurnitureDefinition,
  ProjectModel,
  RoomModel,
  RoomObject,
} from "@/Models/domain";
import { normalizeProjectRendering } from "@/Resources/Assets/renderWorkflows";
import { stylePresets } from "@/Resources/Assets/stylePresets";
import { services } from "@/Services";
import { useIsMountedRef } from "@/Core/Hooks/useIsMountedRef";
import { duplicatePolygon, deriveRoomDimensions } from "@/Utilities/geometry";
import { createId } from "@/Utilities/id";

const draftStorageKey = (projectId: string) => `ivai.project.draft.${projectId}`;

interface ProjectEditorContextValue {
  project: ProjectModel | null;
  selectedRoom: RoomModel | null;
  selectedRoomId?: string;
  isLoading: boolean;
  isSaving: boolean;
  isDirty: boolean;
  lastSavedAt?: string;
  saveNow: () => Promise<void>;
  setProjectMeta: (patch: Partial<ProjectModel>) => void;
  selectRoom: (roomId?: string) => void;
  addRoom: (input: CreateRoomInput) => void;
  updateRoom: (roomId: string, patch: Partial<RoomModel>) => void;
  deleteRoom: (roomId: string) => void;
  duplicateRoom: (roomId: string) => void;
  applyPresetToRoom: (roomId: string, presetId: DesignPresetId) => void;
  addObjectFromFurniture: (roomId: string, definition: FurnitureDefinition) => void;
  updateObject: (roomId: string, objectId: string, patch: Partial<RoomObject>) => void;
  duplicateObject: (roomId: string, objectId: string) => void;
  deleteObject: (roomId: string, objectId: string) => void;
}

const ProjectEditorContext = createContext<ProjectEditorContextValue | null>(null);

const createRoomFromInput = (projectId: string, input: CreateRoomInput): RoomModel => {
  const now = new Date().toISOString();

  return {
    id: createId("room"),
    projectId,
    name: input.name,
    type: input.type,
    polygonPoints: input.polygonPoints,
    dimensions: deriveRoomDimensions(input.polygonPoints),
    wallHeight: input.wallHeight ?? 3,
    ceilingHeight: input.ceilingHeight ?? 3,
    floorHeight: input.floorHeight ?? 0,
    wallThickness: 0.18,
    doorCount: 1,
    windowCount: 1,
    wallColor: "#F7F2EB",
    ceilingColor: "#FFF9F2",
    floorColor: "#E9E0D2",
    objects: [],
    createdAt: now,
    updatedAt: now,
  };
};

export const ProjectEditorProvider = ({
  projectId,
  children,
}: PropsWithChildren<{ projectId: string }>) => {
  const isMountedRef = useIsMountedRef();
  const queryClient = useQueryClient();
  const [project, setProject] = useState<ProjectModel | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | undefined>();
  const [isDirty, setIsDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | undefined>();

  const query = useQuery({
    queryKey: ["project", projectId],
    queryFn: async () => {
      const [remoteProject, localDraftRaw] = await Promise.all([
        services.projectService.getProject(projectId),
        AsyncStorage.getItem(draftStorageKey(projectId)),
      ]);

      const localDraft = localDraftRaw ? (JSON.parse(localDraftRaw) as ProjectModel) : null;
      const project = localDraft ?? remoteProject;
      return project ? normalizeProjectRendering(project) : null;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (draft: ProjectModel) => services.projectService.saveProject(draft),
    onSuccess: async (savedProject) => {
      if (!isMountedRef.current) {
        return;
      }

      setProject(savedProject);
      setIsDirty(false);
      setLastSavedAt(savedProject.updatedAt);
      await AsyncStorage.setItem(draftStorageKey(projectId), JSON.stringify(savedProject));
      queryClient.setQueryData(["project", projectId], savedProject);
      queryClient.invalidateQueries({ queryKey: ["projects", savedProject.userId] });
    },
  });

  useEffect(() => {
    if (!query.data) {
      return;
    }

    setProject(query.data);
    setSelectedRoomId(query.data.recentRoomId ?? query.data.rooms[0]?.id);
    setLastSavedAt(query.data.updatedAt);
    setIsDirty(false);
  }, [query.data]);

  useEffect(() => {
    if (!project) {
      return;
    }

    const timer = setTimeout(() => {
      AsyncStorage.setItem(draftStorageKey(project.id), JSON.stringify(project)).catch(() => {
        // Local draft persistence is best-effort only.
      });
    }, 500);

    return () => clearTimeout(timer);
  }, [project]);

  useEffect(() => {
    if (!project || !isDirty) {
      return;
    }

    const timer = setInterval(() => {
      saveMutation.mutate(project);
    }, 30_000);

    return () => clearInterval(timer);
  }, [isDirty, project, saveMutation]);

  const updateProject = (updater: (current: ProjectModel) => ProjectModel) => {
    setProject((current) => {
      if (!current) {
        return current;
      }

      const nextProject = updater(current);
      setIsDirty(true);
      return {
        ...nextProject,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const value = useMemo<ProjectEditorContextValue>(
    () => ({
      project,
      selectedRoom: project?.rooms.find((room) => room.id === selectedRoomId) ?? null,
      selectedRoomId,
      isLoading: query.isLoading && !project,
      isSaving: saveMutation.isPending,
      isDirty,
      lastSavedAt,
      saveNow: async () => {
        if (project) {
          await saveMutation.mutateAsync(project);
        }
      },
      setProjectMeta: (patch) => {
        updateProject((current) => ({
          ...current,
          ...patch,
        }));
      },
      selectRoom: (roomId) => {
        setSelectedRoomId(roomId);
        setProject((current) =>
          current && current.recentRoomId !== roomId
            ? {
                ...current,
                recentRoomId: roomId,
              }
            : current,
        );
      },
      addRoom: (input) => {
        if (!project) {
          return;
        }

        const room = createRoomFromInput(project.id, input);
        updateProject((current) => ({
          ...current,
          recentRoomId: room.id,
          status: "in_progress",
          rooms: [...current.rooms, room],
        }));
        setSelectedRoomId(room.id);
      },
      updateRoom: (roomId, patch) => {
        updateProject((current) => ({
          ...current,
          rooms: current.rooms.map((room) =>
            room.id === roomId
              ? {
                  ...room,
                  ...patch,
                  dimensions: patch.polygonPoints
                    ? deriveRoomDimensions(patch.polygonPoints)
                    : room.dimensions,
                  updatedAt: new Date().toISOString(),
                }
              : room,
          ),
        }));
      },
      deleteRoom: (roomId) => {
        updateProject((current) => ({
          ...current,
          rooms: current.rooms.filter((room) => room.id !== roomId),
          recentRoomId:
            current.recentRoomId === roomId
              ? current.rooms.find((room) => room.id !== roomId)?.id
              : current.recentRoomId,
        }));
        setSelectedRoomId((current) => (current === roomId ? undefined : current));
      },
      duplicateRoom: (roomId) => {
        updateProject((current) => {
          const sourceRoom = current.rooms.find((room) => room.id === roomId);
          if (!sourceRoom) {
            return current;
          }

          const now = new Date().toISOString();
          const duplicatedRoomId = createId("room");
          const duplicatedRoom: RoomModel = {
            ...sourceRoom,
            id: duplicatedRoomId,
            name: `${sourceRoom.name} Copy`,
            polygonPoints: duplicatePolygon(sourceRoom.polygonPoints),
            objects: sourceRoom.objects.map((item) => ({
              ...item,
              id: createId("object"),
              roomId: duplicatedRoomId,
              position: {
                ...item.position,
                x: item.position.x + 0.2,
                z: item.position.z + 0.2,
              },
            })),
            createdAt: now,
            updatedAt: now,
          };

          setSelectedRoomId(duplicatedRoom.id);

          return {
            ...current,
            recentRoomId: duplicatedRoom.id,
            rooms: [...current.rooms, duplicatedRoom],
          };
        });
      },
      applyPresetToRoom: (roomId, presetId) => {
        const preset = stylePresets.find((item) => item.id === presetId);
        if (!preset) {
          return;
        }

        updateProject((current) => ({
          ...current,
          stylePresetId: presetId,
          rooms: current.rooms.map((room) =>
            room.id === roomId
              ? {
                  ...room,
                  presetId,
                  wallColor: preset.wallColor,
                  ceilingColor: preset.ceilingColor,
                  floorMaterialId: preset.floorMaterialId,
                  wallMaterialId: preset.wallMaterialId,
                }
              : room,
          ),
        }));
      },
      addObjectFromFurniture: (roomId, definition) => {
        const now = new Date().toISOString();
        const object: RoomObject = {
          id: createId("object"),
          roomId,
          category: definition.category,
          name: definition.name,
          primitive: definition.primitive,
          size: definition.size,
          position: { x: 0, y: definition.size.height / 2, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          scale: { x: 1, y: 1, z: 1 },
          materialId: definition.defaultMaterialId,
          color: definition.defaultColor,
          locked: false,
          createdAt: now,
          updatedAt: now,
        };

        updateProject((current) => ({
          ...current,
          recentRoomId: roomId,
          rooms: current.rooms.map((room) =>
            room.id === roomId
              ? {
                  ...room,
                  objects: [...room.objects, object],
                  updatedAt: now,
                }
              : room,
          ),
        }));
      },
      updateObject: (roomId, objectId, patch) => {
        updateProject((current) => ({
          ...current,
          rooms: current.rooms.map((room) =>
            room.id === roomId
              ? {
                  ...room,
                  objects: room.objects.map((item) =>
                    item.id === objectId
                      ? {
                          ...item,
                          ...patch,
                          updatedAt: new Date().toISOString(),
                        }
                      : item,
                  ),
                }
              : room,
          ),
        }));
      },
      duplicateObject: (roomId, objectId) => {
        updateProject((current) => ({
          ...current,
          rooms: current.rooms.map((room) => {
            if (room.id !== roomId) {
              return room;
            }

            const sourceObject = room.objects.find((item) => item.id === objectId);
            if (!sourceObject) {
              return room;
            }

            return {
              ...room,
              objects: [
                ...room.objects,
                {
                  ...sourceObject,
                  id: createId("object"),
                  position: {
                    ...sourceObject.position,
                    x: sourceObject.position.x + 0.3,
                    z: sourceObject.position.z + 0.3,
                  },
                },
              ],
            };
          }),
        }));
      },
      deleteObject: (roomId, objectId) => {
        updateProject((current) => ({
          ...current,
          rooms: current.rooms.map((room) =>
            room.id === roomId
              ? {
                  ...room,
                  objects: room.objects.filter((item) => item.id !== objectId),
                }
              : room,
          ),
        }));
      },
    }),
    [isDirty, lastSavedAt, project, query.isLoading, saveMutation, selectedRoomId],
  );

  return <ProjectEditorContext.Provider value={value}>{children}</ProjectEditorContext.Provider>;
};

export const useProjectEditor = () => {
  const value = useContext(ProjectEditorContext);
  if (!value) {
    throw new Error("useProjectEditor must be used inside ProjectEditorProvider.");
  }

  return value;
};
