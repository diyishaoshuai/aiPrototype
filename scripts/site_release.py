"""Prepare the deployment metadata locally; publish only live-room requirements revisions after rsync."""
import base64
from datetime import datetime, timedelta, timezone
from io import BytesIO
import json
import os
from pathlib import Path
import re
import sys
import tempfile
from xml.dom import minidom
from zipfile import ZipFile


BASE_VERSION = "v1.0"
HISTORY_FILE = "release-history.json"
MARKER_FILE = "release-revision.txt"
BEIJING = timezone(timedelta(hours=8))
DOCUMENT_TITLE = "直播间重构需求文档"
REVISION_AUTHOR = "张森威"
WORD_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
REVISION_HEADERS = ("版本", "修订日期", "修订人", "修订说明")
DOCUMENT_SCOPE = "live-pk-link"
# Only migrate known deployments. The first two belong to the existing document;
# the remaining releases were for activity statistics and the site itself.
LEGACY_RELEASES = (
    ("v1.1", "cbf156c86505a3c5f0a7733ddd76797ab03b9103", "live-pk-replay-and-exit"),
    ("v1.2", "4c7077407416d3a758db8b49ff9531504d56ce2e", "live-pk-unified-release-version"),
    ("v1.3", "9812015e2ec8d8d4a553b3b90629db6e9a3b7eea", "yunlu-activity-statistics-20261216"),
    ("v1.4", "c5c0a01ed98a7fe0a10d6c36133d7a14e1233116", "desktop-prototype-hub-workspace-20261216"),
)
LEGACY_ARCHIVE = "legacy-site-history.json"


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
        return {"schema": 1, "scope": DOCUMENT_SCOPE, "baseline": BASE_VERSION, "releases": []}
    if history.get("schema") != 1 or history.get("baseline") != BASE_VERSION:
        raise ValueError("Unrecognized release history; restore the previous file before deploying")
    version, run = BASE_VERSION, 0
    for entry in history["releases"]:
        version = next_version(version)
        if entry["version"] != version or entry["run"] <= run:
            raise ValueError("Release history is not in order")
        run = entry["run"]
    releases = history["releases"]
    current = history.get("current")
    if "scope" not in history and current is None:
        if len(releases) > len(LEGACY_RELEASES) or any(
            (row["version"], row["commit"], row["noteIds"]) != (version_id, commit, [note])
            for row, (version_id, commit, note) in zip(releases, LEGACY_RELEASES)
        ):
            raise ValueError("Check unknown legacy records before migrating the document")
        if releases:
            last_build = releases[-1]
            history["releases"] = releases[:2]
            history["current"] = {
                "commit": last_build["commit"], "run": last_build["run"],
                "version": history["releases"][-1]["version"],
            }
    elif (history.get("scope") != DOCUMENT_SCOPE or not current or
          current["run"] < run or current["version"] != version):
        raise ValueError("Current build does not match the requirements history")
    return history


def validate_run(history, metadata):
    if not re.fullmatch(r"[0-9a-f]{40}", metadata["commit"]) or metadata["run"] < 1:
        raise ValueError("Invalid deployment identity")
    last = history.get("current")
    if last:
        if metadata["run"] < last["run"] or (
            metadata["run"] == last["run"] and metadata["commit"] != last["commit"]
        ):
            raise ValueError("This run is older than the live release. Deploy a new commit to roll back.")


def revision_cells(entry):
    return entry["version"], entry["deployedOn"], entry.get("author", REVISION_AUTHOR), "；".join(entry["changes"])


def live_markdown(source, releases):
    lines = source.splitlines(keepends=True)
    if not lines or lines[0].strip() != "# " + DOCUMENT_TITLE:
        raise ValueError("The Markdown export must be generated from the unversioned source")
    original_row = next((i for i, line in enumerate(lines) if line.startswith("| " + BASE_VERSION + " |")), None)
    if original_row is None:
        raise ValueError("The Markdown export is missing its original revision")
    lines[0] = "# {} {}\n".format(DOCUMENT_TITLE, releases[-1]["version"] if releases else BASE_VERSION)
    def cell(value):
        return " ".join(value.splitlines()).replace("\\", "\\\\").replace("|", "\\|").replace("<", "&lt;").replace(">", "&gt;")
    lines[original_row:original_row] = [
        "| " + " | ".join(cell(value) for value in revision_cells(entry)) + " |\n"
        for entry in reversed(releases)
    ]
    return "".join(lines).encode("utf-8")


