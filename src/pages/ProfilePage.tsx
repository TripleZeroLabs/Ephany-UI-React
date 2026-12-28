import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { usePageTitle } from "../hooks/usePageTitle";
import { errorMessage } from "../api/http";
import { UNIT_CHOICES, fetchProfile, updateProfile, type UserProfile, type UserSettings } from "../api/users";

const inputClass =
  "w-full border border-slate-300 dark:border-slate-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 disabled:opacity-60";
const labelClass = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1";
const sectionClass = "rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900";
const buttonClass =
  "rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50";

type Status = { kind: "ok" | "error"; text: string } | null;

function StatusLine({ status }: { status: Status }) {
  if (!status) return null;
  return (
    <p
      className={`whitespace-pre-wrap text-sm ${
        status.kind === "ok" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
      }`}
    >
      {status.text}
    </p>
  );
}

/** The signed-in user's own account: name, email, units and password. */
export function ProfilePage() {
  usePageTitle("Profile");
  const { user } = useAuth();
  const userId = user?.userId;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [account, setAccount] = useState({ first_name: "", last_name: "", email: "" });
  const [units, setUnits] = useState<UserSettings | null>(null);
  const [password, setPassword] = useState({ next: "", confirm: "" });

  const [saving, setSaving] = useState<"account" | "units" | "password" | null>(null);
  const [accountStatus, setAccountStatus] = useState<Status>(null);
  const [unitsStatus, setUnitsStatus] = useState<Status>(null);
  const [passwordStatus, setPasswordStatus] = useState<Status>(null);

  function apply(p: UserProfile) {
    setProfile(p);
    setAccount({ first_name: p.first_name, last_name: p.last_name, email: p.email });
    setUnits(p.settings);
  }

  useEffect(() => {
    if (!userId) return;
    fetchProfile(userId)
      .then(apply)
      .catch((err) => setLoadError(errorMessage(err)));
  }, [userId]);

  async function saveAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setSaving("account");
    setAccountStatus(null);
    try {
      apply(await updateProfile(userId, account));
      setAccountStatus({ kind: "ok", text: "Saved." });
    } catch (err) {
      setAccountStatus({ kind: "error", text: errorMessage(err) });
    } finally {
      setSaving(null);
    }
  }

  async function saveUnits(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !units) return;
    setSaving("units");
    setUnitsStatus(null);
    try {
      apply(await updateProfile(userId, { settings: units }));
      setUnitsStatus({ kind: "ok", text: "Saved. Dimensions now display in these units." });
    } catch (err) {
      setUnitsStatus({ kind: "error", text: errorMessage(err) });
    } finally {
      setSaving(null);
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    if (password.next !== password.confirm) {
      setPasswordStatus({ kind: "error", text: "The passwords do not match." });
      return;
    }
    setSaving("password");
    setPasswordStatus(null);
    try {
      await updateProfile(userId, { password: password.next });
      setPassword({ next: "", confirm: "" });
      setPasswordStatus({ kind: "ok", text: "Password changed." });
    } catch (err) {
      setPasswordStatus({ kind: "error", text: errorMessage(err) });
    } finally {
      setSaving(null);
    }
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-700 dark:bg-red-900/30 dark:text-red-300">
          Could not load your profile: {loadError}
        </div>
      </div>
    );
  }

  if (!profile) {
    return <div className="p-12 text-center text-sm text-slate-500">Loading profile…</div>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <div>
        <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Profile</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Signed in as <span className="font-medium text-slate-700 dark:text-slate-200">{profile.username}</span>
        </p>
      </div>

      {/* Account */}
      <form onSubmit={saveAccount} className={`${sectionClass} space-y-4`}>
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Account</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>First name</label>
            <input
              value={account.first_name}
              onChange={(e) => setAccount((a) => ({ ...a, first_name: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Last name</label>
            <input
              value={account.last_name}
              onChange={(e) => setAccount((a) => ({ ...a, last_name: e.target.value }))}
              className={inputClass}
            />
          </div>
        </div>
        <div>
          <label className={labelClass}>
            Email <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            required
            value={account.email}
            onChange={(e) => setAccount((a) => ({ ...a, email: e.target.value }))}
            className={inputClass}
          />
        </div>
        <div className="flex items-center justify-between gap-4">
          <StatusLine status={accountStatus} />
          <button type="submit" disabled={saving === "account"} className={`${buttonClass} ml-auto`}>
            {saving === "account" ? "Saving…" : "Save"}
          </button>
        </div>
      </form>

      {/* Units */}
      {units && (
        <form onSubmit={saveUnits} className={`${sectionClass} space-y-4`}>
          <div>
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Units</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">How the API reports asset dimensions to you.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {(Object.keys(UNIT_CHOICES) as (keyof UserSettings)[]).map((key) => (
              <div key={key}>
                <label className={labelClass}>{UNIT_CHOICES[key].label}</label>
                <select
                  value={units[key]}
                  onChange={(e) => setUnits((u) => (u ? { ...u, [key]: e.target.value } : u))}
                  className={inputClass}
                >
                  {UNIT_CHOICES[key].options.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-4">
            <StatusLine status={unitsStatus} />
            <button type="submit" disabled={saving === "units"} className={`${buttonClass} ml-auto`}>
              {saving === "units" ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      )}

      {/* Password */}
      <form onSubmit={savePassword} className={`${sectionClass} space-y-4`}>
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Change password</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>New password</label>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={password.next}
              onChange={(e) => setPassword((p) => ({ ...p, next: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Confirm new password</label>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={password.confirm}
              onChange={(e) => setPassword((p) => ({ ...p, confirm: e.target.value }))}
              className={inputClass}
            />
          </div>
        </div>
        <div className="flex items-center justify-between gap-4">
          <StatusLine status={passwordStatus} />
          <button
            type="submit"
            disabled={saving === "password" || !password.next}
            className={`${buttonClass} ml-auto`}
          >
            {saving === "password" ? "Saving…" : "Change password"}
          </button>
        </div>
      </form>
    </div>
  );
}
