import type { ServerVersionCheck } from "../api/version";
import { APP_VERSION, MIN_API_VERSION } from "../appVersion";

/** Shown when the server is older than this app needs. */
export function ServerVersionBanner({ check }: { check: ServerVersionCheck }) {
  if (check.status !== "too-old") return null;

  const running = check.server ? `version ${check.server.version}` : "an older version";

  return (
    <div
      role="alert"
      className="sticky top-0 z-50 border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800"
    >
      <div className="mx-auto max-w-5xl">
        This app (v{APP_VERSION}) needs Ephany Framework {MIN_API_VERSION} or newer, but the server
        runs {running}. Some pages will not load or save until the server is updated.
      </div>
    </div>
  );
}
