import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/Core/Auth/AuthContext";
import { services } from "@/Services";

export const useDashboardViewModel = () => {
  const { session } = useAuth();

  const projectsQuery = useQuery({
    enabled: Boolean(session?.user.id),
    queryKey: ["projects", session?.user.id],
    queryFn: () => services.projectService.listProjects(session!.user.id),
  });

  return {
    projects: projectsQuery.data ?? [],
    isLoading: projectsQuery.isLoading,
    refetchProjects: projectsQuery.refetch,
  };
};
