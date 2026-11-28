#!/usr/bin/env python3
from argparse import ArgumentParser
from hashlib import file_digest
from pathlib import Path
import json
import re
import shutil
import subprocess

parser = ArgumentParser()
parser.add_argument("--apk", type=Path, required=True)
parser.add_argument("--sdk", type=Path, required=True)
parser.add_argument("--tag", required=True)
parser.add_argument("--out", type=Path, required=True)
parser.add_argument("--previous", type=Path)
args = parser.parse_args()

root = Path(__file__).resolve().parents[1]
version = dict(line.split("=", 1) for line in (root / "version.properties").read_text().splitlines() if line.strip())
code = int(version["VERSION_CODE"])
name = version["VERSION_NAME"]
if args.tag != f"v{name}" or code < 1 or not re.fullmatch(r"\d+\.\d+\.\d+", name):
    raise SystemExit("Tag must match version.properties and version code must be positive.")

tooling = args.sdk / "build-tools" / "35.0.0"
def run(tool, *flags):
    return subprocess.check_output([str(tooling / tool), *flags], text=True)

badging = run("aapt", "dump", "badging", str(args.apk))
actual = re.search(r"package: name='([^']+)' versionCode='([^']+)' versionName='([^']+)'", badging)
if not actual or actual.groups()[1:] != (str(code),name):
    raise SystemExit("APK version does not match version.properties.")
package = actual.group(1)
signature = run("apksigner", "verify", "--print-certs", str(args.apk))
hashes = re.findall(r"Signer #\d+ certificate SHA-256 digest:\s*([0-9a-fA-F]{64})", signature)
if len(hashes) != 1:
    raise SystemExit("The APK must be signed with one signing certificate.")
signing_hash = hashes[0].lower()
size = args.apk.stat().st_size
if not 0 < size <= 128 * 1024 * 1024:
    raise SystemExit("APK is outside the download size supported by the app.")

if args.previous:
    previous = json.loads(args.previous.read_text(encoding="utf8"))
    if previous.get("schema") != 1 or previous.get("packageName") != package:
        raise SystemExit("The previous release does not match this app.")
    if previous.get("signingSha256") != signing_hash:
        raise SystemExit("The release signing certificate changed.")
    if code <= previous["versionCode"]:
        raise SystemExit("VERSION_CODE must increase on every release.")

args.out.mkdir(parents=True, exist_ok=True)
release = args.out / "TamLyHoc.apk"
shutil.copy2(args.apk, release)
with release.open("rb") as stream:
    digest = file_digest(stream, "sha256").hexdigest()
manifest = {
    "schema": 1,
    "packageName": package,
    "versionCode": code,
    "versionName": name,
    "tag": args.tag,
    "apk": release.name,
    "size": size,
    "sha256": digest,
    "signingSha256": signing_hash,
}
(args.out / "update.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf8")
print(f"Verified signed APK and update manifest for {package} {name} ({code}).")
