import { useEffect, useState } from "react";
import { APP_BUILD } from "../appVersion";

type VersionPayload = {
  version: string;
  commit?: string | null;
  /** Changes with every deploy, even one that keeps the release number. */
  build?: string;
  builtAt?: string;
};

async function fetchVersion(): Promise<VersionPayload | null> {
  try {
    // cache-bust so we don’t get a stale response even if something upstream caches it
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as VersionPayload;
  } catch {
    return null;
  }
}

/**
 * Polls the deployed version.json and reports when it names a different build
 * from the one running in this tab, so the user can refresh.
 *
 * The running build is compiled in (APP_BUILD), so the comparison holds even
 * if the first poll already sees a newer deploy. In development there is no
 * version.json, and nothing is reported.
 */
export function useBuildVersion(pollMs: number = 60_000) {
  const [deployed, setDeployed] = useState<VersionPayload | null>(null);

  useEffect(() => {
    let mounted = true;

    const tick = async () => {
      const v = await fetchVersion();
      if (mounted && v) setDeployed(v);
    };

    tick();
    const timer = window.setInterval(tick, pollMs);

    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, [pollMs]);

  // Builds from before version.json carried `build` only had `version`, and
  // that held a commit or a timestamp; treat those as unknown.
  const updateAvailable = Boolean(deployed?.build && deployed.build !== APP_BUILD);

  return { deployed, updateAvailable };
}
