import type {
  AuthSession,
  CreateProjectInput,
  FloorPlanAsset,
  FloorPlanSource,
  ProjectModel,
  UserProfile,
} from "@/Models/domain";

export interface LocalFileInput {
  uri: string;
  name: string;
  mimeType: string;
  sizeInBytes?: number;
  source: FloorPlanSource;
}

export interface AuthService {
  getCurrentSession(): Promise<AuthSession | null>;
  signIn(input: { email: string; password: string }): Promise<AuthSession>;
  signUp(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<AuthSession>;
  resetPassword(email: string): Promise<void>;
  signOut(): Promise<void>;
  updateProfile(input: Partial<Pick<UserProfile, "name" | "avatarUrl">>): Promise<UserProfile>;
}

export interface ProjectService {
  listProjects(userId: string): Promise<ProjectModel[]>;
  getProject(projectId: string): Promise<ProjectModel | null>;
  createProject(userId: string, input: CreateProjectInput): Promise<ProjectModel>;
  saveProject(project: ProjectModel): Promise<ProjectModel>;
  deleteProject(projectId: string): Promise<void>;
}

export interface StorageService {
  saveFloorPlanAsset(input: LocalFileInput): Promise<FloorPlanAsset>;
}

export interface ExportService {
  exportProjectSummaryPdf(project: ProjectModel): Promise<string>;
  exportSelectionsJson(project: ProjectModel): Promise<string>;
}

export interface ServiceContainer {
  authService: AuthService;
  projectService: ProjectService;
  storageService: StorageService;
  exportService: ExportService;
}
