import type {
  ProjectModel,
  RenderDeliverable,
  RenderVariant,
  RenderWorkflow,
  RoomType,
} from "@/Models/domain";
import { stylePresets } from "@/Resources/Assets/stylePresets";
import { createId } from "@/Utilities/id";

export interface RenderWorkflowDefinition {
  id: RenderWorkflow;
  title: string;
  headline: string;
  description: string;
  accentColor: string;
  suggestedRoomTypes: RoomType[];
  recommendedDeliverables: RenderDeliverable[];
}

export interface DeliverableDefinition {
  id: RenderDeliverable;
  label: string;
  description: string;
}

export interface HomeInteriorCapability {
  id: string;
  title: string;
  summary: string;
  mappedRoomType?: RoomType;
}

export const renderWorkflowCatalog: RenderWorkflowDefinition[] = [
  {
    id: "interior_redesign",
    title: "Interior Redesign",
    headline: "Turn a room photo into a polished concept direction.",
    description: "Best for redesigning furnished or partially furnished rooms while changing the mood, palette, and overall styling direction.",
    accentColor: "#B58657",
    suggestedRoomTypes: ["living_room", "dining", "office", "custom"],
    recommendedDeliverables: ["still_render", "alt_variations", "styling_notes"],
  },
  {
    id: "virtual_staging",
    title: "Virtual Staging",
    headline: "Stage empty or under-furnished spaces with fast furnishing concepts.",
    description: "Ideal for property marketing, developer previews, and trying full-room layouts without modeling everything by hand.",
    accentColor: "#8E6A42",
    suggestedRoomTypes: ["living_room", "bedroom", "master_bedroom", "office"],
    recommendedDeliverables: ["still_render", "alt_variations", "furniture_plan"],
  },
  {
    id: "floor_plan_to_concept",
    title: "Floor Plan to Concept",
    headline: "Start from a plan or sketch and build the visual direction room by room.",
    description: "Use when you have a floor plan, sketch, or blockout and want a fast concept package before detailed rendering.",
    accentColor: "#7D5630",
    suggestedRoomTypes: ["living_room", "kitchen", "dining", "custom"],
    recommendedDeliverables: ["still_render", "material_board", "furniture_plan"],
  },
  {
    id: "material_refresh",
    title: "Material Refresh",
    headline: "Keep the space, swap the finishes, and compare palettes quickly.",
    description: "Useful for experimenting with woods, stone, fabrics, and wall finishes while preserving the room layout.",
    accentColor: "#6D6A64",
    suggestedRoomTypes: ["living_room", "kitchen", "bathroom", "bedroom"],
    recommendedDeliverables: ["still_render", "material_board", "alt_variations"],
  },
  {
    id: "kitchen_concept",
    title: "Kitchen Concept",
    headline: "Focus on cabinetry, counters, lighting, and kitchen layout mood.",
    description: "Purpose-built for islands, cabinet tones, backsplash studies, and presentation-ready kitchen directions.",
    accentColor: "#A36F46",
    suggestedRoomTypes: ["kitchen", "dining"],
    recommendedDeliverables: ["still_render", "material_board", "furniture_plan"],
  },
  {
    id: "bathroom_concept",
    title: "Bathroom Concept",
    headline: "Refine vanities, tile palettes, lighting, and spa-like atmosphere.",
    description: "Works well for powder rooms, master baths, guest baths, and premium finish studies.",
    accentColor: "#A08B71",
    suggestedRoomTypes: ["bathroom"],
    recommendedDeliverables: ["still_render", "material_board", "styling_notes"],
  },
  {
    id: "bedroom_concept",
    title: "Bedroom Concept",
    headline: "Shape restful sleeping spaces with layered textiles and lighting.",
    description: "Use this for master suites, guest bedrooms, or calmer hospitality-style bedroom storytelling.",
    accentColor: "#8C705A",
    suggestedRoomTypes: ["master_bedroom", "bedroom"],
    recommendedDeliverables: ["still_render", "alt_variations", "styling_notes"],
  },
  {
    id: "whole_home",
    title: "Whole Home Package",
    headline: "Create a coordinated interior direction across the entire home.",
    description: "A guided package for multi-room design language, continuity, and client-ready concept storytelling.",
    accentColor: "#C3905B",
    suggestedRoomTypes: ["living_room", "kitchen", "master_bedroom", "bathroom", "office"],
    recommendedDeliverables: ["still_render", "alt_variations", "material_board", "furniture_plan"],
  },
];

