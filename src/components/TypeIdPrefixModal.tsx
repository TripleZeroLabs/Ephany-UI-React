import type { TypeIdChanges } from "../api/manufacturers";
import { QuickCreateModal } from "./QuickCreateModal";

const SHOWN = 5;

type Props = {
  oldCode: string;
  newCode: string;
  preview: TypeIdChanges;
  submitting: boolean;
  /** Save the manufacturer, and its assets' Type IDs too if `updateTypeIds`. */
  onSave: (updateTypeIds: boolean) => void;
  onCancel: () => void;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Asked when a manufacturer's ID changes and some of its assets' Type IDs start with it. */
export function TypeIdPrefixModal({ oldCode, newCode, preview, submitting, onSave, onCancel }: Props) {
  const { changes, unchanged_count: unchanged } = preview;
  const conflicts = changes.filter((c) => c.conflict);
  // With conflicts, show what is in the way instead of a sample.
  const listed = conflicts.length > 0 ? conflicts : changes;

  return (
    <QuickCreateModal open title="Update Type IDs?" onClose={onCancel}>
      <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
        <p>
          You are changing this manufacturer&apos;s ID from <strong>{oldCode}</strong> to{" "}
          <strong>{newCode}</strong>. {plural(changes.length, "asset has a Type ID that starts", "assets have Type IDs that start")}{" "}
          with {oldCode}. Change the prefix there too?
        </p>

        {conflicts.length > 0 && (
          <p className="p-3 rounded-md bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-300">
            The Type IDs can&apos;t be updated: {plural(conflicts.length, "new one is", "new ones are")} too
            long or already used by another asset.
          </p>
        )}

        <ul className="rounded-md border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
          {listed.slice(0, SHOWN).map((c) => (
            <li key={c.asset_id} className="px-3 py-2">
              <div className="font-mono text-xs break-all">
                {c.type_id} → {c.new_type_id}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{c.name}</div>
            </li>
          ))}
          {listed.length > SHOWN && (
            <li className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
              and {listed.length - SHOWN} more
            </li>
          )}
        </ul>

        {unchanged > 0 && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {plural(unchanged, "other asset does", "other assets do")} not use this prefix and will not change.
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => onSave(false)}
            className="px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            Keep Type IDs
          </button>
          <button
            type="button"
            disabled={submitting || conflicts.length > 0}
            onClick={() => onSave(true)}
            className="px-3 py-2 text-sm rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-medium disabled:opacity-50"
          >
            Update Type IDs
          </button>
        </div>
      </div>
    </QuickCreateModal>
  );
}
