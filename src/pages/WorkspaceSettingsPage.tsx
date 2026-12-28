import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useWorkspaces } from "../context/WorkspaceContext";
import { usePageTitle } from "../hooks/usePageTitle";
import {
  ROLES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  addMember,
  errorMessage,
  fetchMembers,
  removeMember,
  renameWorkspace,
  updateMemberRole,
  type Membership,
  type Role,
} from "../api/workspaces";

const inputClass =
  "border border-slate-300 dark:border-slate-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500";

const sectionClass = "rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900";

/**
 * One workspace: its name, its members and their roles.
 *
 * Admins rename the workspace and add, re-role and remove members. Everyone
 * else sees only their own membership (the API does not list other members to
 * them) and may leave, except the shared open workspace, which nobody leaves.
 */
export function WorkspaceSettingsPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { workspaces, loading: workspacesLoading, refresh, switchTo } = useWorkspaces();

  const workspace = workspaces.find((w) => w.slug === slug) ?? null;
  const isAdmin = workspace?.role === "admin";

  usePageTitle(workspace ? `${workspace.name} · Workspace` : "Workspace");

  const [members, setMembers] = useState<Membership[]>([]);
  const [membersLoading, setMembersLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Rename
  const [name, setName] = useState("");
  const [renaming, setRenaming] = useState(false);

  // Add member
  const [identifier, setIdentifier] = useState("");
  const [newRole, setNewRole] = useState<Role>("viewer");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (workspace) setName(workspace.name);
  }, [workspace]);

  const loadMembers = useCallback(async () => {
    setMembersLoading(true);
    try {
      setMembers(await fetchMembers(slug));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setMembersLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    if (!workspace) return;
    void loadMembers();
    // Reload when the workspace or the caller's role in it changes.
  }, [workspace?.slug, workspace?.role, loadMembers]); // eslint-disable-line react-hooks/exhaustive-deps

  function flash(message: string) {
    setError(null);
    setNotice(message);
  }

  async function handleRename(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace || !name.trim() || name.trim() === workspace.name) return;
    setRenaming(true);
    setError(null);
    try {
      await renameWorkspace(slug, name.trim());
      await refresh();
      flash("Workspace renamed.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setRenaming(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const value = identifier.trim();
    if (!value) return;
    setAdding(true);
    setError(null);
    try {
      // The API takes either a username or an email, never both.
      const who = value.includes("@") ? { email: value } : { username: value };
      const added = await addMember(slug, { ...who, role: newRole });
      setMembers((prev) => [...prev, added]);
      setIdentifier("");
      setNewRole("viewer");
      flash(`Added ${added.username} as ${ROLE_LABELS[added.role]}.`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setAdding(false);
    }
  }

  async function handleRoleChange(member: Membership, role: Role) {
    const isSelf = member.user_id === user?.userId;
    if (isSelf && member.role === "admin" && role !== "admin") {
      const ok = window.confirm(
        "Step down from admin? You will no longer be able to manage this workspace's members.",
      );
      if (!ok) return;
    }
    setBusyId(member.id);
    setError(null);
    try {
      const updated = await updateMemberRole(slug, member.id, role);
      setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      flash(`${updated.username} is now ${ROLE_LABELS[updated.role]}.`);
      if (isSelf) await refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(member: Membership) {
    const isSelf = member.user_id === user?.userId;
    const ok = window.confirm(
      isSelf
        ? `Leave ${workspace?.name}? An admin will have to add you back.`
        : `Remove ${member.username} from ${workspace?.name}?`,
    );
    if (!ok) return;
    setBusyId(member.id);
    setError(null);
    try {
      await removeMember(slug, member.id);
      if (isSelf) {
        const remaining = await refresh();
        const fallback = remaining.find((w) => w.is_open) ?? remaining[0];
        if (fallback) switchTo(fallback.slug);
        navigate("/", { replace: true });
        return;
      }
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      flash(`Removed ${member.username}.`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  if (!workspace) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
        {workspacesLoading ? "Loading workspace…" : "Workspace not found, or you are not a member of it."}
      </div>
    );
  }

  const adminCount = members.filter((m) => m.role === "admin").length;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      {/* Title */}
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">{workspace.name}</h1>
          {workspace.is_open && (
            <span className="rounded-sm bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
              Shared with everyone
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          <span className="font-mono text-xs">{workspace.slug}</span>
          {workspace.role && (
            <>
              {" · "}You are {workspace.role === "admin" ? "an" : "a"} {ROLE_LABELS[workspace.role]}
            </>
          )}
        </p>
      </div>

      {error && (
        <div className="whitespace-pre-wrap rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-700 dark:bg-red-900/30 dark:text-red-300">
          {error}
        </div>
      )}
      {notice && !error && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Rename */}
      {isAdmin && (
        <section className={sectionClass}>
          <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Name</h2>
          <form onSubmit={handleRename} className="flex gap-2">
            <input required value={name} onChange={(e) => setName(e.target.value)} className={`${inputClass} flex-1`} />
            <button
              type="submit"
              disabled={renaming || !name.trim() || name.trim() === workspace.name}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {renaming ? "Saving…" : "Rename"}
            </button>
          </form>
        </section>
      )}

      {/* Members */}
      <section className={sectionClass}>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {isAdmin ? "Members" : "Your membership"}
          </h2>
          {isAdmin && !membersLoading && (
            <span className="text-xs text-slate-400">{members.length} total</span>
          )}
        </div>

        {isAdmin && (
          <form onSubmit={handleAdd} className="mb-5 flex flex-col gap-2 sm:flex-row">
            <input
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Username or email of an existing user"
              className={`${inputClass} flex-1`}
            />
            <select value={newRole} onChange={(e) => setNewRole(e.target.value as Role)} className={inputClass}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={adding || !identifier.trim()}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {adding ? "Adding…" : "Add member"}
            </button>
          </form>
        )}

        {membersLoading ? (
          <p className="py-6 text-center text-sm text-slate-400">Loading members…</p>
        ) : (
          <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-slate-700">
            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-700">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">User</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">Role</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {members.map((m) => {
                  const isSelf = m.user_id === user?.userId;
                  const lastAdmin = m.role === "admin" && adminCount <= 1;
                  const canRemove = !workspace.is_open && (isAdmin || isSelf);
                  return (
                    <tr key={m.id}>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-slate-800 dark:text-slate-100">
                          {m.username}
                          {isSelf && <span className="ml-1.5 text-xs font-normal text-slate-400">(you)</span>}
                        </div>
                        {m.email && <div className="text-xs text-slate-500 dark:text-slate-400">{m.email}</div>}
                      </td>
                      <td className="px-3 py-2.5">
                        {isAdmin ? (
                          <select
                            value={m.role}
                            disabled={busyId === m.id || lastAdmin}
                            title={lastAdmin ? "Make someone else an admin first" : ROLE_DESCRIPTIONS[m.role]}
                            onChange={(e) => handleRoleChange(m, e.target.value as Role)}
                            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-slate-700 dark:text-slate-200">{ROLE_LABELS[m.role]}</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {canRemove && (
                          <button
                            type="button"
                            disabled={busyId === m.id || lastAdmin}
                            title={lastAdmin ? "Make someone else an admin first" : undefined}
                            onClick={() => handleRemove(m)}
                            className="text-xs text-red-600 hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline dark:text-red-400"
                          >
                            {isSelf ? "Leave" : "Remove"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!isAdmin && (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Only admins of this workspace can see its other members.
          </p>
        )}
        {workspace.is_open && (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Every user belongs to this workspace. Members cannot be removed from it.
          </p>
        )}
      </section>

      {/* Role reference */}
      <section className="px-1">
        <dl className="grid gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 sm:grid-cols-[auto_1fr]">
          {ROLES.map((r) => (
            <div key={r} className="contents">
              <dt className="font-medium text-slate-600 dark:text-slate-300">{ROLE_LABELS[r]}</dt>
              <dd>{ROLE_DESCRIPTIONS[r]}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
