import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../useTheme";
import { fetchProfile, type UserProfile } from "../api/users";

const itemClass =
  "flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800";

/**
 * The signed-in user's menu: profile, light/dark toggle, sign out.
 *
 * Shows the username, which the login response does not carry, so it is read
 * from the user's own record. Re-read each time the menu opens, so an email
 * changed on the profile page shows here without a reload.
 */
export function UserMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const userId = user?.userId;
  const loadProfile = useCallback(() => {
    if (!userId) return;
    fetchProfile(userId)
      .then(setProfile)
      .catch(() => {
        /* fall back to the email from sign-in */
      });
  }, [userId]);

  useEffect(loadProfile, [loadProfile]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) return null;

  const name = profile?.username ?? user.email;
  const fullName = profile ? `${profile.first_name} ${profile.last_name}`.trim() : "";
  const email = profile?.email ?? user.email;
  const initial = (name || "?").charAt(0).toUpperCase();
  const isDark = theme === "dark";

  function toggle() {
    if (!open) loadProfile();
    setOpen((v) => !v);
  }

  function goToProfile() {
    setOpen(false);
    onNavigate?.();
    navigate("/profile");
  }

  function signOut() {
    setOpen(false);
    onNavigate?.();
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-md px-1.5 py-1 text-sm font-medium text-slate-700 hover:bg-slate-100/60 dark:text-slate-200 dark:hover:bg-slate-700/60 transition"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
          {initial}
        </span>
        <span className="hidden max-w-[10rem] truncate lg:block">{name}</span>
        <span className="text-[10px] text-slate-400" aria-hidden="true">▾</span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-1 w-60 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="border-b border-slate-100 px-3 py-2.5 dark:border-slate-800">
            <div className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{fullName || name}</div>
            {email && email !== (fullName || name) && (
              <div className="truncate text-xs text-slate-500 dark:text-slate-400">{email}</div>
            )}
          </div>

          <div className="py-1">
            <button type="button" role="menuitem" onClick={goToProfile} className={itemClass}>
              <span className="w-4 text-center text-slate-400" aria-hidden="true">◉</span>
              Profile
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => setTheme(isDark ? "light" : "dark")}
              className={itemClass}
            >
              <span className="w-4 text-center text-slate-400" aria-hidden="true">{isDark ? "☼" : "☾"}</span>
              {isDark ? "Light mode" : "Dark mode"}
            </button>
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          <div className="py-1">
            <button type="button" role="menuitem" onClick={signOut} className={itemClass}>
              <span className="w-4 text-center text-slate-400" aria-hidden="true">⇥</span>
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
