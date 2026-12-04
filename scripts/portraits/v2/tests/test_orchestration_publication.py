import hashlib
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from scripts.portraits.ci_publication import git, publish_atomic
from scripts.portraits.ci_request import RUNS, ensure_new


class AtomicPublicationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        base = Path(self.temp.name)
        self.remote, self.root = base / "remote.git", base / "work"
        self.root.mkdir()
        git(base, "init", "--bare", str(self.remote))
        git(self.root, "init", "-b", "main")
        git(self.root, "config", "user.name", "Test")
        git(self.root, "config", "user.email", "test@example.invalid")
        (self.root / "seed").write_text("seed")
        git(self.root, "add", "seed")
        git(self.root, "commit", "-m", "seed")
        git(self.root, "remote", "add", "origin", str(self.remote))
        git(self.root, "push", "-u", "origin", "main")
        self.source = git(self.root, "rev-parse", "HEAD")
        self.dest = RUNS + "/" + self.source + "/ORCH-test"
        (self.root / self.dest).mkdir(parents=True)
        (self.root / self.dest / "proof.txt").write_bytes(b"proof")
        self.state = base / "state.json"
        self.state.write_text(json.dumps(dict(productionId="ORCH-test", sourceCommit=self.source,
            evidencePath=self.dest, hashes={"proof.txt": hashlib.sha256(b"proof").hexdigest()},
            publication="PENDING", artistic="PENDING")))

    def verify(self, root, state, ref):
        git(root, "merge-base", "--is-ancestor", state["sourceCommit"], state["evidenceCommit"])
        git(root, "merge-base", "--is-ancestor", state["evidenceCommit"], ref)
        for rev in (state["evidenceCommit"], ref):
            raw = subprocess.check_output(["git", "-C", str(root), "show", rev + ":" + self.dest + "/proof.txt"])
            self.assertEqual(hashlib.sha256(raw).hexdigest(), state["hashes"]["proof.txt"])

    def write(self, state, path):
        with path.open("x", encoding="utf-8") as f:
            json.dump(state, f)

    def remote_head(self):
        return git(self.remote, "rev-parse", "refs/heads/main")

    def test_both_commits_reachable_after_single_push(self):
        self.assertEqual(publish_atomic(self.root, self.state, self.verify, self.write), self.dest)
        self.assertEqual(self.remote_head(), git(self.root, "rev-parse", "HEAD"))
        state = json.loads(git(self.remote, "show", "main:" + self.dest + "/resume.json"))
        self.assertEqual(state["publication"], "VERIFIED")
        self.assertEqual(state["artistic"], "PENDING_HUMAN")
        self.verify(self.root, state, "origin/main")
        with self.assertRaises(ValueError):
            ensure_new(self.root, "ORCH-test", "origin/main")

    def test_failure_before_resume_leaves_remote_unchanged(self):
        def fail(state, path):
            raise OSError("simulated write failure")
        with self.assertRaises(OSError):
            publish_atomic(self.root, self.state, self.verify, fail)
        self.assertEqual(self.remote_head(), self.source)

    def test_concurrent_remote_commit_rejects_whole_publication(self):
        other = self.root.parent / "other"
        git(self.root.parent, "clone", "-b", "main", str(self.remote), str(other))
        git(other, "config", "user.name", "Test")
        git(other, "config", "user.email", "test@example.invalid")
        (other / "concurrent").write_text("change")
        git(other, "add", "concurrent")
        git(other, "commit", "-m", "concurrent")
        git(other, "push", "origin", "main")
        concurrent = self.remote_head()
        with self.assertRaises(subprocess.CalledProcessError):
            publish_atomic(self.root, self.state, self.verify, self.write)
        self.assertEqual(self.remote_head(), concurrent)
        self.assertNotIn(self.dest, git(self.remote, "ls-tree", "-r", "--name-only", "main"))

    def test_stale_checkout_detects_duplicate_at_remote_ref(self):
        publish_atomic(self.root, self.state, self.verify, self.write)
        git(self.root, "checkout", "--detach", self.source)
        ensure_new(self.root, "ORCH-test")
        with self.assertRaises(ValueError):
            ensure_new(self.root, "ORCH-test", "origin/main")
