#!/usr/bin/env bash
# Prints the changelog section for a given version from the core package's
# changeset-generated CHANGELOG. Used by both the publish and release
# workflows so release notes have a single source of truth.
#
# Usage: extract-changelog.sh <version>   (a leading "v" is tolerated)
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

VERSION="${1:?Usage: extract-changelog.sh <version>}"
VERSION="${VERSION#v}"
CHANGELOG="packages/core/CHANGELOG.md"

if [[ ! -f "$CHANGELOG" ]]; then
    echo "Changelog not found: $CHANGELOG" >&2
    exit 1
fi

# Changesets writes sections as "## x.y.z". Capture everything between this
# version's header and the next "## " header.
NOTES=$(awk -v ver="$VERSION" '
    $0 == "## " ver { found = 1; next }
    found && /^## / { exit }
    found { print }
' "$CHANGELOG")

# Strip leading and trailing blank lines while preserving internal ones.
NOTES=$(printf '%s\n' "$NOTES" | sed -e '/./,$!d' | tac | sed -e '/./,$!d' | tac)

if [[ -z "$NOTES" ]]; then
    echo "Release ${VERSION}"
else
    printf '%s\n' "$NOTES"
fi
