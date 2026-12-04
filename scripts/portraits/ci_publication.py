"""Orchestration: publish evidence and resume state in one remote ref update."""
import json
import subprocess
from pathlib import Path


def git(root, *args):
    return subprocess.check_output(["git", "-C", str(root), *args], text=True).strip()


def publish_atomic(root, state_path, verify_state, write_state):
    root = Path(root)
    state = json.loads(Path(state_path).read_text(encoding="utf-8"))
    dest = state["evidencePath"]
    # Evidence commit must precede resume commit to avoid a self-referential SHA.
    git(root, "add", "-f", "--", dest)
    git(root, "commit", "-m", "docs: archive V2 candidate evidence")
    state["evidenceCommit"] = git(root, "rev-parse", "HEAD")
    verify_state(root, state, "HEAD")
    state["publication"] = "VERIFIED"
    state["artistic"] = "PENDING_HUMAN"
    write_state(state, root / dest / "resume.json")
    git(root, "add", "-f", "--", dest + "/resume.json")
    git(root, "commit", "-m", "docs: record verified V2 resume state")
    verify_state(root, state, "HEAD")
    # Never push the evidence commit alone. A rejected non-fast-forward push
    # leaves the remote branch unchanged; both commits are reachable or neither.
    git(root, "push", "--atomic", "origin", "HEAD:refs/heads/main")
    git(root, "fetch", "origin", "refs/heads/main:refs/remotes/origin/main")
    git(root, "merge-base", "--is-ancestor", "HEAD", "origin/main")
    verify_state(root, state, "origin/main")
    git(root, "diff", "--exit-code", "HEAD", "origin/main", "--", dest)
    return dest
