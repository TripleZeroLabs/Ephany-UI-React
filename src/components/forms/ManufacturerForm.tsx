import { useEffect, useRef } from "react";
import { suggestManufacturerCode } from "../../api/manufacturers";
import { FormField } from "../FormField";

export type ManufacturerFormValues = {
  name: string;
  code: string;
  url: string;
  logo: File | null;
};

type Props = {
  values: ManufacturerFormValues;
  onChange: (field: keyof ManufacturerFormValues, value: string | File | null) => void;
  errors: Record<string, string>;
  /** Fill in an ID from the name until the user types their own. For new manufacturers. */
  suggestCode?: boolean;
};

export function ManufacturerForm({ values, onChange, errors, suggestCode = false }: Props) {
  const codeTyped = useRef(false);
  const latestOnChange = useRef(onChange);
  useEffect(() => {
    latestOnChange.current = onChange;
  });

  const name = values.name.trim();
  useEffect(() => {
    if (!suggestCode || !name || codeTyped.current) return;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const code = await suggestManufacturerCode(name);
        if (current && !codeTyped.current) latestOnChange.current("code", code);
      } catch {
        // Only a convenience: the user can still type one.
      }
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [name, suggestCode]);

  return (
    <div className="space-y-4">
      <FormField
        label="Name"
        required
        value={values.name}
        onChange={(e) => onChange("name", e.target.value)}
        error={errors.name}
        placeholder="e.g. Acme Corp"
      />
      <FormField
        label="ID"
        required
        maxLength={4}
        value={values.code}
        onChange={(e) => {
          // Clearing the field asks for a suggestion again the next time the name changes.
          codeTyped.current = e.target.value !== "";
          onChange("code", e.target.value);
        }}
        error={errors.code}
        placeholder="Up to 4 characters, e.g. ACME"
      />
      {suggestCode && (
        <p className="-mt-3 text-xs text-slate-500 dark:text-slate-400">
          Filled in from the name unless you type your own.
        </p>
      )}
      <FormField
        label="Website URL"
        type="url"
        value={values.url}
        onChange={(e) => onChange("url", e.target.value)}
        error={errors.url}
        placeholder="https://example.com"
      />
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          Logo
        </label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => onChange("logo", e.target.files?.[0] ?? null)}
          className="text-sm text-slate-600 dark:text-slate-300 file:mr-3 file:py-1 file:px-3 file:rounded-sm file:border-0 file:text-sm file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
        />
        {errors.logo && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.logo}</p>}
      </div>
    </div>
  );
}
