#!/usr/bin/env bash
# Only the release job has a write token. Never execute anything from the artifact.
set -euo pipefail
: "${GH_REPO:?}" "${GITHUB_REF_NAME:?}" "${EXPECTED_DIGEST:?}"
tag=$GITHUB_REF_NAME
dir=$1
file=$(node scripts/release.mjs verify "$tag" "$dir" "$EXPECTED_DIGEST")
releases="repos/$GH_REPO/releases"

# Include private drafts. Do not adopt a partial upload from an earlier run.
matching_releases() {
  gh api --paginate "$releases?per_page=100" |
    jq -ces --arg tag "$tag" '
      select(length > 0 and all(type == "array"))
      | [.[][] | select(.tag_name == $tag)]'
}
existing=$(matching_releases)
if [[ $existing != '[]' ]]; then
  echo "Release already exists for $tag" >&2
  exit 1
fi
gh release create "$tag" --verify-tag --draft --title "EMF Design $tag" \
  --notes "Stable EMF Design package for ${tag%%-v*}. Verify the ZIP with SHA256SUMS." \
  "$dir/$file" "$dir/SHA256SUMS"
id=$(matching_releases | jq -er 'select(length == 1 and .[0].draft == true) | .[0].id | numbers')
release="$releases/$id"

# Use numeric asset IDs to download unpublished files. Compare the IDs again
# before publishing so a file replaced during verification stops the release.
draft_assets() {
  gh api "$release" | jq -ceS --arg tag "$tag" --arg zip "$file" --argjson id "$id" '
    select(.id == $id and .draft == true and .tag_name == $tag)
    | .assets | select(length == 2 and all(.state == "uploaded" and (.id | type == "number")))
    | map({key:.name,value:.id}) | from_entries
    | select(has($zip) and has("SHA256SUMS"))'
}
assets=$(draft_assets)
download=$(mktemp -d)
trap 'rm -rf "$download"' EXIT
mkdir "$download/draft" "$download/public"
for name in "$file" SHA256SUMS; do
  asset=$(jq -er --arg name "$name" '.[$name]' <<< "$assets")
  gh api "$releases/assets/$asset" -H 'Accept: application/octet-stream' > "$download/draft/$name"
done
node scripts/release.mjs verify "$tag" "$download/draft" "$EXPECTED_DIGEST"
current=$(draft_assets)
if [[ $current != "$assets" ]]; then
  echo "Draft assets changed during verification" >&2
  exit 1
fi
gh api -X PATCH "$release" -F draft=false |
  jq -e --argjson id "$id" '.id == $id and .draft == false and .immutable == true'
gh release download "$tag" --dir "$download/public"
node scripts/release.mjs verify "$tag" "$download/public" "$EXPECTED_DIGEST"
