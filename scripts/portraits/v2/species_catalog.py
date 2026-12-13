"""Common read-only discovery facade; native catalogue formats remain authoritative."""
import json
from importlib import import_module
from pathlib import Path
from .registry import load_registry
from .lab_catalog import discover, approvals, preferred
from .lab_context import inventory, scar_options, approved_context
from .lab_cache import session_cached
from . import lab_equipment

INDEX = "scripts/portraits/v2/catalogues/species-index.json"
RACES = "data/references/races.json"

def validate_species_races(index, races):
    if races.get("schemaVersion") != 1:
        raise ValueError("Version du référentiel des races inconnue")
    ids = [row["id"] for row in races["races"]]
    if len(ids) != len(set(ids)):
        raise ValueError("Identifiant de race dupliqué")
    unknown = {row["speciesId"] for row in index["species"]} - set(ids)
    if unknown:
        raise ValueError("Races graphiques inconnues : " + ", ".join(sorted(unknown)))

def _human(root):
    from .portrait_lab import SLOTS
    entries = discover(root / "assets/portraits/species/human/male")
    approved = approvals(root, entries)
    defaults = preferred(entries, approved)
    slots = [{"key":g,"label":SLOTS[g],"options":list(values),
              "preferred":list(defaults[g]),
              "validated":[v for v in values if (g,v) in approved]}
             for g,values in entries.items()]
    context = approved_context(root)
    slots.extend([
        {"key":"pilosity","label":"Pilosité","options":["",*inventory(root)["pilosity"]],
         "validated":context["pilosity"]},
        {"key":"scar","label":"Cicatrices","options":["",*scar_options(root)],
         "validated":context["scars"]}
    ])
    palettes = json.loads((root / "assets/portraits/palettes/hair.json").read_text(encoding="utf-8"))
    return {"slots":slots,"hair":[{"id":p["id"],"label":p["labelFr"]} for p in palettes["hairPalettes"]],
            "status":"exploratory",
            "equipment":lab_equipment.options(root) if (root / lab_equipment.CATALOGUE).is_file() else None}

@session_cached
def catalog(root, species=None):
    root = Path(root)
    index = json.loads((root / INDEX).read_text(encoding="utf-8"))
    validate_species_races(index, json.loads((root / RACES).read_text(encoding="utf-8")))
    registry = load_registry(root / index["categoryRegistry"])
    if species is not None and species not in {s["speciesId"] for s in index["species"]}:
        raise ValueError("Espèce inconnue")
    result = []
    for spec in index["species"]:
        if species is not None and spec["speciesId"] != species:
            continue
        if spec["catalogueType"] == "discovered":
            native = _human(root)
        else:
            native = import_module("."+spec["adapter"], __package__).catalog(root)
        slots = []
        for slot in native["slots"]:
            key = slot["key"]
            categories = index["slotCategories"][key]
            for category in categories:
                registry.get(category)
            options = []
            for value in slot["options"]:
                absent = value in ("", "NONE")
                options.append({"id":"NONE" if absent else value,
                                "nativeId":value,
                                "preferred":value in slot.get("preferred",[]),
                                "ref":None if absent else f'{spec["speciesId"]}/{spec["gender"]}/{key}/{value}',
                                "artisticStatus":("not-applicable" if absent else
                                    "validated" if value in slot.get("validated",[]) else
                                    "not-reported")})
            slots.append({"key":key,"label":slot["label"],"categoryIds":categories,
                          "options":options,"optional":any(o["ref"] is None for o in options)})
        result.append({**spec,"status":native["status"],"slots":slots,
                       "palettes":{k:native.get(k,[]) for k in ("skins","hair","iris")},
                       "capabilities":{"manual":True,"random":True,"png":True},
                       **({"equipment":native["equipment"]} if native.get("equipment") else {}),
                       "controls":{"validatedFilter":spec["speciesId"]=="human",
                                   "contextRandom":spec["speciesId"]=="human",
                                   "skin":bool(native.get("skins")),
                                   "iris":bool(native.get("iris")),
                                   "hair":bool(native.get("hair")),
                                   "beard":bool(native.get("hair")) and any(s["key"] in ("facial-hair","pilosity") for s in slots)}})
    return {"schemaVersion":2,"indexVersion":index["indexVersion"],"species":result}
