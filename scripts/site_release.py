"""Prepare the deployment metadata locally; append live history on the server after rsync."""
import base64
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile


BASE_VERSION = "v1.0"
HISTORY_FILE = "release-history.json"
MARKER_FILE = "release-revision.txt"
BEIJING = timezone(timedelta(hours=8))


def next_version(version):
    match = re.fullmatch(r"v(\d+)\.(\d)", version)
    if not match:
        raise ValueError("Invalid release version")
    major, minor = map(int, match.groups())
    return f"v{major + (minor == 9)}.{(minor + 1) % 10}"


def release_history(path):
    try:
        history = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return {"schema": 1, "baseline": BASE_VERSION, "releases": []}
    if history.get("schema") != 1 or history.get("baseline") != BASE_VERSION:
        raise ValueError("Unrecognized release history; restore the previous file before deploying")
    version, run = BASE_VERSION, 0
    for entry in history["releases"]:
        version = next_version(version)
        if entry["version"] != version or entry["run"] <= run:
            raise ValueError("Release history is not in order")
        run = entry["run"]
    return history


def validate_run(history, metadata):
    if not re.fullmatch(r"[0-9a-f]{40}", metadata["commit"]) or metadata["run"] < 1:
        raise ValueError("Invalid deployment identity")
    if history["releases"]:
        last = history["releases"][-1]
        if metadata["run"] < last["run"] or (
            metadata["run"] == last["run"] and metadata["commit"] != last["commit"]
        ):
            raise ValueError("This run is older than the live release. Deploy a new commit to roll back.")


def publish(target, metadata, at=None):
    path = target / HISTORY_FILE
    history = release_history(path)
    validate_run(history, metadata)
    if (target / MARKER_FILE).read_text(encoding="ascii").strip() != metadata["commit"]:
        raise ValueError("Uploaded commit does not match the release")
    releases = history["releases"]
    if releases and releases[-1]["run"] == metadata["run"]:
        return releases[-1]
    recorded = {key for release in releases for key in release["noteIds"]}
    notes = [note for note in metadata["notes"] if note["id"] not in recorded]
    changes = [change for note in notes for change in note["changes"]]
    if not changes:
        changes = metadata["fallback"]
    entry = {
        "version": next_version(releases[-1]["version"] if releases else history["baseline"]),
        "deployedOn": (at or datetime.now(timezone.utc)).astimezone(BEIJING).date().isoformat(),
        "commit": metadata["commit"],
        "run": metadata["run"],
        "changes": changes,
        "noteIds": [note["id"] for note in notes],
    }
    releases.append(entry)
    fd, name = tempfile.mkstemp(dir=target, prefix=".release-history-")
    temp_path = Path(name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as tmp:
            json.dump(history, tmp, ensure_ascii=False, indent=2)
            tmp.write("\n")
        temp_path.chmod(0o644)
        temp_path.replace(path)
    finally:
        try:
            temp_path.unlink()
        except FileNotFoundError:
            pass
    return entry


def fallback_summary(before, commit):
    labels = (
        ("src/prototypes/live-pk-link/", "直播间重构原型或文档更新"),
        ("src/prototypes/admin-overview/", "后台运营数据概览更新"),
        ("src/prototypes/feedback-prototype/", "投诉与建议更新"),
        ("src/components/Requirements", "原型中心文档功能更新"),
        ("src/views/", "原型中心页面更新"),
    )
    if re.fullmatch(r"[0-9a-f]{40}", before):
        diff = subprocess.run(["git", "diff", "--name-only", before, commit], stdout=subprocess.PIPE, stderr=subprocess.PIPE, encoding="utf-8", errors="replace")
        if diff.returncode == 0:
            matches = [label for prefix, label in labels if any(line.startswith(prefix) for line in diff.stdout.splitlines())]
            if matches:
                return matches
    return ["原型中心站点更新（本次未补充具体改动说明）。"]


def encode(value):
    return base64.b64encode(value).decode("ascii")


def prepare():
    notes = json.loads(Path("releases/notes.json").read_text(encoding="utf-8"))
    if len({note["id"] for note in notes}) != len(notes) or any(
        not note["id"] or not note["changes"] or any(not isinstance(line, str) or not line.strip() for line in note["changes"])
        for note in notes
    ):
        raise ValueError("Release notes must have unique IDs and non-empty public descriptions")
    if not os.environ["RELEASE_TARGET"].strip():
        raise ValueError("A deployment target is required")
    commit = os.environ["GITHUB_SHA"]
    metadata = {
        "target": os.environ["RELEASE_TARGET"],
        "commit": commit,
        "run": int(os.environ["GITHUB_RUN_NUMBER"]),
        "notes": notes,
        "fallback": fallback_summary(os.environ.get("RELEASE_BEFORE", ""), commit),
    }
    validate_run({"releases": []}, metadata)
    Path("dist", MARKER_FILE).write_text(commit + "\n", encoding="ascii")
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
        print("publisher=" + encode(Path(__file__).read_bytes()), file=output)
        print("metadata=" + encode(json.dumps(metadata, ensure_ascii=False).encode("utf-8")), file=output)


def main():
    if sys.version_info < (3, 6):
        raise RuntimeError("Version management requires Python 3.6 or later")
    if sys.argv[1:] == ["prepare"]:
        prepare()
        return
    command, payload = sys.argv[1:]
    metadata = json.loads(base64.b64decode(payload, validate=True))
    raw = Path(metadata.pop("target"))
    target = raw.expanduser().resolve()
    if target == target.parent or not target.is_dir():
        raise ValueError("The deployment target must be an existing, non-root directory")
    if command == "check":
        validate_run(release_history(target / HISTORY_FILE), metadata)
        if not os.access(target, os.W_OK):
            raise PermissionError("The deployment directory is not writable")
    elif command == "publish":
        entry = publish(target, metadata)
        print(f"Recorded {entry['version']} on {entry['deployedOn']}")
    else:
        raise ValueError("Expected check or publish")


if __name__ == "__main__":
    main()
