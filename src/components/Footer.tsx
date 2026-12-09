import type { ServerVersionCheck } from "../api/version";
import { APP_COMMIT, APP_VERSION } from "../appVersion";

type FooterProps = {
    server: ServerVersionCheck;
};

/**
 * Shows both versions: the first thing to ask when something looks wrong is
 * which app and which server it happened on. The commits are in the tooltip,
 * for builds between releases.
 */
export function Footer({server: check}: FooterProps) {
    const server = check.status === "ok" || check.status === "too-old" ? check.server : null;
    const apiLabel =
        check.status === "checking" ? "…"
            : server ? `v${server.version}`
                : check.status === "too-old" ? "outdated"
                    : "unknown";

    const title = [
        `UI v${APP_VERSION}${APP_COMMIT ? ` (${APP_COMMIT})` : ""}`,
        `API ${apiLabel}${server?.commit ? ` (${server.commit})` : ""}`,
    ].join("\n");

    return (
        <footer className="py-3 text-xs text-slate-500">
            <div className="flex w-full items-center justify-between px-0">
                <div>
                    &copy; 2026 Triple Zero Labs
                </div>

                <div className="font-mono" title={title}>
                    UI v{APP_VERSION} · API {apiLabel}
                </div>
            </div>
        </footer>
    );
}
