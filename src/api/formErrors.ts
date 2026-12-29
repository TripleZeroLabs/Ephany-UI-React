/** What the forms call fields whose API name would not read well. */
const LABELS: Record<string, string> = {
  type_id: "Type ID",
  manufacturer_id: "Manufacturer",
  category_id: "Category",
  code: "ID",
  url: "URL",
  update_type_ids: "Type IDs",
};

function labelOf(field: string): string {
  if (LABELS[field]) return LABELS[field];
  const words = field.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Turns the API's answer about rejected fields into one line per field. */
export function describeFormError(err: unknown): string {
  try {
    const obj = JSON.parse((err as Error).message);
    if (obj && typeof obj === "object") {
      return Object.entries(obj)
        .map(([field, reason]) => {
          const text = Array.isArray(reason) ? reason.join(", ") : String(reason);
          // These are about the request, not a field.
          return field === "detail" || field === "non_field_errors" ? text : `${labelOf(field)}: ${text}`;
        })
        .join("\n");
    }
  } catch { /* not JSON: fall through */ }
  return err instanceof Error ? err.message : String(err);
}
