#!/usr/bin/env bash
# Only the release job has a write token. Never execute anything from the artifact.
set -euo pipefail
: "${GH_REPO:?}" "${GITHUB_REF_NAME:?}" "${EXPECTED_DIGEST:?}"
tag=$GITHUB_REF_NAME
dir=$1
file=$(node scripts/release.mjs verify "$tag" "$dir" "$EXPECTED_DIGEST")
# Include drafts, and fail closed if the list cannot be read.
existing=$(gh api --paginate "repos/$GH_REPO/releases?per_page=100" --jq '.[].tag_name')
if grep -Fxq "$tag" <<< "$existing"; then
  echo "Release already exists for $tag" >&2
  exit 1
fi
gh release create "$tag" --verify-tag --title "EMF Design $tag" \
  --notes "Stable EMF Design package for ${tag%%-v*}. Verify the ZIP with SHA256SUMS." \
  "$dir/$file" "$dir/SHA256SUMS"
download=$(mktemp -d)
trap 'rm -rf "$download"' EXIT
gh release download "$tag" --dir "$download"
cmp "$dir/SHA256SUMS" "$download/SHA256SUMS"
node scripts/release.mjs verify "$tag" "$download" "$EXPECTED_DIGEST"
