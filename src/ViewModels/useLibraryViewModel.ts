import { useMemo, useState } from "react";

import {
  homeInteriorCapabilityCatalog,
  renderWorkflowCatalog,
} from "@/Resources/Assets/renderWorkflows";
import { stylePresets } from "@/Resources/Assets/stylePresets";
import { furnitureCatalog } from "@/Resources/SampleModels/furnitureCatalog";
import { materialCatalog } from "@/Resources/Textures/materialCatalog";

export const useLibraryViewModel = () => {
  const [query, setQuery] = useState("");

  const normalizedQuery = query.trim().toLowerCase();

  const filteredFurniture = useMemo(
    () =>
      furnitureCatalog.filter((item) =>
        `${item.name} ${item.category} ${item.tags.join(" ")}`
          .toLowerCase()
          .includes(normalizedQuery),
      ),
    [normalizedQuery],
  );

  const filteredMaterials = useMemo(
    () =>
      materialCatalog.filter((item) =>
        `${item.name} ${item.category} ${item.finish}`
          .toLowerCase()
          .includes(normalizedQuery),
      ),
    [normalizedQuery],
  );

  const filteredPresets = useMemo(
    () =>
      stylePresets.filter((item) =>
        `${item.name} ${item.description}`.toLowerCase().includes(normalizedQuery),
      ),
    [normalizedQuery],
  );

  const filteredWorkflows = useMemo(
    () =>
      renderWorkflowCatalog.filter((item) =>
        `${item.title} ${item.description} ${item.headline}`
          .toLowerCase()
          .includes(normalizedQuery),
      ),
    [normalizedQuery],
  );

  const filteredCapabilities = useMemo(
    () =>
      homeInteriorCapabilityCatalog.filter((item) =>
        `${item.title} ${item.summary}`.toLowerCase().includes(normalizedQuery),
      ),
    [normalizedQuery],
  );

  return {
    query,
    setQuery,
    workflows: filteredWorkflows,
    capabilities: filteredCapabilities,
    furniture: filteredFurniture,
    materials: filteredMaterials,
    presets: filteredPresets,
  };
};
