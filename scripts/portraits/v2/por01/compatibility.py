"""Exact, archived native selections; no inference between separately proven inputs."""
KEYS = ("eyes", "eyebrows", "noses", "mouths", "hair", "pilosity", "scar",
        "tattoo", "hair_color", "brow_color", "beard_color")
MARKS = {"scar": "scars", "tattoo": "tattoos"}
COLORS = ("hair_color", "brow_color", "beard_color")


def native_ref(options, value):
    return next(o["nativeId"] for o in options
                if o["id"] == value["id"] and o["revision"] == value["revision"])


def selection_key(config, row):
    values = {}
    for key, slot in row["slots"].items():
        if key in MARKS:
            marks = config["markings"][MARKS[key]]
            if len(marks) > 1:
                raise ValueError("Multiple contextual markings not proven")
            value = marks[0] if marks else None
        else:
            value = config["components"][key]
        values[key] = native_ref(slot["options"], value) if value else ""
    for key in COLORS:
        values[key] = config["palettes"].get(key, {}).get("id", "")
    return tuple(values[k] for k in KEYS)


def entries(row):
    contract = row["compatibility"]
    if contract["schema"] != "exact-native-v1" or tuple(contract["keys"]) != KEYS:
        raise ValueError("Unknown compatibility contract")
    return contract["selections"]


def approved(config, row):
    try:
        key = selection_key(config, row)
        return any(tuple(e[0]) == key for e in entries(row))
    except (ValueError, KeyError, TypeError, StopIteration):
        return False


def config_parts(row, entry):
    values = dict(zip(KEYS, entry[0], strict=True))
    components, palettes, marks = {}, {}, {"scars": [], "tattoos": []}
    def ref(options, native):
        o = next(o for o in options if o["nativeId"] == native)
        return {k: o[k] for k in ("id", "revision")}
    for key, slot in row["slots"].items():
        value = values[key]
        selected = ref(slot["options"], value) if value else None
        if key in MARKS:
            if selected:
                marks[MARKS[key]].append(selected)
        else:
            components[key] = selected
    for role in COLORS:
        if values[role]:
            option = next(o for o in row["palettes"]["hair"] if o["id"] == values[role])
            palettes[role] = {k: option[k] for k in ("id", "revision")}
    return components, palettes, marks
