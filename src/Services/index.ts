import type { ServiceContainer } from "@/Services/contracts";
import { LocalExportService } from "@/Services/mock/LocalExportService";
import { MockAuthService } from "@/Services/mock/MockAuthService";
import { MockProjectService } from "@/Services/mock/MockProjectService";
import { MockStorageService } from "@/Services/mock/MockStorageService";
import { SupabaseAuthService } from "@/Services/supabase/SupabaseAuthService";
import { SupabaseProjectService } from "@/Services/supabase/SupabaseProjectService";
import { SupabaseStorageService } from "@/Services/supabase/SupabaseStorageService";
import { isSupabaseConfigured } from "@/Services/supabase/client";

const useSupabase = process.env.EXPO_PUBLIC_USE_SUPABASE === "true" && isSupabaseConfigured;

export const services: ServiceContainer = {
  authService: useSupabase ? new SupabaseAuthService() : new MockAuthService(),
  projectService: useSupabase ? new SupabaseProjectService() : new MockProjectService(),
  storageService: useSupabase ? new SupabaseStorageService() : new MockStorageService(),
  exportService: new LocalExportService(),
};
