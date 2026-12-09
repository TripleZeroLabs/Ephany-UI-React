import { useEffect } from "react";
import { Navigate, Outlet, useLocation, useParams } from "react-router-dom";
import { useWorkspaces } from "../context/WorkspaceContext";
import { setActiveWorkspaceSlug } from "../api/http";
import { CONTENT_SECTIONS } from "../hooks/useWorkspaceNavigate";

function Message({ children }: { children: React.ReactNode }) {
  return <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">{children}</div>;
}

/**
 * Layout for /:slug/*.
 *
 * Checks the user belongs to the workspace in the URL, points content requests
 * at it, and renders the page under it. A workspace the user is not in is
 * handled like one that does not exist, which is how the API answers too: the
 * saved slug is dropped and the user goes to their default workspace.
 *
 * The Outlet is keyed by slug, so switching workspaces unmounts every page and
 * its state: lists, dropdown options, form drafts. IDs from one workspace mean
 * nothing in another, and a stale dropdown would send them.
 */
export function WorkspaceRoute() {
  const { slug = "" } = useParams<{ slug: string }>();
  // An old link without a workspace (/assets, /projects/12/edit) matches this
  // route with a section name where the slug goes. No workspace can be called
  // that (the Framework reserves those words), so send it on to the default
  // workspace instead of reporting a workspace that does not exist.
  if (CONTENT_SECTIONS.includes(slug)) return <WorkspaceRedirect />;
  return <WorkspaceLayout slug={slug} />;
}

function WorkspaceLayout({ slug }: { slug: string }) {
  const { workspaces, loaded, error, switchTo, forget } = useWorkspaces();
  const workspace = workspaces.find((w) => w.slug === slug);

  useEffect(() => {
    if (workspace) switchTo(workspace.slug);
  }, [workspace, switchTo]);

  useEffect(() => {
    if (loaded && !error && !workspace) forget(slug);
  }, [loaded, error, workspace, slug, forget]);

  if (!loaded) return <Message>Loading workspace…</Message>;
  if (error) return <Message>Could not load your workspaces: {error}</Message>;
  if (!workspace) {
    return <Navigate to="/" replace state={{ workspaceNotFound: slug }} />;
  }

  // Set during render, before any page below mounts and fetches.
  setActiveWorkspaceSlug(workspace.slug);
  return <Outlet key={workspace.slug} />;
}

/**
 * "/" and old links without a workspace (/assets, /projects/12/edit, ...):
 * send them to the same page in the default workspace. Anything else goes to
 * that workspace's assets.
 */
export function WorkspaceRedirect() {
  const { current, loaded, error } = useWorkspaces();
  const location = useLocation();

  if (!loaded) return <Message>Loading workspaces…</Message>;
  if (error) return <Message>Could not load your workspaces: {error}</Message>;
  if (!current) return <Message>You do not belong to any workspace.</Message>;

  const section = location.pathname.split("/")[1];
  const rest = CONTENT_SECTIONS.includes(section) ? location.pathname : "/assets";
  return <Navigate to={`/${current.slug}${rest}${location.search}`} replace />;
}
