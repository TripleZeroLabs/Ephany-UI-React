import { getAuthHeaders, handleAuthError } from "./authHeaders";

/**
 * Where the API lives, from VITE_API_BASE_URL. Used exactly as given apart
 * from trailing slashes: nothing is added to it or assumed about its path.
 *
 * The default is a local Ephany Framework. vite.config.ts refuses a production
 * build without the variable, so a deployed app never falls back to it.
 */
export const API_BASE_URL: string = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"
).replace(/\/+$/, "");

/**
 * Absolute URL of a file the API named, such as an image. The API normally
 * sends these absolute; a bare path is relative to the server, not to the API's
 * own path on it.
 */
export function serverFileUrl(raw: string): string {
  if (/^https?:\/\//.test(raw)) return raw;
  const server = new URL(API_BASE_URL, window.location.href);
  return new URL(raw.startsWith("/") ? raw : `/${raw}`, server).href;
}

/*
 * The workspace content requests go to.
 *
 * All content (assets, projects, vendors and the rest) lives under
 * /workspaces/{slug}/. The old top-level routes are read-only views of
 * Open Ephany and will be removed, so nothing here uses them.
 *
 * WorkspaceRoute sets this from the URL (/{slug}/...) while rendering, which
 * is before any page under it mounts and fetches. It remounts those pages when
 * the slug changes, so no request built for one workspace outlives a switch.
 */
let activeWorkspaceSlug: string | null = null;

export function setActiveWorkspaceSlug(slug: string | null): void {
  activeWorkspaceSlug = slug;
}

/** Base URL for content routes in the active workspace, without a trailing slash. */
export function contentBase(): string {
  if (!activeWorkspaceSlug) {
    throw new Error("No workspace is selected.");
  }
  return `${API_BASE_URL}/workspaces/${encodeURIComponent(activeWorkspaceSlug)}`;
}

/** A non-ok response, with the parsed body DRF sent back. */
export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown) {
    super(describeBody(status, body));
    this.status = status;
    this.body = body;
  }
}

function describeBody(status: number, body: unknown): string {
  if (Array.isArray(body)) return body.map(String).join(" ");
  if (body && typeof body === "object") {
    const obj = body as Record<string, unknown>;
    if ("detail" in obj) return String(obj.detail);
    return Object.entries(obj)
      .map(([field, value]) => {
        const text = Array.isArray(value)
          ? value.join(" ")
          : value && typeof value === "object"
            ? describeBody(status, value)
            : String(value);
        return field === "non_field_errors" ? text : `${field}: ${text}`;
      })
      .join("\n");
  }
  if (status === 404) return "Not found.";
  return `Request failed (${status}).`;
}

/** A message fit to show the user, from whatever was thrown. */
export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

/** JSON request with the user's token. Throws ApiError on a non-ok response. */
export async function request<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, { ...init, headers: getAuthHeaders() });
  if (!res.ok) {
    handleAuthError(res);
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      /* empty or non-JSON body */
    }
    throw new ApiError(res.status, body);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

type Paginated<T> = { count: number; next: string | null; previous: string | null; results: T[] };

/** Every row of a paginated list, following `next` until it runs out. */
export async function fetchAll<T>(url: string): Promise<T[]> {
  const rows: T[] = [];
  let next: string | null = url;
  while (next) {
    const data: Paginated<T> | T[] = await request<Paginated<T> | T[]>(next);
    if (Array.isArray(data)) return data;
    rows.push(...data.results);
    next = data.next;
  }
  return rows;
}
