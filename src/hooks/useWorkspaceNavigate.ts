import { useCallback } from "react";
import { useNavigate, useParams, type NavigateOptions } from "react-router-dom";
import { useWorkspaces } from "../context/WorkspaceContext";
import type { Workspace } from "../api/workspaces";

/*
 * Content pages live under /{slug}/. Pages keep writing paths as they always
 * have ("/assets", `/projects/${id}/edit`); these helpers add the workspace
 * prefix, so no page needs to know which workspace it is in.
 */

/** Paths that belong to no workspace and are left alone. */
const GLOBAL_PATH = /^\/(login|profile|workspaces)(\/|$|\?)/;

/** The content sections that have list pages under a workspace. */
export const CONTENT_SECTIONS = [
  "assets",
  "manufacturers",
  "categories",
  "attributes",
  "vendors",
  "files",
  "projects",
  "snapshots",
  "instances",
];

/** Prefix an in-app content path with its workspace. */
export function workspacePath(slug: string, path: string): string {
  if (!path.startsWith("/") || GLOBAL_PATH.test(path)) return path;
  if (path === "/") return `/${slug}/assets`;
  return `/${slug}${path}`;
}

type WorkspaceNavigate = {
  (to: string, options?: NavigateOptions): void;
  (delta: number): void;
};

/** useNavigate, but content paths stay inside the current workspace. */
export function useWorkspaceNavigate(): WorkspaceNavigate {
  const navigate = useNavigate();
  const { slug } = useParams<{ slug: string }>();

  return useCallback(
    (to: string | number, options?: NavigateOptions) => {
      if (typeof to === "number") {
        navigate(to);
        return;
      }
      navigate(slug ? workspacePath(slug, to) : to, options);
    },
    [navigate, slug],
  ) as WorkspaceNavigate;
}

/** Turns a content path into a link inside the current workspace. */
export function useWorkspacePath(): (path: string) => string {
  const { slug } = useParams<{ slug: string }>();
  return useCallback((path: string) => (slug ? workspacePath(slug, path) : path), [slug]);
}

/** The workspace named in the URL, falling back to the default one. */
export function useActiveWorkspace(): Workspace | null {
  const { slug } = useParams<{ slug: string }>();
  const { workspaces, current } = useWorkspaces();
  return (slug ? workspaces.find((w) => w.slug === slug) : null) ?? current;
}

/**
 * Whether the user may change content in the active workspace. Viewers may
 * not; the API refuses them with 403 anyway, so this only spares them controls
 * that would fail.
 */
export function useCanEdit(): boolean {
  const workspace = useActiveWorkspace();
  return workspace?.role === "editor" || workspace?.role === "admin";
}
