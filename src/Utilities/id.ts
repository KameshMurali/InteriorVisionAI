export const createId = (prefix = "ivai") => {
  const randomChunk = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${randomChunk}`;
};
