#!/usr/bin/env bash
set -euo pipefail
umask 077
if [ "$#" -ne 2 ]; then echo 'Usage: bash restore.sh /path/J08-Recovery.txt new-directory' >&2; exit 2; fi
key=$(realpath "$1")
mkdir "$2"
dest=$(realpath "$2")
cd "$(dirname "$0")"
sha256sum -c --quiet PARTS.sha256
cat J08.gpg.?? | gpg --batch --pinentry-mode loopback --passphrase-file "$key" --decrypt | tar -xf - -C "$dest"
manifest="$PWD/SHA256SUMS"
cd "$dest"
sha256sum -c --quiet "$manifest"
echo 'Verified restored files. Open J08/master.blend with maps/ alongside it.'
