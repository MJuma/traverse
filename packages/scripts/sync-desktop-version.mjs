#!/usr/bin/env node
// Propagates the canonical version from packages/core/package.json into the
// (private, changeset-ignored) desktop package so the Tauri app, its Cargo
// crate, and the lockfile never drift from the published library version.
//
// Usage:
//   node packages/scripts/sync-desktop-version.mjs           # write the version
//   node packages/scripts/sync-desktop-version.mjs --check   # fail if out of sync

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, "..", "..");
const checkOnly = process.argv.includes("--check");

const coreVersion = JSON.parse(
    readFileSync(resolve(repoRoot, "packages/core/package.json"), "utf8"),
).version;

if (!/^\d+\.\d+\.\d+/.test(coreVersion)) {
    throw new Error(`Unexpected core version: "${coreVersion}"`);
}

// Each target: the file to patch and a regex whose first capture group ends
// right before the version value and whose second capture group is the
// closing delimiter. Only the first match is replaced.
const targets = [
    {
        path: "packages/desktop/package.json",
        pattern: /("version":\s*")([^"]+)(")/,
    },
    {
        path: "packages/desktop/src-tauri/tauri.conf.json",
        pattern: /("version":\s*")([^"]+)(")/,
    },
    {
        path: "packages/desktop/src-tauri/Cargo.toml",
        pattern: /(\[package\][\s\S]*?\nversion\s*=\s*")([^"]+)(")/,
    },
    {
        path: "packages/desktop/src-tauri/Cargo.lock",
        pattern: /(name = "traverse"\nversion = ")([^"]+)(")/,
    },
];

const drifted = [];

for (const { path, pattern } of targets) {
    const absPath = resolve(repoRoot, path);
    const original = readFileSync(absPath, "utf8");
    const match = original.match(pattern);

    if (!match) {
        throw new Error(`Could not find a version field in ${path}`);
    }

    const current = match[2];

    if (current === coreVersion) {
        continue;
    }

    drifted.push({ path, from: current, to: coreVersion });

    if (!checkOnly) {
        const updated = original.replace(pattern, `$1${coreVersion}$3`);
        writeFileSync(absPath, updated);
    }
}

if (checkOnly) {
    if (drifted.length > 0) {
        console.error(
            `❌ Desktop version out of sync with core (${coreVersion}):`,
        );
        for (const { path, from } of drifted) {
            console.error(`   ${path}: ${from} → ${coreVersion}`);
        }
        console.error("Run 'pnpm changeset:version' (or 'node packages/scripts/sync-desktop-version.mjs') and commit the result.");
        process.exit(1);
    }
    console.log(`✅ Desktop version in sync with core (${coreVersion}).`);
} else if (drifted.length > 0) {
    console.log(`✅ Synced desktop version to ${coreVersion}:`);
    for (const { path, from } of drifted) {
        console.log(`   ${path}: ${from} → ${coreVersion}`);
    }
} else {
    console.log(`✅ Desktop version already at ${coreVersion} — nothing to do.`);
}
