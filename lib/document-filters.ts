export type SavedFile = { id: string; name: string; type: string; uploadedAt: string; chunkSize: number; chunkOverlap: number };
export type DocumentFilters = { type: string; date: string };
export const emptyFilters: DocumentFilters = { type: "", date: "" };

export function filterSavedFiles(files: SavedFile[], filters: DocumentFilters) {
  // The date picker and the displayed upload date use the browser's local calendar.
  const day = filters.date ? new Date(`${filters.date}T00:00:00`).toDateString() : "";
  return files.filter((file) =>
    (!filters.type || file.type === filters.type) &&
    (!day || new Date(file.uploadedAt).toDateString() === day)
  );
}
