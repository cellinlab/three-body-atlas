"""Optional rebuild of the nine runtime layers from verified original sources."""

import hashlib
import subprocess
import sys
from pathlib import Path

if len(sys.argv) < 2:
    raise SystemExit("python scripts/audio/prepare.py <cache-dir> [--fetch]")


def verify():
    manifest = Path(__file__).with_name("sources.tsv")
    for entry in manifest.read_text().splitlines():
        name, sha, url = entry.split("\t")
        path = Path(sys.argv[1]) / name
        if not path.exists() and "--fetch" in sys.argv:
            print("Fetching", name)
            data = subprocess.check_output(
                ["curl", "--fail", "--show-error", "--silent", "--location", "--retry", "2", url]
            )
            if hashlib.sha256(data).hexdigest() != sha:
                raise ValueError("Remote sample has changed: " + name)
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != sha:
            raise ValueError("Missing or changed sample: " + name)


if __name__ == "__main__":
    verify()
    import arrange
    import foley

    foley.prepare()
    arrange.arrange()
