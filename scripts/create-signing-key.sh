#!/usr/bin/env bash
set -euo pipefail
umask 077
target="$PWD/signing/atlas-release.p12"
mkdir -p "$(dirname "$target")"
if [[ -e "$target" ]]; then
  printf 'Existing signing key kept at %s\n' "$target" >&2
  exit 1
fi
keytool -genkeypair -storetype PKCS12 -keystore "$target" -alias atlas-release \
  -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Atlas Tam Ly Hoc'
python3 - "$target" <<'PY'
import base64
from pathlib import Path
import sys
key = Path(sys.argv[1])
key.with_suffix(".p12.b64").write_bytes(base64.b64encode(key.read_bytes()))
print("Created local signing inputs in signing/. Alias: atlas-release")
PY
