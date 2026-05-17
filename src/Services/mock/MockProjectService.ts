import AsyncStorage from "@react-native-async-storage/async-storage";

import type { ProjectService } from "@/Services/contracts";
import type { CreateProjectInput, ProjectModel } from "@/Models/domain";
import { createBlankProject, createSampleProject } from "@/Resources/Assets/sampleData";
import { normalizeProjectRendering } from "@/Resources/Assets/renderWorkflows";

const PROJECTS_KEY = "ivai.mock.projects";

const loadProjects = async (): Promise<ProjectModel[]> => {
  const existing = await AsyncStorage.getItem(PROJECTS_KEY);
  return existing ? (JSON.parse(existing) as ProjectModel[]) : [];
};

const saveProjects = async (projects: ProjectModel[]) =>
  AsyncStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));

export class MockProjectService implements ProjectService {
  async listProjects(userId: string) {
    const projects = await loadProjects();

    if (projects.length === 0) {
      const sampleProject = createSampleProject(userId);
      await saveProjects([sampleProject]);
      return [sampleProject];
    }

    return projects
      .filter((project) => project.userId === userId)
      .map(normalizeProjectRendering)
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  }

  async getProject(projectId: string) {
    const projects = await loadProjects();
    const project = projects.find((entry) => entry.id === projectId) ?? null;
    return project ? normalizeProjectRendering(project) : null;
  }

  async createProject(userId: string, input: CreateProjectInput) {
    const projects = await loadProjects();
    const project = createBlankProject(userId, input);
    const nextProjects = [project, ...projects];
    await saveProjects(nextProjects);
    return project;
  }

  async saveProject(project: ProjectModel) {
    const projects = await loadProjects();
    const nextProjects = [...projects];
    const index = nextProjects.findIndex((entry) => entry.id === project.id);

    const updated = normalizeProjectRendering({
      ...project,
      updatedAt: new Date().toISOString(),
    });

    if (index >= 0) {
      nextProjects[index] = updated;
    } else {
      nextProjects.unshift(updated);
    }

    await saveProjects(nextProjects);
    return updated;
  }

  async deleteProject(projectId: string) {
    const projects = await loadProjects();
    await saveProjects(projects.filter((project) => project.id !== projectId));
  }
}
