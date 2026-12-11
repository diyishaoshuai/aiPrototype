import base64
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from site_release import HISTORY_FILE, MARKER_FILE, next_version, publish, release_history


class SiteReleaseTests(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        self.target = Path(root.name)
        self.metadata = {
            "run": 100, "commit": "a" * 40,
            "notes": [{"id": "first", "changes": ["燃 Live：双人再来一局"]}],
            "fallback": ["原型中心更新"],
        }
        self.marker("a")
        self.time = datetime(2026, 12, 11, 16, 1, tzinfo=timezone.utc)

    def marker(self, letter):
        (self.target / MARKER_FILE).write_text(letter * 40 + "\n", encoding="ascii")

    def history(self):
        return release_history(self.target / HISTORY_FILE)["releases"]

    def test_rollover_uses_integer_steps(self):
        self.assertEqual(next_version("v1.9"), "v2.0")
        with self.assertRaises(ValueError):
            next_version("v1.10")

    def test_publish_records_beijing_date_and_deduplicates_a_retry(self):
        first = publish(self.target, self.metadata, self.time)
        self.assertEqual((first["version"], first["deployedOn"]), ("v1.1", "2026-12-12"))
        another_date = datetime(2026, 12, 13, tzinfo=timezone.utc)
        self.assertEqual(publish(self.target, self.metadata, another_date), first)
        self.assertEqual(self.history(), [first])

    def test_next_deploy_keeps_history_and_only_uses_unpublished_notes(self):
        first = publish(self.target, self.metadata, self.time)
        self.marker("b")
        more = {"id": "second", "changes": ["文档更新"]}
        second = publish(self.target, dict(self.metadata, run=101, commit="b" * 40, notes=self.metadata["notes"] + [more]), self.time)
        self.assertEqual((second["version"], second["changes"]), ("v1.2", more["changes"]))
        self.marker("c")
        third = publish(self.target, dict(self.metadata, run=104, commit="c" * 40), self.time)
        self.assertEqual((third["version"], third["changes"]), ("v1.3", self.metadata["fallback"]))
        self.assertEqual(self.history(), [first, second, third])

    def test_failed_or_older_upload_cannot_overwrite_history(self):
        with self.assertRaises(ValueError):
            publish(self.target, dict(self.metadata, commit="b" * 40), self.time)
        self.assertFalse((self.target / HISTORY_FILE).exists())
        first = publish(self.target, self.metadata, self.time)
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
        output = workspace / "outputs"
        subprocess.run([sys.executable, str(script), "prepare"], cwd=workspace, check=True, env={
            **os.environ, "RELEASE_TARGET": str(self.target), "RELEASE_BEFORE": "",
            "GITHUB_SHA": self.metadata["commit"], "GITHUB_RUN_NUMBER": str(self.metadata["run"]), "GITHUB_OUTPUT": str(output),
        })
        args = dict(line.split("=", 1) for line in output.read_text(encoding="utf-8").splitlines())
        program = base64.b64decode(args["publisher"])
        subprocess.run([sys.executable, "-", "check", args["metadata"]], input=program, check=True, capture_output=True)
        self.assertFalse((self.target / HISTORY_FILE).exists())
        (workspace / "dist" / MARKER_FILE).replace(self.target / MARKER_FILE)
        subprocess.run([sys.executable, "-", "publish", args["metadata"]], input=program, check=True, capture_output=True)
        self.assertEqual(self.history()[0]["changes"], self.metadata["notes"][0]["changes"])


if __name__ == "__main__":
    unittest.main()
