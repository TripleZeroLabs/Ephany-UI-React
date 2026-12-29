import { getAuthHeaders, handleAuthError } from "./authHeaders";
import { contentBase } from "./http";


/**
 * Represents a Manufacturer entity as returned by the API.
 * Fields match the ManufacturerSerializer in the Django backend.
 */
export type Manufacturer = {
  id: number;
  /** The ID people see, up to 4 characters. Unique in the workspace, ignoring case. */
  code: string;
  name: string;
  url: string;
  logo: string | null;
};

/**
 * Standard Django REST Framework paginated response structure.
 */
export type PaginatedResponse<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

type FetchManufacturersOptions = {
  page?: number;
  pageSize?: number;
  search?: string;
};

export async function fetchManufacturers(
  opts: FetchManufacturersOptions = {},
): Promise<PaginatedResponse<Manufacturer>> {
  const page = opts.page ?? 1;
  const pageSize = opts.pageSize ?? 20;

  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("page_size", String(pageSize));
  if (opts.search) params.set("search", opts.search);

  const url = `${contentBase()}/manufacturers/?${params.toString()}`;

  try {
    const res = await fetch(url, { headers: getAuthHeaders() });
    if (!res.ok) {
      handleAuthError(res);
      const text = await res.text();
      throw new Error(`Failed to fetch manufacturers: ${res.status} ${res.statusText} - ${text}`);
    }
    return (await res.json()) as PaginatedResponse<Manufacturer>;
  } catch (err: unknown) {
    console.error("fetchManufacturers network/other error:", err);
    throw err;
  }
}

export async function fetchManufacturer(id: number): Promise<Manufacturer> {
  const res = await fetch(`${contentBase()}/manufacturers/${id}/`, { headers: getAuthHeaders() });
  if (!res.ok) {
    handleAuthError(res);
    throw new Error(`Failed to fetch manufacturer: ${res.status}`);
  }
  return (await res.json()) as Manufacturer;
}

/** An ID based on `name` that no manufacturer in the workspace has yet. */
export async function suggestManufacturerCode(name: string): Promise<string> {
  const params = new URLSearchParams({ name });
  const res = await fetch(`${contentBase()}/manufacturers/suggest_code/?${params.toString()}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    handleAuthError(res);
    throw new Error(`Failed to suggest a manufacturer ID: ${res.status}`);
  }
  return ((await res.json()) as { code: string }).code;
}

export type TypeIdChange = {
  asset_id: number;
  name: string;
  type_id: string;
  new_type_id: string;
  /** The new Type ID is too long, or another asset has it. */
  conflict: boolean;
};

export type TypeIdChanges = {
  changes: TypeIdChange[];
  /** Assets whose Type ID does not start with the manufacturer's ID. */
  unchanged_count: number;
};

/**
 * What giving the manufacturer the ID `newCode` would do to its assets' Type IDs.
 * Changes nothing: save with `update_type_ids` for that.
 */
export async function fetchTypeIdChanges(id: number, newCode: string): Promise<TypeIdChanges> {
  const params = new URLSearchParams({ new_code: newCode });
  const res = await fetch(`${contentBase()}/manufacturers/${id}/type_id_changes/?${params.toString()}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    handleAuthError(res);
    throw new Error(JSON.stringify(await res.json()));
  }
  return (await res.json()) as TypeIdChanges;
}

export async function createManufacturer(data: FormData): Promise<Manufacturer> {
  const res = await fetch(`${contentBase()}/manufacturers/`, {
    method: "POST",
    headers: getAuthHeaders(false),
    body: data,
  });
  if (!res.ok) {
    handleAuthError(res);
    throw new Error(JSON.stringify(await res.json()));
  }
  return (await res.json()) as Manufacturer;
}

export async function updateManufacturer(id: number, data: FormData): Promise<Manufacturer> {
  const res = await fetch(`${contentBase()}/manufacturers/${id}/`, {
    method: "PATCH",
    headers: getAuthHeaders(false),
    body: data,
  });
  if (!res.ok) {
    handleAuthError(res);
    throw new Error(JSON.stringify(await res.json()));
  }
  return (await res.json()) as Manufacturer;
}

export async function deleteManufacturer(id: number): Promise<void> {
  const res = await fetch(`${contentBase()}/manufacturers/${id}/`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    handleAuthError(res);
    throw new Error(`Failed to delete manufacturer: ${res.status}`);
  }
}
