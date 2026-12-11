import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { emptyFilters, type DocumentFilters, type SavedFile } from "../lib/document-filters";

type LibraryProps = {
  savedIds: string;
  files: SavedFile[];
  setLibrary: Dispatch<SetStateAction<SavedFile[] | null>>;
  filters: DocumentFilters;
  onFilters: (filters: DocumentFilters) => void;
  disabled: boolean;
  onDeleting: (busy: boolean) => void;
  onDeleted: (id: string) => void;
};

export default function SavedDocuments({ savedIds, files, setLibrary, filters, onFilters, disabled, onDeleting, onDeleted }: LibraryProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState("");
  const [reload, setReload] = useState(0);
  const [selected, setSelected] = useState<SavedFile | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const filtered = Boolean(filters.type || filters.date);
  const needsLibrary = open || filtered;

  useEffect(() => {
    if (!needsLibrary) return;
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setListError("");
      setLibrary(null);
      try {
        const response = await fetch("/api/documents", { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        if (!controller.signal.aborted) setLibrary(data.files);
      } catch {
        if (!controller.signal.aborted) setListError("Could not load saved documents.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [needsLibrary, savedIds, reload, setLibrary]);

  function changeFilters(next: DocumentFilters) {
    setSelected(null);
    setMessage("");
    onFilters(next);
  }

  async function deleteFile(file: SavedFile) {
    if (disabled || deleting) return;
    setDeleting(true);
    onDeleting(true);
    setMessage("");
    try {
      const response = await fetch(`/api/documents?id=${encodeURIComponent(file.id)}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      setLibrary((previous) => previous?.filter((item) => item.id !== file.id) ?? null);
      setSelected(null);
      onDeleted(file.id);
      setMessage(`Deleted ${file.name} and its saved chunks.`);
    } catch {
      setMessage(`Could not confirm deletion of ${file.name}. You can retry.`);
    } finally {
      setDeleting(false);
      onDeleting(false);
    }
  }

  return (
    <div className="border-t border-rule py-3">
      <button type="button" aria-expanded={open} aria-controls="saved-documents" disabled={deleting}
        className="cursor-pointer py-1 text-sm font-semibold text-accent"
        onClick={() => { setOpen(!open); setSelected(null); setMessage(""); }}>
        <span aria-hidden="true">{open ? "▾" : "▸"} </span>Saved documents
      </button>
      {open && <div id="saved-documents" className="space-y-3 pt-2 text-sm">
        <fieldset aria-label="Filter saved documents" disabled={disabled} className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1">
            File type
            <select value={filters.type} onChange={(event) => changeFilters({ ...filters, type: event.target.value })}
              className="rounded-lg border border-rule bg-white px-2 py-1.5">
              <option value="">All types</option><option value="PDF">PDF</option><option value="TXT">TXT</option>
            </select>
          </label>
          <label className="grid min-w-0 gap-1">
            Upload date
            <input type="date" value={filters.date} onChange={(event) => changeFilters({ ...filters, date: event.target.value })}
              className="min-w-0 rounded-lg border border-rule bg-white px-2 py-1.5" />
          </label>
          {filtered && <button type="button" onClick={() => changeFilters(emptyFilters)} className="py-1.5 text-accent underline">Clear filters</button>}
        </fieldset>
        {loading ? <p role="status">Loading saved documents…</p> : listError ? (
          <p role="alert">{listError} <button type="button" className="underline" onClick={() => setReload(reload + 1)}>Retry</button></p>
        ) : files.length === 0 ? <p>{filtered ? "No saved documents match these filters." : "No saved documents."}</p> : (
          <ul className="divide-y divide-rule">
            {files.map((file, index) => {
              const sameName = files[index - 1]?.name === file.name || files[index + 1]?.name === file.name;
              return <li key={file.id} className="py-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="wrap-anywhere">{file.name}{sameName && <small className="ml-2 text-muted">ID {file.id.slice(0, 8)}</small>}</p>
                    <p className="text-xs text-muted">{file.type} · Uploaded <time dateTime={file.uploadedAt}>
                      {new Date(file.uploadedAt).toLocaleDateString(undefined, { dateStyle: "medium" })}
                    </time> · Size {file.chunkSize} · Overlap {file.chunkOverlap}</p>
                  </div>
                  {selected?.id !== file.id && <button type="button" disabled={disabled}
                    aria-label={`Delete ${file.name}`} className="text-red-800 underline disabled:opacity-50"
                    onClick={() => { setSelected(file); setMessage(""); }}>Delete</button>}
                </div>
                {selected?.id === file.id && <div className="mt-2 space-y-2">
                  <p>Delete <strong className="wrap-anywhere">{file.name}</strong> and its chunks from Supabase?</p>
                  <div className="flex gap-4">
                    <button type="button" disabled={disabled} onClick={() => void deleteFile(file)}
                      className="font-semibold text-red-800 underline disabled:opacity-50">{deleting ? "Deleting…" : "Delete permanently"}</button>
                    <button type="button" disabled={deleting} onClick={() => { setSelected(null); setMessage(""); }}
                      className="underline">Cancel</button>
                  </div>
                </div>}
              </li>;
            })}
          </ul>
        )}
        <p role="status" className="text-muted empty:hidden">{message}</p>
      </div>}
    </div>
  );
}