export const deliverableCatalog: DeliverableDefinition[] = [
  {
    id: "still_render",
    label: "Hero Stills",
    description: "High-impact photorealistic room visuals for review and presentation.",
  },
  {
    id: "alt_variations",
    label: "Alternatives",
    description: "Multiple design directions from the same reference so you can compare moods fast.",
  },
  {
    id: "material_board",
    label: "Material Board",
    description: "A finish-led summary for woods, stone, tile, metals, and upholstery tone.",
  },
  {
    id: "furniture_plan",
    label: "Furniture Plan",
    description: "A practical furnishing direction with placement intent and scale cues.",
  },
  {
    id: "styling_notes",
    label: "Styling Notes",
    description: "Short design guidance around decor, lighting, and finishing touches.",
  },
];

export const homeInteriorCapabilityCatalog: HomeInteriorCapability[] = [
  {
    id: "living",
    title: "Living Rooms",
    summary: "Social spaces, media walls, statement lighting, and layered seating concepts.",
    mappedRoomType: "living_room",
  },
  {
    id: "kitchen",
    title: "Kitchens",
    summary: "Cabinet palettes, island options, backsplashes, and lighting hierarchies.",
    mappedRoomType: "kitchen",
  },
  {
    id: "dining",
    title: "Dining",
    summary: "Dining compositions, feature pendants, millwork, and entertaining mood.",
    mappedRoomType: "dining",
  },
  {
    id: "bedroom",
    title: "Bedrooms",
    summary: "Master suites, guest rooms, calm palettes, and upholstered focal walls.",
    mappedRoomType: "master_bedroom",
  },
  {
    id: "bathroom",
    title: "Bathrooms",
    summary: "Vanities, tile systems, mirrors, brassware, and spa-inspired styling.",
    mappedRoomType: "bathroom",
  },
  {
    id: "office",
    title: "Home Offices",
    summary: "Built-ins, focused lighting, desks, acoustic softness, and executive styling.",
    mappedRoomType: "office",
  },
  {
    id: "balcony",
    title: "Balconies",
    summary: "Compact seating, greenery, outdoor textures, and indoor-outdoor continuity.",
    mappedRoomType: "balcony",
  },
  {
    id: "custom",
    title: "Custom Spaces",
    summary: "Flexible concept support for entries, lounges, multipurpose rooms, and hybrids.",
    mappedRoomType: "custom",
  },
];

const renderGoalPresets: Record<RenderWorkflow, string[]> = {
  interior_redesign: [
    "Photorealistic room visuals",
    "Clear design mood and styling direction",
    "Material and lighting confidence",
  ],
  virtual_staging: [
    "Furniture layout clarity",
    "Client-ready or listing-ready visuals",
    "Fast side-by-side concept options",
  ],
  floor_plan_to_concept: [
    "Translate plan into visual intent",
    "Map furniture and circulation early",
    "Establish materials before detailing",
  ],
  material_refresh: [
    "Swap finishes without changing layout",
    "Compare palette directions quickly",
    "Protect the existing architecture",
  ],
  kitchen_concept: [
    "Cabinet and countertop direction",
    "Lighting hierarchy around the island",
    "Presentation-ready kitchen concept",
  ],
  bathroom_concept: [
    "Tile and stone palette exploration",
    "Vanity and mirror composition",
    "Refined hospitality-like atmosphere",
  ],
  bedroom_concept: [
    "Calm bedroom mood and layering",
    "Headboard and wall-focus concept",
    "Textile, drapery, and lighting balance",
  ],
  whole_home: [
    "Consistent design language across rooms",
    "Client-ready package for multiple spaces",
    "Materials and furniture continuity",
  ],
};

