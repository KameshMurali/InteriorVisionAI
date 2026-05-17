import { Stack, useLocalSearchParams } from "expo-router";

import { ProjectEditorProvider } from "@/Features/ProjectWorkspace/ProjectEditorContext";

export default function ProjectLayout() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const projectId = Array.isArray(params.id) ? params.id[0] : params.id;

  if (!projectId) {
    return null;
  }

  return (
    <ProjectEditorProvider projectId={projectId}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen
          name="rooms"
          options={{
            presentation: "fullScreenModal",
            animation: "slide_from_bottom",
          }}
        />
        <Stack.Screen
          name="floor-plan"
          options={{
            presentation: "fullScreenModal",
            animation: "slide_from_bottom",
          }}
        />
        <Stack.Screen
          name="plan-inspect"
          options={{
            animation: "slide_from_right",
          }}
        />
        <Stack.Screen
          name="plan-rooms"
          options={{
            animation: "slide_from_right",
          }}
        />
      </Stack>
    </ProjectEditorProvider>
  );
}
