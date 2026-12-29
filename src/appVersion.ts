/*
 * This build's version, compiled in by vite.config.ts.
 *
 * APP_VERSION is the release (package.json "version", tagged v<version>).
 * APP_BUILD also names the commit, so two deploys of the same release differ.
 */

declare const __APP_VERSION__: string;
declare const __APP_COMMIT__: string | null;
declare const __APP_BUILD__: string;

export const APP_VERSION: string = __APP_VERSION__;
export const APP_COMMIT: string | null = __APP_COMMIT__;
export const APP_BUILD: string = __APP_BUILD__;

/**
 * The oldest Ephany Framework release this app works with.
 *
 * Raise it whenever the app starts relying on something a release added or
 * changed. 0.5.0 added the manufacturer ID and its suggestions; older servers
 * ignore the ID, so one typed into the form would be lost without an error.
 */
export const MIN_API_VERSION = "0.5.0";

/** Compares MAJOR.MINOR.PATCH strings. Anything else sorts as 0.0.0. */
export function compareVersions(a: string, b: string): number {
  const parts = (v: string) => {
    const match = /^v?(\d+)\.(\d+)\.(\d+)/.exec(v);
    return match ? match.slice(1).map(Number) : [0, 0, 0];
  };
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) {
    if (x[i] !== y[i]) return x[i] - y[i];
  }
  return 0;
}
