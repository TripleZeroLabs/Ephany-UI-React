import { API_BASE_URL } from "./http";

export interface ServerVersion {
  version: string;
  commit: string | null;
}

export type ServerVersionCheck =
  | { status: "checking" }
  /** The server answered and is new enough. */
  | { status: "ok"; server: ServerVersion }
  /**
   * The server is older than MIN_API_VERSION. `server` is null when it has
   * no /version/ route at the configured address: before 0.4.0 there was none
   * at the root, and before 0.2.0 none at all.
   */
  | { status: "too-old"; server: ServerVersion | null }
  /** The server could not be reached; say nothing rather than guess. */
  | { status: "unknown" };

/**
 * GET /version/. Sent without credentials: the route needs none, and a
 * stale token must not turn the answer into an error.
 */
export async function fetchServerVersion(): Promise<ServerVersion | null> {
  const response = await fetch(`${API_BASE_URL}/version/`, { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as ServerVersion;
}