const renderThumbnails: Record<RoomType | "fallback", string[]> = {
  living_room: [
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80",
    "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
  ],
  master_bedroom: [
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1300&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1500&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80",
  ],
  bedroom: [
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1300&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1100&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
  ],
  kitchen: [
    "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1500&q=80",
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1400&q=80",
  ],
  dining: [
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1500&q=80",
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1400&q=80",
  ],
  bathroom: [
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1300&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1500&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1100&q=80",
  ],
  balcony: [
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1400&q=80",
    "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1100&q=80",
    "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1500&q=80",
  ],
  backyard: [
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1500&q=80",
    "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1400&q=80",
  ],
  office: [
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80",
    "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1300&q=80",
  ],
  storage: [
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1000&q=80",
  ],
  custom: [
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1500&q=80",
  ],
  fallback: [
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1400&q=80",
  ],
};

export const getRenderWorkflowDefinition = (
  workflow: RenderWorkflow = "interior_redesign",
) =>
  renderWorkflowCatalog.find((item) => item.id === workflow) ?? renderWorkflowCatalog[0];

export const getSuggestedDesignGoals = (
  workflow: RenderWorkflow = "interior_redesign",
) => renderGoalPresets[workflow];

export const getRecommendedDeliverables = (
  workflow: RenderWorkflow = "interior_redesign",
) => getRenderWorkflowDefinition(workflow).recommendedDeliverables;

export const getDeliverableLabel = (deliverable: RenderDeliverable) =>
  deliverableCatalog.find((item) => item.id === deliverable)?.label ?? deliverable;

export const getRoomTypeLabel = (roomType?: RoomType) =>
  roomType ? roomType.replaceAll("_", " ") : "custom space";

export const normalizeProjectRendering = (project: ProjectModel): ProjectModel => {
  const workflow = project.workflow ?? "interior_redesign";
  const targetRoomType =
    project.targetRoomType ?? project.rooms[0]?.type ?? getRenderWorkflowDefinition(workflow).suggestedRoomTypes[0];
  const stylePresetId = project.stylePresetId ?? "modern_luxury";

  return {
    ...project,
    workflow,
    targetRoomType,
    stylePresetId,
    designGoals:
      project.designGoals && project.designGoals.length > 0
        ? project.designGoals
        : getSuggestedDesignGoals(workflow),
    deliverables:
      project.deliverables && project.deliverables.length > 0
        ? project.deliverables
        : getRecommendedDeliverables(workflow),
    renderVariants: project.renderVariants ?? [],
  };
};

export const createMockRenderVariants = (
  project: ProjectModel,
  count = 4,
): RenderVariant[] => {
  const normalizedProject = normalizeProjectRendering(project);
  const workflow = getRenderWorkflowDefinition(normalizedProject.workflow);
  const roomType = normalizedProject.targetRoomType ?? "living_room";
  const preset = stylePresets.find((item) => item.id === normalizedProject.stylePresetId) ?? stylePresets[0];
  const thumbnails = renderThumbnails[roomType] ?? renderThumbnails.fallback;
  const concepts = ["Editorial Warmth", "Daylight Minimal", "Boutique Layering", "Statement Luxury"];

  return Array.from({ length: count }, (_, index) => ({
    id: createId("render"),
    title: `${concepts[index % concepts.length]} ${index + 1}`,
    workflow: normalizedProject.workflow ?? "interior_redesign",
    roomType,
    presetId: preset.id,
    thumbnailUrl: thumbnails[index % thumbnails.length],
    promptSummary: `${workflow.title} for ${getRoomTypeLabel(roomType)} with ${preset.name.toLowerCase()} styling, ${preset.suggestedMaterials.join(", ").toLowerCase()}, and ${preset.lightingMood.toLowerCase()}.`,
    lightingMood: preset.lightingMood,
    status: "ready",
    createdAt: new Date().toISOString(),
  }));
};
