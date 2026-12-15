"""Read-only production configuration boundary for Data Studio."""
import json
import sys
from pathlib import Path
from .generator import Generator

def main():
    request = json.load(sys.stdin)
    g = Generator(Path.cwd())
    race, gender = request["race"], request["gender"]
    row = next((r for r in g.catalogue["species"] if (r["speciesId"], r["gender"]) == (race, gender)), None)
    if request["action"] == "catalogue":
        if row is None:
            row = {"speciesId": race, "gender": gender, "status": "unavailable"}
        print(json.dumps({"ok": True, "catalogue": row, "provenance": g.provenance, "generationAllowed": row["status"] == "homologated"}))
        return
    if request["action"] != "generate":
        raise ValueError("INVALID_ACTION")
    result = g.generate(race, gender, mode="production")
    if result["ok"]:
        print(json.dumps({"ok": True, "config": result["config"]}))
    else:
        print(json.dumps({"ok": False, "code": result["diagnostics"][0]["code"]}))

if __name__ == "__main__":
    main()
