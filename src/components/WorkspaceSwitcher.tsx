import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CONTENT_SECTIONS } from "../hooks/useWorkspaceNavigate";
import { useWorkspaces } from "../context/WorkspaceContext";
import { ROLE_LABELS, errorMessage } from "../api/workspaces";
import { QuickCreateModal } from "./QuickCreateModal";

const inputClass =
  "w-full border border-slate-300 dark:border-slate-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500";

/**
 * Header menu: shows the active workspace, switches between the ones the user
 * belongs to, opens the active one's settings, and creates a new one.
 */
/**
 * Where to land after switching to `slug`: the same list page if the user is
 * on one (Projects stays Projects), otherwise the workspace's assets. Never a
 * record's own page: its id belongs to the workspace being left.
 */
function sectionIn(slug: string, pathname: string): string {
  const match = pathname.match(/^\/[^/]+\/([^/]+)/);
  const section = match?.[1];
  const hasListPage = section && CONTENT_SECTIONS.includes(section) && section !== "snapshots" && section !== "instances";
  return `/${slug}/${hasListPage ? section : "assets"}`;
}

export function WorkspaceSwitcher({ onNavigate }: { onNavigate?: () => void }) {
  const { workspaces, current, loading, error, switchTo, create } = useWorkspaces();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Close on a click outside, or Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function openCreate() {
    setOpen(false);
    setName("");
    setSlug("");
    setCreateError(null);
    setCreating(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setCreateError(null);
    try {
      const created = await create({ name: name.trim(), slug: slug.trim() || undefined });
      setCreating(false);
      onNavigate?.();
      navigate(`/workspaces/${created.slug}`);
    } catch (err) {
      setCreateError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  function go(path: string) {
    setOpen(false);
    onNavigate?.();
    navigate(path);
  }

  const label = current?.name ?? (loading ? "Loading…" : error ? "Workspaces unavailable" : "No workspace");

  return (
    <>
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          title={error ?? undefined}
          className="flex max-w-56 items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100/60 dark:hover:bg-slate-700/60 transition"
        >
          <span className="truncate">{label}</span>
          <span className="text-[10px] text-slate-400" aria-hidden="true">▾</span>
        </button>

        {open && (
          <div
            role="menu"
            className="absolute left-0 z-50 mt-1 w-72 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="px-3 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Workspaces
            </div>

            {error && (
              <p className="px-3 py-2 text-xs text-red-600 dark:text-red-400">{error}</p>
            )}

            <ul className="max-h-72 overflow-y-auto py-1">
              {workspaces.map((w) => {
                const active = w.slug === current?.slug;
                return (
                  <li key={w.slug}>
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => {
                        setOpen(false);
                        if (w.slug === current?.slug) return;
                        switchTo(w.slug);
                        onNavigate?.();
                        navigate(sectionIn(w.slug, location.pathname));
                      }}
                      className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors ${
                        active
                          ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300"
                          : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span className="w-3 text-xs">{active ? "✓" : ""}</span>
                      <span className="flex-1 truncate">{w.name}</span>
                      {w.role && (
                        <span className="shrink-0 rounded-sm bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          {ROLE_LABELS[w.role]}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-slate-100 py-1 dark:border-slate-800">
              {current && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => go(`/workspaces/${current.slug}`)}
                  className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {current.role === "admin" ? "Members & settings" : "Workspace details"}
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={openCreate}
                className="block w-full px-3 py-2 text-left text-sm font-medium text-indigo-600 hover:bg-slate-50 dark:text-indigo-400 dark:hover:bg-slate-800"
              >
                + New workspace
              </button>
            </div>
          </div>
        )}
      </div>

      <QuickCreateModal open={creating} title="New workspace" onClose={() => setCreating(false)}>
        {createError && (
          <p className="mb-3 whitespace-pre-wrap text-sm text-red-600 dark:text-red-400">{createError}</p>
        )}
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Retail Rollout"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">URL slug</label>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="Made from the name if left empty"
              pattern="[-a-zA-Z0-9_]+"
              title="Letters, numbers, hyphens and underscores"
              className={inputClass}
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Appears in links. It cannot be changed later.
            </p>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">You will be this workspace's admin.</p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-sm border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !name.trim()}
              className="rounded-sm bg-indigo-600 px-3 py-2 text-sm text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? "Creating…" : "Create"}
            </button>
          </div>
        </form>
      </QuickCreateModal>
    </>
  );
}
