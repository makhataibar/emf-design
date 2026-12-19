#!/usr/bin/env bash
# File-backed release service used only by publish.test.mjs.
set -euo pipefail
case "$1 $2" in
  "api --paginate")
    if [[ -d draft ]]; then
      printf '[{"tag_name":"%s","id":42,"draft":true}]\n' "$GITHUB_REF_NAME"
    elif [[ -n "${EXISTING:-}" ]]; then
      printf '[{"tag_name":"%s","id":1,"draft":false}]\n' "$EXISTING"
    else
      echo '[]'
    fi ;;
  "release create")
    test "$3" = "$GITHUB_REF_NAME"
    test "$4" = --verify-tag
    test "$5" = --draft
    mkdir draft
    cp "${@: -2:1}" draft/
    if [[ ${FAULT:-} == interrupted ]]; then exit 2; fi
    cp "${@: -1}" draft/
    ;;
  "api repos/test/local/releases/42")
    zip=$(basename draft/*.zip)
    id=11
    if [[ ${FAULT:-} == replaced && -e downloaded ]]; then id=13; fi
    printf '{"id":42,"draft":true,"tag_name":"%s","assets":[{"id":%s,"name":"%s","state":"uploaded"},{"id":12,"name":"SHA256SUMS","state":"uploaded"}]}\n' "$GITHUB_REF_NAME" "$id" "$zip"
    ;;
  "api repos/test/local/releases/assets/11"|"api repos/test/local/releases/assets/12")
    test "$4" = 'Accept: application/octet-stream'
    if [[ $2 == */11 ]]; then
      cat draft/*.zip
      if [[ ${FAULT:-} == zip ]]; then echo altered; fi
    else
      cat draft/SHA256SUMS
      if [[ ${FAULT:-} == checksum ]]; then echo altered; fi
      touch downloaded
    fi ;;
  "api -X")
    test "$3 $4 $5 $6" = 'PATCH repos/test/local/releases/42 -F draft=false'
    test -f downloaded
    mv draft published
    echo '{"id":42,"draft":false,"immutable":true}'
    ;;
  "release download")
    cp published/* "$5/"
    if [[ ${FAULT:-} == public ]]; then echo altered >> "$5/SHA256SUMS"; fi
    ;;
  *) exit 99 ;;
esac
