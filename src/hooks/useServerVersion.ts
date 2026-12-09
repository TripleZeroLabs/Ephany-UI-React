import { useEffect, useState } from "react";
import { fetchServerVersion, type ServerVersionCheck } from "../api/version";
import { MIN_API_VERSION, compareVersions } from "../appVersion";

/**
 * Asks the server which release it runs, once, and whether that is new
 * enough for this build of the app.
 *
 * Checked up front so an outdated server is reported as one clear message,
 * instead of as a stream of failed requests on every page.
 */
export function useServerVersion(): ServerVersionCheck {
  const [check, setCheck] = useState<ServerVersionCheck>({ status: "checking" });

  useEffect(() => {
    let cancelled = false;
    fetchServerVersion()
      .then((server) => {
        if (cancelled) return;
        if (server && compareVersions(server.version, MIN_API_VERSION) >= 0) {
          setCheck({ status: "ok", server });
        } else {
          setCheck({ status: "too-old", server });
        }
      })
      .catch(() => {
        if (!cancelled) setCheck({ status: "unknown" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return check;
}
