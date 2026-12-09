import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "./AuthContext";
import { createWorkspace, errorMessage, fetchWorkspaces, type Workspace } from "../api/workspaces";

/**
 * Which workspaces the signed-in user belongs to, and which one they are
 * working in.
 *
 * The URL is the source of truth for the active workspace: content lives at
 * /{slug}/... and WorkspaceRoute calls switchTo() with that slug. The slug
 * is also remembered in localStorage, so "/" and old bookmarks without a slug
 * land in the workspace used last.
 */

const ACTIVE_WORKSPACE_KEY = "activeWorkspace";

interface WorkspaceContextValue {
  workspaces: Workspace[];
  /** The workspace in use, or the default one when none has been chosen. */
  current: Workspace | null;
  loading: boolean;
  /** True once the first load has finished, whether or not it succeeded. */
  loaded: boolean;
  error: string | null;
  switchTo: (slug: string) => void;
  /** Drop a remembered slug that no longer works, e.g. after a 404. */
  forget: (slug: string) => void;
  refresh: () => Promise<Workspace[]>;
  create: (data: { name: string; slug?: string }) => Promise<Workspace>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

/**
 * The workspace to use when none is chosen: the last one used if the user is
 * still in it, else their first workspace that is not Open Ephany, else Open
 * Ephany. Most users are only Viewers in Open Ephany, so a workspace of their
 * own is the likelier place they meant to be.
 */
function pickDefault(workspaces: Workspace[], remembered: string | null): Workspace | null {
  return (
    workspaces.find((w) => w.slug === remembered) ??
    workspaces.find((w) => !w.is_open) ??
    workspaces[0] ??
    null
  );
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeSlug, setActiveSlug] = useState<string | null>(() => localStorage.getItem(ACTIVE_WORKSPACE_KEY));
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const switchTo = useCallback((slug: string) => {
    localStorage.setItem(ACTIVE_WORKSPACE_KEY, slug);
    setActiveSlug(slug);
  }, []);

  const forget = useCallback((slug: string) => {
    if (localStorage.getItem(ACTIVE_WORKSPACE_KEY) === slug) {
      localStorage.removeItem(ACTIVE_WORKSPACE_KEY);
    }
    setActiveSlug((current) => (current === slug ? null : current));
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchWorkspaces();
      setWorkspaces(list);
      return list;
    } catch (err) {
      setError(errorMessage(err));
      return [];
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, []);

  const create = useCallback(
    async (data: { name: string; slug?: string }) => {
      const created = await createWorkspace(data);
      await refresh();
      switchTo(created.slug);
      return created;
    },
    [refresh, switchTo],
  );

  // Load on sign-in; forget everything on sign-out.
  const token = user?.token;
  useEffect(() => {
    if (!token) {
      setWorkspaces([]);
      setActiveSlug(null);
      setLoaded(false);
      return;
    }
    setActiveSlug(localStorage.getItem(ACTIVE_WORKSPACE_KEY));
    void refresh();
  }, [token, refresh]);

  const current = useMemo(() => pickDefault(workspaces, activeSlug), [workspaces, activeSlug]);

  return (
    <WorkspaceContext.Provider
      value={{ workspaces, current, loading, loaded, error, switchTo, forget, refresh, create }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspaces(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspaces must be used within WorkspaceProvider");
  return ctx;
}
