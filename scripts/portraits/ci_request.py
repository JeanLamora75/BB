"""CI orchestration only; no graphical engine dependency."""
import json
import re
import subprocess
from pathlib import Path

REQUEST = "scripts/portraits/v2/certification/bb8-clean-request.json"
RUNS = "_bmad-output/test-artifacts/portraits/v2/production/runs"

def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("Duplicate JSON key")
        result[key] = value
    return result

def parse_request(raw):
    if len(raw.encode("utf-8")) > 4096:
        raise ValueError("Request too large")
    obj = json.loads(raw, object_pairs_hook=unique_object)
    if not isinstance(obj, dict) or set(obj) != {"manifest", "catalogue"}:
        raise ValueError("Expected exactly manifest and catalogue")
    return validate_paths(obj["manifest"], obj["catalogue"])

def validate_paths(manifest, catalogue):
    for value, folder in ((manifest, "manifests"), (catalogue, "catalogues")):
        if not isinstance(value, str) or not re.fullmatch(
            rf"scripts/portraits/v2/{folder}/[a-z0-9-]+\.json", value
        ):
            raise ValueError("Invalid V2 " + folder + " path")
    return manifest, catalogue

def validate_sha(value):
    if not re.fullmatch(r"[0-9a-f]{40}", value or "") or value == "0" * 40:
        raise ValueError("Invalid commit SHA")
    return value

def select(event, head, before, source, manifest, catalogue, changed, raw):
    validate_sha(head)
    if event == "workflow_dispatch":
        manifest, catalogue = validate_paths(manifest, catalogue)
        return validate_sha(source), manifest, catalogue
    if event != "push":
        raise ValueError("Unsupported event")
    validate_sha(before)
    if REQUEST not in changed or raw is None:
        return None
    manifest, catalogue = parse_request(raw)
    return head, manifest, catalogue

def production_id(raw):
    obj = json.loads(raw, object_pairs_hook=unique_object)
    if not isinstance(obj, dict):
        raise ValueError("Invalid production manifest")
    value = obj.get("productionId")
    if obj.get("schemaVersion") != 2 or not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]*", value):
        raise ValueError("Invalid V2 production identity")
    return value

def ensure_new(root, identity, ref=None):
    if not isinstance(identity, str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]*", identity):
        raise ValueError("Invalid production identity")
    # Check committed paths, including partial historical publications, at the fresh ref.
    if ref is None:
        duplicate = any(p.exists() or p.is_symlink() for p in (Path(root) / RUNS).glob("*/" + identity))
    else:
        entries = subprocess.check_output(
            ["git", "-C", str(root), "ls-tree", "-r", "--name-only", "-z", ref, "--", RUNS]
        ).decode("utf-8").split("\0")
        prefix = RUNS + "/"
        duplicate = any(
            path.startswith(prefix) and len(path[len(prefix):].split("/")) >= 2
            and path[len(prefix):].split("/")[1] == identity
            for path in entries
        )
    if duplicate:
        raise ValueError("Production identity already published; inspect evidence, do not overwrite")

def main():
    import os
    env = os.environ
    event, head, before = env["EVENT"], env["HEAD_SHA"], env.get("BEFORE", "")
    changed, raw = [], None
    if event == "push":
        validate_sha(before)
        validate_sha(head)
        changed = subprocess.check_output(["git", "diff", "--name-only", before, head], text=True).splitlines()
        if REQUEST in changed and Path(REQUEST).is_file():
            raw = Path(REQUEST).read_text(encoding="utf-8")
    result = select(event, head, before, env.get("SOURCE"), env.get("MANIFEST"), env.get("CATALOGUE"), changed, raw)
    with open(env["GITHUB_OUTPUT"], "a", encoding="utf-8") as out:
        if result is None:
            out.write("enabled=false\n")
            return
        source, manifest, catalogue = result
        subprocess.run(["git", "merge-base", "--is-ancestor", source, head], check=True)
        data = subprocess.check_output(["git", "show", source + ":" + manifest], text=True)
        subprocess.run(["git", "cat-file", "-e", source + ":" + catalogue], check=True)
        identity = production_id(data)
        subprocess.run(["git", "fetch", "origin", "refs/heads/main:refs/remotes/origin/main"], check=True)
        subprocess.run(["git", "merge-base", "--is-ancestor", source, "origin/main"], check=True)
        ensure_new(".", identity, "origin/main")
        out.write(f"enabled=true\nsource={source}\nmanifest={manifest}\ncatalogue={catalogue}\n")

if __name__ == "__main__":
    main()