def live_word(source, releases):
    def direct(parent, tag):
        return [node for node in parent.childNodes if node.namespaceURI == WORD_NS and node.localName == tag]

    def word_text(parent):
        return "".join(t.firstChild.data if t.firstChild else "" for t in parent.getElementsByTagNameNS(WORD_NS, "t"))

    def replace_text(parent, value):
        runs = parent.getElementsByTagNameNS(WORD_NS, "t")
        if not runs:
            raise ValueError("Missing text run in the Word export")
        for index, run in enumerate(runs):
            if run.firstChild:
                run.firstChild.data = value if index == 0 else ""
            elif index == 0:
                run.appendChild(run.ownerDocument.createTextNode(value))

    buffer = BytesIO()
    with ZipFile(source) as template, ZipFile(buffer, "w") as output:
        xml = minidom.parseString(template.read("word/document.xml"))
        body = xml.getElementsByTagNameNS(WORD_NS, "body")[0]
        title = next((p for p in direct(body, "p") if word_text(p) == DOCUMENT_TITLE), None)
        table = next((tbl for tbl in direct(body, "tbl")
                      if direct(tbl, "tr") and tuple(word_text(c) for c in direct(direct(tbl, "tr")[0], "tc")) == REVISION_HEADERS), None)
        if title is None or table is None or len(direct(table, "tr")) != 2:
            raise ValueError("The Word export must have an unversioned title and one original revision")
        original_row = direct(table, "tr")[1]
        if word_text(direct(original_row, "tc")[0]) != BASE_VERSION:
            raise ValueError("The Word export is missing its original revision")
        title_text = DOCUMENT_TITLE + " " + (releases[-1]["version"] if releases else BASE_VERSION)
        replace_text(title, title_text)
        for entry in reversed(releases):
            row = original_row.cloneNode(deep=True)
            for col, value in zip(direct(row, "tc"), revision_cells(entry)):
                replace_text(col, " ".join(value.splitlines()))
            table.insertBefore(row, original_row)
        core = minidom.parseString(template.read("docProps/core.xml"))
        core_title = core.getElementsByTagNameNS("http://purl.org/dc/elements/1.1/", "title")
        if core_title:
            t = core_title[0]
            while t.firstChild:
                t.removeChild(t.firstChild)
            t.appendChild(core.createTextNode(title_text))
        updates = {"word/document.xml": xml.toxml(encoding="utf-8"), "docProps/core.xml": core.toxml(encoding="utf-8")}
        for member in template.infolist():
            output.writestr(member, updates[member.filename] if member.filename in updates else template.read(member))
    return buffer.getvalue()


def write_public_file(path, content):
    fd, name = tempfile.mkstemp(dir=path.parent, prefix=".release-")
    temp_path = Path(name)
    try:
        with os.fdopen(fd, "wb") as tmp:
            tmp.write(content)
        temp_path.chmod(0o644)
        temp_path.replace(path)
    finally:
        try:
            temp_path.unlink()
        except FileNotFoundError:
            pass


def write_release_documents(target, templates, releases):
    for ext in ("md", "docx"):
        if not re.fullmatch(ext + r"/requirements-[A-Za-z0-9_-]+\." + ext, templates[ext]):
            raise ValueError("Unexpected release document path")
    markdown = live_markdown((target / templates["md"]).read_text(encoding="utf-8"), releases)
    word = live_word(target / templates["docx"], releases)
    folder = target / "release-documents" / DOCUMENT_SCOPE / (releases[-1]["version"] if releases else BASE_VERSION)
    folder.mkdir(parents=True, exist_ok=True)
    write_public_file(folder / "requirements.md", markdown)
    write_public_file(folder / "requirements.docx", word)


def publish(target, metadata, at=None):
    path = target / HISTORY_FILE
    history = release_history(path)
    validate_run(history, metadata)
    if (target / MARKER_FILE).read_text(encoding="ascii").strip() != metadata["commit"]:
        raise ValueError("Uploaded commit does not match the release")
    releases = history["releases"]
    current = history.get("current")
    if current and current["run"] == metadata["run"]:
        return current
    if "scope" not in history:
        archive = target / "release-documents" / LEGACY_ARCHIVE
        archive.parent.mkdir(parents=True, exist_ok=True)
        previous = path.read_bytes()
        if not archive.exists():
            write_public_file(archive, previous)
        elif archive.read_bytes() != previous:
            raise ValueError("Existing legacy archive differs from the source")
        history["scope"] = DOCUMENT_SCOPE
    recorded = {key for release in releases for key in release["noteIds"]}
    notes = [note for note in metadata["notes"] if note.get("scope") == "requirements" and note["id"] not in recorded]
    version = releases[-1]["version"] if releases else history["baseline"]
    if notes:
        version = next_version(version)
        releases.append({
            "version": version,
            "deployedOn": (at or datetime.now(timezone.utc)).astimezone(BEIJING).date().isoformat(),
            "commit": metadata["commit"],
            "run": metadata["run"],
            "changes": [change for note in notes for change in note["changes"]],
            "author": REVISION_AUTHOR,
            "noteIds": [note["id"] for note in notes],
        })
    current = {"version": version, "commit": metadata["commit"], "run": metadata["run"], "documents": False}
    if "templates" in metadata:
        write_release_documents(target, metadata["templates"], releases)
        current["documents"] = True
    history["current"] = current
    write_public_file(path, (json.dumps(history, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))
    return current


def encode(value):
    return base64.b64encode(value).decode("ascii")


def prepare():
    notes = json.loads(Path("releases/notes.json").read_text(encoding="utf-8"))
    if len({note["id"] for note in notes}) != len(notes) or any(
        not note["id"] or note["id"] in {row[2] for row in LEGACY_RELEASES[2:]} or note.get("scope") != "requirements"
        or not note["changes"] or any(not isinstance(line, str) or not line.strip() for line in note["changes"])
        for note in notes
    ):
        raise ValueError("Use unique IDs and non-empty public descriptions for requirements changes only")
    if not os.environ["RELEASE_TARGET"].strip():
        raise ValueError("A deployment target is required")
    commit = os.environ["GITHUB_SHA"]
    dist = Path("dist")
    templates = {}
    for ext in ("md", "docx"):
        candidates = list((dist / ext).glob("requirements-*." + ext))
        if len(candidates) != 1:
            raise ValueError("The build must contain one requirements template for " + ext)
        templates[ext] = candidates[0].relative_to(dist).as_posix()
    metadata = {
        "target": os.environ["RELEASE_TARGET"],
        "commit": commit,
        "run": int(os.environ["GITHUB_RUN_NUMBER"]),
        "notes": notes,
        "templates": templates,
    }
    validate_run({"releases": []}, metadata)
    (dist / MARKER_FILE).write_text(commit + "\n", encoding="ascii")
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
        current = publish(target, metadata)
        print(f"Published build with requirements {current['version']}")
    else:
        raise ValueError("Expected check or publish")


if __name__ == "__main__":
    main()
