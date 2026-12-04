"""Pinned, read-only qualification of the 19 male orc assets and 432 real Pillow faces.

Exploratory evidence only. Never promote artistic or compatibility statuses.
Run from the repo root, on an exact commit, in isolated CI.
"""
import argparse
import hashlib
import itertools
import json
from pathlib import Path
from PIL import Image, ImageChops
from .contracts import validate
from .cli import produce
from .resolver import _blob

CATALOGUE = "scripts/portraits/v2/catalogues/orc-male-face-v1.json"
MANIFEST_DIR = "scripts/portraits/v2/manifests"
INVENTORY = "_bmad-output/test-artifacts/portraits/v2/orc-male-face-v1/SHA256SUMS.txt"
PROTOCOL = "_bmad-output/planning-artifacts/architecture/spike-portraits/GRAPHICS-PRODUCTION-PROTOCOL.md"
ORIGINAL = "assets/portraits/species/orc/male/base/orc-male-base-original.png"
ORIGINAL_SHA = "4f94b586ed1b4aeb47b08f46625adf50b676188b98d80b83cf3953ccb1751f7a"
CATEGORIES = {"eyes": "E", "nose": "N", "mouth": "B", "tusk": "T"}

def digest(data):
    return hashlib.sha256(data).hexdigest()

