export type PropertyType =
  | "apartment"
  | "villa"
  | "office"
  | "commercial"
  | "townhouse";

export type ProjectStatus = "draft" | "in_progress" | "completed";

export type FloorPlanSource = "gallery" | "camera" | "document" | "sketch";

export type RoomType =
  | "living_room"
  | "master_bedroom"
  | "bedroom"
  | "kitchen"
  | "dining"
  | "bathroom"
  | "balcony"
  | "backyard"
  | "office"
  | "storage"
  | "custom";

export type FurnitureCategory =
  | "sofa"
  | "coffee_table"
  | "dining_table"
  | "bed"
  | "wardrobe"
  | "tv_unit"
  | "side_table"
  | "study_desk"
  | "kitchen_island"
  | "cabinet"
  | "bathroom_vanity"
  | "outdoor_seating"
  | "plant"
  | "light"
  | "rug"
  | "curtain"
  | "ac_unit"
  | "switch"
  | "socket"
  | "ceiling_fan";

export type MaterialCategory =
  | "stone"
  | "wood"
  | "metal"
  | "tile"
  | "fabric"
  | "paint"
  | "glass"
  | "laminate";

export type PrimitiveType = "box" | "cylinder" | "sphere" | "plane";

export type DesignPresetId =
  | "modern_luxury"
  | "minimalist"
  | "japandi"
  | "contemporary_indian_villa"
  | "scandinavian"
  | "boho"
  | "industrial"
  | "classic"
  | "arabic_luxury"
  | "tropical_resort";

export type RenderWorkflow =
  | "interior_redesign"
  | "virtual_staging"
  | "floor_plan_to_concept"
  | "material_refresh"
  | "kitchen_concept"
  | "bathroom_concept"
  | "bedroom_concept"
  | "whole_home";

export type RenderDeliverable =
  | "still_render"
  | "alt_variations"
  | "material_board"
  | "furniture_plan"
  | "styling_notes";

export type RenderVariantStatus = "queued" | "ready";

export interface Point2D {
  x: number;
  y: number;
}

export interface Dimensions2D {
  width: number;
  length: number;
  area: number;
}

export interface Dimensions3D {
  width: number;
  height: number;
  depth: number;
}

export interface Vector3Value {
  x: number;
  y: number;
  z: number;
}

export interface FloorPlanAsset {
  id: string;
  uri: string;
  fileName: string;
  mimeType: string;
  sizeInBytes?: number;
  source: FloorPlanSource;
  uploadedAt: string;
}

export interface MaterialDefinition {
  id: string;
  name: string;
  category: MaterialCategory;
  textureUrl?: string;
  previewColor: string;
  finish: string;
  properties: Record<string, string | number>;
}

export interface FurnitureDefinition {
  id: string;
  name: string;
  category: FurnitureCategory;
  primitive: PrimitiveType;
  defaultColor: string;
  defaultMaterialId?: string;
  size: Dimensions3D;
  roomTypes: RoomType[];
  tags: string[];
}

export interface DesignStylePreset {
  id: DesignPresetId;
  name: string;
  description: string;
  accentColor: string;
  wallColor: string;
  floorMaterialId: string;
  wallMaterialId: string;
  ceilingColor: string;
  suggestedFurniture: FurnitureCategory[];
  suggestedMaterials: string[];
  lightingMood: string;
}

export interface RoomObject {
  id: string;
  roomId: string;
  category: FurnitureCategory;
  name: string;
  modelUrl?: string;
  primitive: PrimitiveType;
  size: Dimensions3D;
  position: Vector3Value;
  rotation: Vector3Value;
  scale: Vector3Value;
  materialId?: string;
  color: string;
  locked: boolean;
  favorite?: boolean;
  metadata?: Record<string, string | number | boolean>;
  createdAt: string;
  updatedAt: string;
}

export interface RenderVariant {
  id: string;
  title: string;
  workflow: RenderWorkflow;
  roomType?: RoomType;
  presetId?: DesignPresetId;
  thumbnailUrl: string;
  promptSummary: string;
  lightingMood: string;
  status: RenderVariantStatus;
  createdAt: string;
}

export interface RoomModel {
  id: string;
  projectId: string;
  name: string;
  type: RoomType;
  polygonPoints: Point2D[];
  dimensions: Dimensions2D;
  wallHeight: number;
  ceilingHeight: number;
  floorHeight: number;
  wallThickness: number;
  doorCount: number;
  windowCount: number;
  floorMaterialId?: string;
  wallMaterialId?: string;
  ceilingMaterialId?: string;
  wallColor: string;
  ceilingColor: string;
  floorColor: string;
  presetId?: DesignPresetId;
  notes?: string;
  objects: RoomObject[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectModel {
  id: string;
  userId: string;
  projectName: string;
  propertyType: PropertyType;
  status: ProjectStatus;
  notes: string;
  dimensionsNote?: string;
  floorPlan?: FloorPlanAsset;
  thumbnailUrl?: string;
  recentRoomId?: string;
  stylePresetId?: DesignPresetId;
  workflow?: RenderWorkflow;
  targetRoomType?: RoomType;
  designGoals?: string[];
  deliverables?: RenderDeliverable[];
  renderVariants?: RenderVariant[];
  rooms: RoomModel[];
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  avatarUrl?: string;
}

export interface AuthSession {
  user: UserProfile;
  accessToken: string;
}

export interface CreateProjectInput {
  projectName: string;
  propertyType: PropertyType;
  notes: string;
  dimensionsNote?: string;
  floorPlan?: FloorPlanAsset;
  stylePresetId?: DesignPresetId;
  workflow?: RenderWorkflow;
  targetRoomType?: RoomType;
  designGoals?: string[];
  deliverables?: RenderDeliverable[];
}

export interface CreateRoomInput {
  name: string;
  type: RoomType;
  polygonPoints: Point2D[];
  wallHeight?: number;
  ceilingHeight?: number;
  floorHeight?: number;
}

export interface UpdateProjectPatch {
  projectName?: string;
  propertyType?: PropertyType;
  status?: ProjectStatus;
  notes?: string;
  dimensionsNote?: string;
  floorPlan?: FloorPlanAsset;
  thumbnailUrl?: string;
  recentRoomId?: string;
  stylePresetId?: DesignPresetId;
  workflow?: RenderWorkflow;
  targetRoomType?: RoomType;
  designGoals?: string[];
  deliverables?: RenderDeliverable[];
  renderVariants?: RenderVariant[];
  rooms?: RoomModel[];
}

export interface ExportSummary {
  projectId: string;
  projectName: string;
  roomCount: number;
  objectCount: number;
  materials: string[];
  furniture: string[];
  generatedAt: string;
}
