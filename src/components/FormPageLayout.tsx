import { useEffect, useRef, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useActiveWorkspace, useCanEdit } from "../hooks/useWorkspaceNavigate";

type Props = {
  title: string;
  onSubmit: (e: React.FormEvent) => void;
  onDelete?: () => void;
  submitting?: boolean;
  error?: string | null;
  children: ReactNode;
};

export function FormPageLayout({ title, onSubmit, onDelete, submitting, error, children }: Props) {
  const navigate = useNavigate();
  // Viewers get the record read-only: the API would refuse their changes (403).
  const canEdit = useCanEdit();
  const workspace = useActiveWorkspace();

  // Save is at the bottom of what can be a long form, and the error is at the top.
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: "center" });
  }, [error]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 text-sm transition-colors"
        >
          ← Back
        </button>
        <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">{title}</h1>
      </div>

      {error && (
        <div ref={errorRef} role="alert" className="mb-4 p-3 rounded-md bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 text-sm text-red-700 dark:text-red-300 whitespace-pre-wrap">
          {error}
        </div>
      )}

      {!canEdit && (
        <div className="mb-4 p-3 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300">
          You are a Viewer in {workspace?.name ?? "this workspace"}, so this is read-only.
        </div>
      )}

      <form onSubmit={canEdit ? onSubmit : (e) => e.preventDefault()} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-6 space-y-5">
        <fieldset disabled={!canEdit} className="min-w-0 space-y-5">
          {children}
        </fieldset>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          <div>
            {onDelete && canEdit && (
              <button
                type="button"
                onClick={onDelete}
                className="text-sm text-red-600 dark:text-red-400 hover:underline"
              >
                Delete
              </button>
            )}
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-4 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            {canEdit && (
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-medium disabled:opacity-50 transition-colors"
            >
              {submitting ? "Saving…" : "Save"}
            </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
