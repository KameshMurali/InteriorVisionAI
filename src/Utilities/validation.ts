import type { FloorPlanSource } from "@/Models/domain";

const SUPPORTED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/heic",
  "application/pdf",
];

const MAX_UPLOAD_SIZE_IN_BYTES = 20 * 1024 * 1024;

export const sanitizeProjectName = (value: string) =>
  value.replace(/[^\w\s-]/g, "").trim().slice(0, 60);

export const validateEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim().toLowerCase());

export const validatePassword = (value: string) => value.trim().length >= 6;

export const validateDisplayName = (value: string) => value.trim().length >= 2;

export const validateFloorPlanFile = ({
  mimeType,
  sizeInBytes,
  source,
}: {
  mimeType?: string;
  sizeInBytes?: number;
  source: FloorPlanSource;
}) => {
  if (source === "camera") {
    return { valid: true, error: "" };
  }

  if (!mimeType || !SUPPORTED_MIME_TYPES.includes(mimeType)) {
    return {
      valid: false,
      error: "Unsupported file type. Please use JPG, PNG, HEIC, or PDF.",
    };
  }

  if (sizeInBytes && sizeInBytes > MAX_UPLOAD_SIZE_IN_BYTES) {
    return {
      valid: false,
      error: "File too large. Please keep uploads under 20MB for the MVP.",
    };
  }

  return { valid: true, error: "" };
};
