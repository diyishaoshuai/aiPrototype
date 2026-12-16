import base64
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipFile

from site_release import HISTORY_FILE, MARKER_FILE, DOCUMENT_SCOPE, LEGACY_ARCHIVE, LEGACY_RELEASES, next_version, publish, release_history


def stage_templates(folder):
    source = Path(__file__).resolve().parents[1] / "src/prototypes/live-pk-link/downloads"
    paths = {}
    for ext in ("md", "docx"):
        relative = Path(ext) / ("requirements-test." + ext)
        staged = folder / relative
        staged.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source / ("requirements." + ext), staged)
        paths[ext] = relative.as_posix()
    return paths


class SiteReleaseTests(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        self.target = Path(root.name)
        self.metadata = {
            "run": 100, "commit": "a" * 40,
            "notes": [{"id": "first", "scope": "requirements", "changes": ["燃 Live：双人再来一局"]}],
        }
        self.marker("a")
        self.time = datetime(2026, 12, 11, 16, 1, tzinfo=timezone.utc)

    def marker(self, letter):
        (self.target / MARKER_FILE).write_text(letter * 40 + "\n", encoding="ascii")

    def history(self):
        return release_history(self.target / HISTORY_FILE)["releases"]

    def current(self):
        return release_history(self.target / HISTORY_FILE)["current"]

    def test_rollover_uses_integer_steps(self):
        self.assertEqual(next_version("v1.9"), "v2.0")
        with self.assertRaises(ValueError):
            next_version("v1.10")

    def test_publish_records_beijing_date_and_deduplicates_a_retry(self):
        first = publish(self.target, self.metadata, self.time)
        revisions = self.history()
        self.assertEqual((first["version"], revisions[0]["deployedOn"]), ("v1.1", "2026-12-12"))
        another_date = datetime(2026, 12, 13, tzinfo=timezone.utc)
        self.assertEqual(publish(self.target, self.metadata, another_date), first)
        self.assertEqual(self.history(), revisions)

    def test_next_deploy_keeps_history_and_only_uses_unpublished_notes(self):
        publish(self.target, self.metadata, self.time)
        first = self.history()[0]
        self.marker("b")
        more = {"id": "second", "scope": "requirements", "changes": ["新增一条 PK 规则"]}
        second = publish(self.target, dict(self.metadata, run=101, commit="b" * 40, notes=self.metadata["notes"] + [more]), self.time)
        second_revision = self.history()[-1]
        self.assertEqual((second["version"], second_revision["changes"]), ("v1.2", more["changes"]))
        self.marker("c")
        third = publish(self.target, dict(self.metadata, run=104, commit="c" * 40), self.time)
        self.assertEqual(third["version"], "v1.2")
        self.assertEqual(self.history(), [first, second_revision])
        self.assertEqual(self.current(), third)

    def test_failed_or_older_upload_cannot_overwrite_history(self):
        with self.assertRaises(ValueError):
            publish(self.target, dict(self.metadata, commit="b" * 40), self.time)
        self.assertFalse((self.target / HISTORY_FILE).exists())
        publish(self.target, self.metadata, self.time)
        first = self.history()[0]
        with self.assertRaises(ValueError):
            publish(self.target, dict(self.metadata, run=99), self.time)
        self.assertEqual(self.history(), [first])

    def test_corrupt_history_is_not_reinitialized(self):
        history = self.target / HISTORY_FILE
        history.write_text("{?", encoding="utf-8")
        with self.assertRaises(json.JSONDecodeError):
            publish(self.target, self.metadata, self.time)
        self.assertEqual(history.read_text(encoding="utf-8"), "{?")

    def test_prepare_check_and_publish_hooks_match_workflow(self):
        script = Path(__file__).with_name("site_release.py").resolve()
        workspace = self.target / "workspace"
        workspace.mkdir()
        (workspace / "releases").mkdir()
        (workspace / "dist").mkdir()
        (workspace / "releases" / "notes.json").write_text(
            json.dumps(self.metadata["notes"]), encoding="utf-8"
        )
        templates = stage_templates(workspace / "dist")
        output = workspace / "outputs"
        subprocess.run([sys.executable, str(script), "prepare"], cwd=workspace, check=True, env={
            **os.environ, "RELEASE_TARGET": str(self.target),
            "GITHUB_SHA": self.metadata["commit"], "GITHUB_RUN_NUMBER": str(self.metadata["run"]), "GITHUB_OUTPUT": str(output),
        })
        args = dict(line.split("=", 1) for line in output.read_text(encoding="utf-8").splitlines())
        program = base64.b64decode(args["publisher"])
        subprocess.run([sys.executable, "-", "check", args["metadata"]], input=program, check=True, capture_output=True)
        self.assertFalse((self.target / HISTORY_FILE).exists())
        (workspace / "dist" / MARKER_FILE).replace(self.target / MARKER_FILE)
        for source in templates.values():
            dest = self.target / source
            dest.parent.mkdir(exist_ok=True)
            (workspace / "dist" / source).replace(dest)
        subprocess.run([sys.executable, "-", "publish", args["metadata"]], input=program, check=True, capture_output=True)
        self.assertEqual(self.history()[0]["changes"], self.metadata["notes"][0]["changes"])
        self.assertIs(self.current()["documents"], True)

    def test_unified_version_uses_existing_published_history_in_both_formats(self):
        publish(self.target, self.metadata, self.time)
        legacy = self.history()[0]
        self.marker("b")
        templates = stage_templates(self.target)
        more = {"id": "new", "scope": "requirements", "changes": ["新增需求"]}
        metadata = dict(self.metadata, run=101, commit="b" * 40, templates=templates, notes=[more])
        new = publish(self.target, metadata, self.time)
        folder = self.target / "release-documents" / DOCUMENT_SCOPE / "v1.2"
        markdown = (folder / "requirements.md").read_text(encoding="utf-8")
        self.assertTrue(markdown.startswith("# 直播间重构需求文档 v1.2\n"))
        for version in ("v1.2", "v1.1", "v1.0"):
            self.assertEqual(markdown.count("| " + version + " |"), 1)
        with ZipFile(folder / "requirements.docx") as live, ZipFile(self.target / templates["docx"]) as draft:
            body = live.read("word/document.xml").decode("utf-8")
            self.assertIn("直播间重构需求文档 v1.2", body)
            self.assertIn("2026-12-12", body)
            for version in ("v1.2", "v1.1", "v1.0"):
                self.assertEqual(body.count(">" + version + "<"), 1)
            media = [name for name in draft.namelist() if name.startswith("word/media/")]
            self.assertGreater(len(media), 0)
            self.assertTrue(all(live.read(name) == draft.read(name) for name in media))
        self.assertEqual(self.history()[0], legacy)
        self.assertEqual(self.history()[-1]["version"], new["version"])
        self.assertEqual(publish(self.target, metadata, self.time), new)

    def test_missing_export_cannot_register_new_version(self):
        publish(self.target, self.metadata, self.time)
        first = self.history()[0]
        self.marker("b")
        templates = stage_templates(self.target)
        (self.target / templates["docx"]).unlink()
        with self.assertRaises(FileNotFoundError):
            publish(self.target, dict(self.metadata, run=101, commit="b" * 40, templates=templates), self.time)
        self.assertEqual(self.history(), [first])

    def test_full_site_update_preserves_document_history_and_legacy_downloads(self):
        releases = [
            {"version": v, "commit": sha, "noteIds": [key], "run": 25 + i,
             "changes": [key], "deployedOn": "2026-12-11" if i < 2 else "2026-12-16"}
            for i, (v, sha, key) in enumerate(LEGACY_RELEASES)
        ]
        encoded = json.dumps({"schema": 1, "baseline": "v1.0", "releases": releases}).encode()
        path = self.target / HISTORY_FILE
        path.write_bytes(encoded)
        previous = self.target / "release-documents" / "v1.2" / "requirements.md"
        previous.parent.mkdir(parents=True)
        previous.write_text("legacy", encoding="ascii")
        templates = stage_templates(self.target)
        notes = json.loads((Path(__file__).resolve().parents[1] / "releases/notes.json").read_text(encoding="utf-8"))
        known = [note for note in notes if note["id"] in {row[2] for row in LEGACY_RELEASES}]
        metadata = dict(self.metadata, templates=templates, notes=known)
        with self.assertRaises(ValueError):
            publish(self.target, dict(metadata, run=27), self.time)
        self.assertEqual(path.read_bytes(), encoded)
        self.assertEqual(publish(self.target, metadata, self.time)["version"], "v1.2")
        self.assertEqual(self.history(), releases[:2])
        root = self.target / "release-documents"
        self.assertEqual((root / LEGACY_ARCHIVE).read_bytes(), encoded)
        self.assertEqual(previous.read_text(encoding="ascii"), "legacy")
        folder = root / DOCUMENT_SCOPE / "v1.2"
        md = (folder / "requirements.md").read_text(encoding="utf-8")
        with ZipFile(folder / "requirements.docx") as word:
            body = word.read("word/document.xml").decode("utf-8")
        for text in (md, body):
            self.assertIn("直播间重构需求文档 v1.2", text)
            for row in releases[2:]:
                self.assertNotIn(row["noteIds"][0], text)
        self.marker("b")
        publish(self.target, dict(metadata, run=101, commit="b" * 40, notes=known + [
            {"id": "website", "scope": "website", "changes": ["首页改版"]}
        ]), self.time)
        self.assertEqual(self.history(), releases[:2])
        self.assertEqual(self.current()["commit"], "b" * 40)
        self.assertEqual((root / LEGACY_ARCHIVE).read_bytes(), encoded)

    def test_unknown_legacy_revision_blocks_migration(self):
        row = {"version": "v1.1", "run": 1, "commit": "b" * 40, "noteIds": ["other"]}
        path = self.target / HISTORY_FILE
        encoded = json.dumps({"schema": 1, "baseline": "v1.0", "releases": [row]}).encode()
        path.write_bytes(encoded)
        with self.assertRaises(ValueError):
            publish(self.target, self.metadata, self.time)
        self.assertEqual(path.read_bytes(), encoded)

    def test_website_only_initial_publish_keeps_original_version(self):
        templates = stage_templates(self.target)
        live = publish(self.target, dict(self.metadata, notes=[], templates=templates), self.time)
        self.assertEqual(live["version"], "v1.0")
        self.assertEqual(self.history(), [])
        export = self.target / "release-documents" / DOCUMENT_SCOPE / "v1.0" / "requirements.md"
        self.assertTrue(export.read_text(encoding="utf-8").startswith("# 直播间重构需求文档 v1.0\n"))


if __name__ == "__main__":
    unittest.main()
