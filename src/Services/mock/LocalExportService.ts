import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import type { ExportService } from "@/Services/contracts";
import type { ProjectModel } from "@/Models/domain";
import { materialCatalog } from "@/Resources/Textures/materialCatalog";
import { createId } from "@/Utilities/id";

const makeSummaryHtml = (project: ProjectModel) => {
  const materials = new Set<string>();
  const furniture = new Set<string>();

  project.rooms.forEach((room) => {
    if (room.floorMaterialId) {
      const material = materialCatalog.find((entry) => entry.id === room.floorMaterialId);
      if (material) {
        materials.add(material.name);
      }
    }

    room.objects.forEach((item) => {
      furniture.add(item.name);
    });
  });

  return `
  <html>
    <body style="font-family: -apple-system, Helvetica, Arial, sans-serif; padding: 24px; color: #1e1d1a;">
      <h1 style="margin-bottom: 4px;">${project.projectName}</h1>
      <p style="color: #72553A; margin-top: 0;">InteriorVision AI Project Summary</p>
      <p><strong>Property type:</strong> ${project.propertyType}</p>
      <p><strong>Status:</strong> ${project.status}</p>
      <p><strong>Notes:</strong> ${project.notes || "No notes yet"}</p>
      <h2>Rooms</h2>
      <ul>
        ${project.rooms
          .map(
            (room) =>
              `<li><strong>${room.name}</strong> · ${room.dimensions.area} sqm · ${room.objects.length} placed object(s)</li>`,
          )
          .join("")}
      </ul>
      <h2>Selected Materials</h2>
      <p>${Array.from(materials).join(", ") || "Not selected yet"}</p>
      <h2>Selected Furniture</h2>
      <p>${Array.from(furniture).join(", ") || "Not selected yet"}</p>
    </body>
  </html>
  `;
};

export class LocalExportService implements ExportService {
  async exportProjectSummaryPdf(project: ProjectModel) {
    const result = await Print.printToFileAsync({
      html: makeSummaryHtml(project),
      base64: false,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(result.uri);
    }

    return result.uri;
  }

  async exportSelectionsJson(project: ProjectModel) {
    const payload = JSON.stringify(project, null, 2);
    const exportUri = `${FileSystem.cacheDirectory}${createId("export")}.json`;
    await FileSystem.writeAsStringAsync(exportUri, payload);

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(exportUri, {
        mimeType: "application/json",
        dialogTitle: `${project.projectName} selections`,
      });
    }

    return exportUri;
  }
}
