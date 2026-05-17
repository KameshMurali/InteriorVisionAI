export const formatDateLabel = (value: string) =>
  new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));

export const formatSavedIndicator = (value?: string) => {
  if (!value) {
    return "Not saved yet";
  }

  const diff = Date.now() - new Date(value).getTime();
  const seconds = Math.max(0, Math.floor(diff / 1000));

  if (seconds < 10) {
    return "Saved just now";
  }

  if (seconds < 60) {
    return `Saved ${seconds}s ago`;
  }

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `Saved ${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `Saved ${hours}h ago`;
  }

  return `Saved on ${formatDateLabel(value)}`;
};
