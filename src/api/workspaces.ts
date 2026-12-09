import { API_BASE_URL, fetchAll, request } from "./http";

export { ApiError, errorMessage } from "./http";

/**
 * Workspaces, memberships and roles.
 *
 * A workspace is a boundary around data and the people who may touch it. A
 * membership gives one user one role in one workspace; a user may hold many.
 * Every user belongs to the shared open workspace and cannot leave it.
 *
 * These endpoints need a signed-in user (a token), not an API key. A workspace
 * the caller does not belong to answers 404, exactly as one that does not exist.
 */

export type Role = "admin" | "editor" | "viewer";

export const ROLES: Role[] = ["admin", "editor", "viewer"];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: "Changes content and manages members",
  editor: "Changes content",
  viewer: "Reads content",
};

export interface Workspace {
  id: number;
  name: string;
  slug: string;
  /** The signed-in user's role here. */
  role: Role | null;
  /** True for the shared workspace every user belongs to. */
  is_open: boolean;
  created_at: string;
}

export interface Membership {
  id: number;
  user_id: number;
  username: string;
  email: string;
  role: Role;
  created_at: string;
}

const ws = (slug: string) => `${API_BASE_URL}/workspaces/${encodeURIComponent(slug)}`;

// --- Workspaces ---

/** The workspaces the signed-in user belongs to, with their role in each. */
export function fetchWorkspaces(): Promise<Workspace[]> {
  return fetchAll<Workspace>(`${API_BASE_URL}/workspaces/?page_size=200`);
}

/** Create a workspace. The caller becomes its admin. */
export function createWorkspace(data: { name: string; slug?: string }): Promise<Workspace> {
  const body: Record<string, string> = { name: data.name };
  if (data.slug) body.slug = data.slug;
  return request<Workspace>(`${API_BASE_URL}/workspaces/`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Rename a workspace (admins). The slug is fixed once it exists. */
export function renameWorkspace(slug: string, name: string): Promise<Workspace> {
  return request<Workspace>(`${ws(slug)}/`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
}

// --- Members ---

/** Admins get every member; anyone else gets only their own membership. */
export function fetchMembers(slug: string): Promise<Membership[]> {
  return fetchAll<Membership>(`${ws(slug)}/members/?page_size=200`);
}

/** Add an existing user, named by username or by email (admins). */
export function addMember(
  slug: string,
  data: { username?: string; email?: string; role: Role },
): Promise<Membership> {
  return request<Membership>(`${ws(slug)}/members/`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

/** Change a member's role (admins). */
export function updateMemberRole(slug: string, id: number, role: Role): Promise<Membership> {
  return request<Membership>(`${ws(slug)}/members/${id}/`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}

/** Remove a member (admins), or leave (your own membership). */
export function removeMember(slug: string, id: number): Promise<void> {
  return request<void>(`${ws(slug)}/members/${id}/`, { method: "DELETE" });
}