def from_commit(root, commit, path):
    raw = _blob(root, commit, path)
    if (root / path).read_bytes() != raw:
        raise ValueError("Working file differs from source commit: " + path)
    return raw

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default=".")
    parser.add_argument("--commit", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    root = Path(args.root).resolve()
    out = Path(args.output).resolve()
    if out.exists():
        raise FileExistsError(out)
    out.mkdir(parents=True)
    (out / "official-v2").mkdir()
    (out / "sheets").mkdir()
    (out / "samples").mkdir()

    import subprocess
    head = subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip()
    if len(args.commit) != 40 or args.commit != head:
        raise ValueError("Must qualify the exact checked-out HEAD")

    inventory = from_commit(root, args.commit, INVENTORY).decode().splitlines()
    recorded = {}
    for entry in inventory:
        if not entry.strip():
            continue
        sha, path = entry.split("  ", 1)
        if path in recorded:
            raise ValueError("Duplicate SHA inventory path: " + path)
        recorded[path] = sha
        if digest(from_commit(root, args.commit, path)) != sha:
            raise ValueError("SHA-256 inventory failure: " + path)
    if digest(from_commit(root, args.commit, ORIGINAL)) != ORIGINAL_SHA:
        raise ValueError("Validated native orc template changed")

    catalogue = json.loads(from_commit(root, args.commit, CATALOGUE))
    if len(catalogue["templates"]) != 1 or len(catalogue["components"]) != 19:
        raise ValueError("Unexpected orc catalogue coverage")
    for section, expected in (("compatibility", 18), ("scenario", 18), ("anchor", 1), ("mask", 1), ("palette", 1)):
        if len(catalogue[section]) != expected:
            raise ValueError("Unexpected " + section + " profile count")
    template = validate("template", catalogue["templates"][0])
    if (template["speciesId"], template["gender"], template["status"]) != ("orc", "male", "candidate"):
        raise ValueError("Unexpected template identity or status")
    source = template["source"]
    if digest(from_commit(root, args.commit, source["path"])) != source["sha256"]:
        raise ValueError("Normalized source SHA changed")
    with Image.open(root / source["path"]) as native:
        if native.format != "PNG" or native.mode != "RGBA" or native.size != (1254, 1254):
            raise ValueError("Nonconforming RGBA template")
        base = native.resize((512, 512), Image.Resampling.LANCZOS)
    anchor = catalogue["anchor"][0]
    points = anchor["points"]
    if anchor["sourceSha256"] != source["sha256"] or anchor["coordinateSpace"] != "png-512" or len(points) != 18:
        raise ValueError("Unpinned or incomplete anchor profile")

    layers = {}
    anchor_check = {}
    mask_ids = {}
    for component in catalogue["components"]:
        validate("component", component)
        key = component["componentId"].removeprefix("ORC-")
        category = component["categoryId"]
        if not key.startswith(CATEGORIES[category]) or len(component["layers"]) != 1:
            raise ValueError("Unexpected component layout " + key)
        if component["status"] != "candidate" or key in layers:
            raise ValueError("Incorrect candidate status or duplicate: " + key)
        ref = component["layers"][0]
        maskrefs = component["masks"]
        mask_ids[key] = [r["maskId"] for r in maskrefs]
        supports = [r for r in maskrefs if r["maskId"] == "support"]
        if len(supports) != 1:
            raise ValueError("Missing or repeated support mask: " + key)
        for link, mode in ((ref, "RGBA"), (supports[0], "L")):
            if digest(from_commit(root, args.commit, link["path"])) != link["sha256"]:
                raise ValueError("Published SHA-256 mismatch: " + link["path"])
        with Image.open(root / ref["path"]) as image, Image.open(root / supports[0]["path"]) as mask:
            if image.format != "PNG" or image.mode != "RGBA" or image.size != (512, 512):
                raise ValueError("Invalid RGBA asset " + key)
            if mask.mode != "L" or mask.size != (512, 512):
                raise ValueError("Invalid support mask " + key)
            copy = image.copy()
            if copy.getchannel("A").tobytes() != mask.tobytes():
                raise ValueError("Layer alpha differs from support: " + key)
        layers[key] = copy
        anchor_check[key] = {n:copy.getchannel("A").getpixel(tuple(points[n])) for n in component["anchors"]}
    if set(layers) != {f"{prefix}{i:02}" for prefix in CATEGORIES.values() for i in range(1, 7 if prefix != "T" else 2)}:
        # The exact expected set is six E, six N, six B and only T01.
        expected = {f"{p}{i:02}" for p in "ENB" for i in range(1, 7)} | {"T01"}
        if set(layers) != expected:
            raise ValueError("Unexpected 19 IDs")
    bad_anchors = {k:a for k,a in anchor_check.items() if any(value == 0 for value in a.values())}
    if set(bad_anchors) != {"T01"}:
        raise ValueError("Unexpected missing alpha at semantic anchors: " + str(bad_anchors))
    missing_mouth = {f"B{i:02}": sorted({"essential", "opening"} - set(mask_ids[f"B{i:02}"])) for i in range(1,7)}
    if any(len(v) != 2 for v in missing_mouth.values()):
        raise ValueError("Mouth-masks state differs from documented candidate")

    manifests = sorted((root / MANIFEST_DIR).glob("orc-*-face-v1.json"))
    if len(manifests) != 18:
        raise ValueError("Exactly 18 production manifests required")
    official = {}
    for path in manifests:
        relative = path.relative_to(root).as_posix()
        manifest = validate("production-manifest", json.loads(from_commit(root, args.commit, relative)))
        if manifest["mode"] != "exploratory" or manifest["publicationPolicy"] != "candidate-evidence":
            raise ValueError("Manifest attempted implicit homologation: " + relative)
        target = out / "official-v2" / path.stem
        try:
            produce(root, args.commit, manifest, CATALOGUE, target)
            composition = json.loads((target / "composition-evidence.json").read_text())
            official[manifest["componentId"]] = {
                "status": "PASS", "scenarioCount": composition["scenarioCount"],
                "sourceCommit": composition["sourceCommit"],
                "outsideSupport": composition["outsideSupport"],
                "compatibilityStatus": composition["matrix"].get("compatibilityStatus")
            }
        except Exception as exc:
            official[manifest["componentId"]] = {"status": "FAIL", "reason": repr(exc)}
    if len(official) != 18:
        raise ValueError("Official manifest ID coverage failure")

    fingerprints = set()
    rows = []
    order_counts = {"standard":0,"N03-B01":0,"E05":0}
    overlaps = 0
    overlap_cases = 0
    outside_failures = 0
    for tusks in (False, True):
        for eye in range(1, 7):
            e = f"E{eye:02}"
            sheet = Image.new("RGB", (6*256, 6*256))
            for ni,bi in itertools.product(range(1,7),repeat=2):
                n,b = f"N{ni:02}", f"B{bi:02}"
                order = [e,n,b]
                policy = "standard"
                if n == "N03" and b == "B01":
                    order = [e,b,n]
                    policy = "N03-B01"
                if e == "E05":
                    order = [n,e,b]
                    policy = "E05"
                order_counts[policy] += 1
                if tusks:
                    order.append("T01")
                union = Image.new("L", (512,512))
                current = base.copy()
                case_has_overlap = False
                for identifier in order:
                    alpha = layers[identifier].getchannel("A")
                    if ImageChops.multiply(union.point(lambda v: 255 if v else 0), alpha).getbbox():
                        overlaps += 1
                        case_has_overlap = True
                    union = ImageChops.lighter(union, alpha)
                    current = Image.alpha_composite(current, layers[identifier])
                if case_has_overlap:
                    overlap_cases += 1
                forbidden = union.point(lambda x: 0 if x else 255)
                if any(ImageChops.multiply(ch, forbidden).getbbox() for ch in ImageChops.difference(current, base).split()):
                    outside_failures += 1
                sha = digest(current.tobytes())
                if sha in fingerprints:
                    raise ValueError("Duplicate RGBA assembly " + sha)
                fingerprints.add(sha)
                case = f"{e}-{n}-{b}" + ("-T01" if tusks else "-NO-TUSK")
                rows.append(dict(case=case, order=order, rgbaSha256=sha, outsideUnion="PASS"))
                sheet.paste(current.convert("RGB").resize((256,256), Image.Resampling.LANCZOS),
                            ((bi-1)*256, (ni-1)*256))
                if ni == 1 and bi == 1:
                    current.save(out / "samples" / (case + ".png"))
            sheet.save(out / "sheets" / (f"{e}-" + ("WITH-T01" if tusks else "NO-TUSK") + ".png"))
    if len(rows) != 432 or len(fingerprints) != 432 or outside_failures:
        raise ValueError("432 matrix completeness or RGBA locality failure")

    normative = from_commit(root,args.commit,PROTOCOL).decode()
    for i in range(1,47):
        if f"| BB-GFX-{i:02} |" not in normative:
            raise ValueError("Missing normative BB-GFX rule")
    pass_rules = {1,7,9,10,13,16,17,27,34,35,41,45}
    human_rules = {4,5,6,8,11,12,15,19,20,21,23,24,36,39}
    blocked_rules = {3,18,22,25,28,29,30,31,33,42,43,44,46}
    # PASS means only the evidence's strictly delimited scope; not global homologation.
    rules = {}
    for i in range(1,47):
        key = f"BB-GFX-{i:02}"
        status = "PASS" if i in pass_rules else "PENDING_HUMAN" if i in human_rules else "BLOCKED" if i in blocked_rules else "NOT_RUN"
        rules[key] = dict(status=status, scope="orc-male exploratory only",
                          reason="Scoped evidence, not comprehensive certification" if status == "PASS"
                          else "Human review required" if status == "PENDING_HUMAN"
                          else "Missing approved resources, explicit anatomical masks, orders or verified backup" if status == "BLOCKED"
                          else "No complete orc-specific proof")
    report = {
        "sourceCommit":args.commit, "branchQualification":True,
        "catalogue":CATALOGUE, "importSha256Count":len(recorded),
        "sourceOriginalSha256":ORIGINAL_SHA, "sourceRgbaSha256":source["sha256"],
        "components":len(layers), "supportMasks":len(layers),
        "manifests":len(manifests), "officialV2":official,
        "officialV2Pass":sum(v["status"]=="PASS" for v in official.values()),
        "anchorAlphaAtRoots":anchor_check, "blockedAnchorComponents":bad_anchors,
        "mouthMissingMasks":missing_mouth,
        "layerOrderPolicy":"Exploratory, not an approved global occlusion policy",
        "orderCases":order_counts, "casesWithLayerOverlaps":overlap_cases,
        "layerOverlapEvents":overlaps,
        "matrix": {"facesWithoutT01":216,"facesWithT01":216,"total":len(rows),
                   "distinctRGBA":len(fingerprints),"outsideUnionFailures":outside_failures,
                   "fullResolutionSampleCount":len(list((out/"samples").glob("*.png"))),
                   "sheetCount":len(list((out/"sheets").glob("*.png")))},
        "ruleEvidence":rules,
        "artistic":"APPROVED_IN_CHAT_FOR_ASSETS_ONLY",
        "compatibility":"BLOCKED_PENDING_432_HUMAN_REVIEWS",
        "technical":"INCOMPLETE_NORMATIVE_BLOCKERS",
        "publication":"CANDIDATE_EVIDENCE_BRANCH_ONLY",
        "blockers":[
            "T01 contains one paired layer but two required semantic roots at alpha 0; anchored V2 contract requires one root per candidate layer",
            "The six mouth components lack independently approved essential and opening masks (BB-GFX-28)",
            "Support masks equal source alpha and do not authorize independent anatomical editing (BB-GFX-18)",
            "The 432 cases use exploratory N03/B01 and E05 ordering exceptions rather than a certified complete occlusion graph",
            "N01 lower border may contain ivory fragments, requiring human review",
            "Approved-resource compatibility and human review of all 432 combinations are incomplete",
            "Source-provenance exceptions BB-GFX-03/15/22 and archival/delivery gate BB-GFX-42-46 remain open"
        ]
    }
    (out/"matrix-432.json").write_text(json.dumps(rows,indent=2)+"\n")
    (out/"qualification.json").write_text(json.dumps(report,indent=2,sort_keys=True)+"\n")
    hashes = {p.relative_to(out).as_posix():digest(p.read_bytes()) for p in sorted(out.rglob("*")) if p.is_file()}
    (out/"EVIDENCE-SHA256.json").write_text(json.dumps(hashes,indent=2,sort_keys=True)+"\n")
    print(json.dumps({k:report[k] for k in ("sourceCommit","importSha256Count","components","supportMasks","manifests","officialV2Pass","matrix","technical")},indent=2))
    if report["officialV2Pass"]!=18:
        raise SystemExit("One or more official V2 candidate productions failed")

if __name__ == "__main__":
    main()
