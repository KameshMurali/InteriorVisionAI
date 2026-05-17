import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import type {
  DesignPresetId,
  FloorPlanAsset,
  PropertyType,
  RenderDeliverable,
  RenderWorkflow,
  RoomType,
} from "@/Models/domain";
import { useAuth } from "@/Core/Auth/AuthContext";
import {
  getRecommendedDeliverables,
  getRenderWorkflowDefinition,
  getSuggestedDesignGoals,
} from "@/Resources/Assets/renderWorkflows";
import { services } from "@/Services";
import { sanitizeProjectName } from "@/Utilities/validation";

export const useCreateProjectViewModel = () => {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const [projectName, setProjectName] = useState("");
  const [propertyType, setPropertyType] = useState<PropertyType>("villa");
  const [notes, setNotes] = useState("");
  const [dimensionsNote, setDimensionsNote] = useState("");
  const [floorPlan, setFloorPlan] = useState<FloorPlanAsset | undefined>();
  const [workflow, setWorkflowState] = useState<RenderWorkflow>("interior_redesign");
  const [targetRoomType, setTargetRoomType] = useState<RoomType>("living_room");
  const [stylePresetId, setStylePresetId] = useState<DesignPresetId>("modern_luxury");
  const [designGoals, setDesignGoals] = useState<string[]>(
    getSuggestedDesignGoals("interior_redesign"),
  );
  const [deliverables, setDeliverables] = useState<RenderDeliverable[]>(
    getRecommendedDeliverables("interior_redesign"),
  );

  const createProjectMutation = useMutation({
    mutationFn: async () => {
      if (!session?.user.id) {
        throw new Error("Please sign in before creating a project.");
      }

      return services.projectService.createProject(session.user.id, {
        projectName: sanitizeProjectName(projectName) || "Untitled Project",
        propertyType,
        notes,
        dimensionsNote,
        floorPlan,
        stylePresetId,
        workflow,
        targetRoomType,
        designGoals,
        deliverables,
      });
    },
    onSuccess: async (project) => {
      await queryClient.invalidateQueries({ queryKey: ["projects", session?.user.id] });
      return project;
    },
  });

  const setWorkflow = (nextWorkflow: RenderWorkflow) => {
    const definition = getRenderWorkflowDefinition(nextWorkflow);
    setWorkflowState(nextWorkflow);
    setTargetRoomType((currentRoom) =>
      definition.suggestedRoomTypes.includes(currentRoom)
        ? currentRoom
        : definition.suggestedRoomTypes[0] ?? "living_room",
    );
    setDesignGoals(getSuggestedDesignGoals(nextWorkflow));
    setDeliverables(getRecommendedDeliverables(nextWorkflow));
  };

  const toggleDesignGoal = (goal: string) => {
    setDesignGoals((current) =>
      current.includes(goal) ? current.filter((item) => item !== goal) : [...current, goal],
    );
  };

  const toggleDeliverable = (deliverable: RenderDeliverable) => {
    setDeliverables((current) =>
      current.includes(deliverable)
        ? current.filter((item) => item !== deliverable)
        : [...current, deliverable],
    );
  };

  return {
    form: {
      projectName,
      propertyType,
      notes,
      dimensionsNote,
      floorPlan,
      workflow,
      targetRoomType,
      stylePresetId,
      designGoals,
      deliverables,
    },
    setProjectName,
    setPropertyType,
    setNotes,
    setDimensionsNote,
    setFloorPlan,
    setWorkflow,
    setTargetRoomType,
    setStylePresetId,
    toggleDesignGoal,
    toggleDeliverable,
    createProject: createProjectMutation.mutateAsync,
    isSubmitting: createProjectMutation.isPending,
  };
};
