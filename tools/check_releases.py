"""Compare local tags and SHA-256 manifests with published GitHub releases."""

import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
REPO = "SashaSaw/beta-ar-studio"


def output(*args):
    return subprocess.check_output(args, cwd=ROOT, text=True).strip()


def api(path):
    return json.loads(output("gh", "api", f"repos/{REPO}/{path}"))


def check(manifest):
    tag = manifest.parent.name
    release = api(f"releases/tags/{tag}")
    if release["draft"]:
        raise ValueError("release is a draft")
    commit = output("git", "rev-parse", tag + "^{}")
    if api(f"commits/{tag}")["sha"] != commit:
        raise ValueError("remote tag differs from the local commit")
    expected = {manifest.name: hashlib.sha256(manifest.read_bytes()).hexdigest()}
    for line in manifest.read_text().splitlines():
        digest, name = line.split("  ", 1)
        expected[name] = digest
    assets = {a["name"]: a for a in release["assets"]}
    if set(expected) != set(assets):
        raise ValueError(f"unexpected or missing files {set(expected) ^ set(assets)}")
    for name, digest in expected.items():
        if assets[name]["state"] != "uploaded" or assets[name]["digest"] != "sha256:" + digest:
            raise ValueError(f"unverified upload {name}")
    print(f"{tag} verified {len(assets)} assets at {commit[:8]}")


if __name__ == "__main__":
    files = sorted((ROOT / "releases").glob("*/SHA256SUMS"))
    if not files:
        sys.exit("No release manifests found")
    for path in files:
        check(path)
