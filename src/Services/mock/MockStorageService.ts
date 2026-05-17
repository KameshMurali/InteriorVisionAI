import * as FileSystem from "expo-file-system/legacy";

import type { FloorPlanAsset } from "@/Models/domain";
import type { LocalFileInput, StorageService } from "@/Services/contracts";
import { createId } from "@/Utilities/id";

export class MockStorageService implements StorageService {
  async saveFloorPlanAsset(input: LocalFileInput): Promise<FloorPlanAsset> {
    const uploadDirectory = `${FileSystem.documentDirectory}uploads/`;
    await FileSystem.makeDirectoryAsync(uploadDirectory, { intermediates: true });

    const extension = input.name.split(".").pop() ?? "dat";
    const targetPath = `${uploadDirectory}${createId("floorplan")}.${extension}`;

    if (input.uri.startsWith("file://")) {
      await FileSystem.copyAsync({
        from: input.uri,
        to: targetPath,
      });
    }

    return {
      id: createId("asset"),
      uri: input.uri.startsWith("file://") ? targetPath : input.uri,
      fileName: input.name,
      mimeType: input.mimeType,
      sizeInBytes: input.sizeInBytes,
      source: input.source,
      uploadedAt: new Date().toISOString(),
    };
  }
}
