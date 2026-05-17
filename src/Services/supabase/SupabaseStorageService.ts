import { decode } from "base64-arraybuffer";
import * as FileSystem from "expo-file-system/legacy";

import type { FloorPlanAsset } from "@/Models/domain";
import type { LocalFileInput, StorageService } from "@/Services/contracts";
import { supabase } from "@/Services/supabase/client";
import { createId } from "@/Utilities/id";

const ensureClient = () => {
  if (!supabase) {
    throw new Error("Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_* env vars.");
  }

  return supabase;
};

export class SupabaseStorageService implements StorageService {
  async saveFloorPlanAsset(input: LocalFileInput): Promise<FloorPlanAsset> {
    const client = ensureClient();
    const path = `${createId("floorplan")}-${input.name}`;

    const base64 = await FileSystem.readAsStringAsync(input.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const { error } = await client.storage
      .from("project-assets")
      .upload(path, decode(base64), {
        contentType: input.mimeType,
        upsert: true,
      });

    if (error) {
      throw new Error(error.message);
    }

    const {
      data: { publicUrl },
    } = client.storage.from("project-assets").getPublicUrl(path);

    return {
      id: createId("asset"),
      uri: publicUrl,
      fileName: input.name,
      mimeType: input.mimeType,
      sizeInBytes: input.sizeInBytes,
      source: input.source,
      uploadedAt: new Date().toISOString(),
    };
  }
}
