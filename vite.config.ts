import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/*
 * Which build this is.
 *
 * The release number is package.json's "version", set by hand when releasing
 * and tagged v<version>. It is read from the file, not from the tag, because
 * hosts often build from a shallow clone with no tags in it.
 *
 * The commit comes from the host's environment if it provides one, otherwise
 * from git, so a build between releases can be told apart from the release.
 */
function appVersion(): string {
  const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
  return pkg.version;
}

function appCommit(env: Record<string, string>): string | null {
  const fromHost =
    env.VITE_APP_COMMIT ||
    env.GIT_SHA ||
    env.VERCEL_GIT_COMMIT_SHA ||
    env.CF_PAGES_COMMIT_SHA ||
    env.COMMIT_REF; // Netlify
  if (fromHost) return fromHost.slice(0, 7);
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return null;
  }
}

/**
 * Writes dist/version.json, which open tabs poll to notice a new deploy.
 * `build` changes with every deploy, even one that does not change the
 * release number.
 */
function versionFile(version: string, commit: string | null): Plugin {
  return {
    name: "ephany-version-file",
    apply: "build",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: JSON.stringify(
          { version, commit, build: buildId(version, commit), builtAt: new Date().toISOString() },
          null,
          2,
        ),
      });
    },
  };
}

function buildId(version: string, commit: string | null): string {
  return commit ? `${version}+${commit}` : version;
}

export default defineConfig(({ command, mode }) => {
  // Load env variables for this mode
  const env = loadEnv(mode, process.cwd(), "");

  // The API's address is built into the bundle. Without it a deployed app would
  // call localhost on each visitor's own machine, so fail here instead.
  if (command === "build" && !env.VITE_API_BASE_URL) {
    throw new Error(
      "Set VITE_API_BASE_URL to the API's address, e.g. VITE_API_BASE_URL=https://api.ephany.io",
    );
  }

  const version = appVersion();
  const commit = appCommit({ ...process.env, ...env } as Record<string, string>);

  return {
    plugins: [react(), versionFile(version, commit)],
    define: {
      __APP_VERSION__: JSON.stringify(version),
      __APP_COMMIT__: JSON.stringify(commit),
      __APP_BUILD__: JSON.stringify(buildId(version, commit)),
    },
  };
});
