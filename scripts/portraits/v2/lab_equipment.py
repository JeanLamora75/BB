"""Local equipment adapter for the V2 human, elf, orc and dwarf portrait Lab (candidate catalogue)."""
import re
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageOps
from .lab_cache import session_cached, file_bytes, sha256, open_image
from .compositor import compose

CATALOGUE = "scripts/portraits/v2/catalogues/human-male-equipment-staging.json"
PREFIX = "assets/portraits/species/human/male/"
# Native catalogue keys are historical graphical identifiers, not business positions.
LEGACY_TO_POSITION = {"trois-quarts": "lineman", "bloqueur": "blocker",
                      "lanceur": "thrower", "receveur": "catcher"}
POSITIONS = "data/references/positions.json"
KEYS = ("position", "helmet_visible", "team_primary", "team_secondary")
ROLES = ("team-primary", "team-secondary")
SIZE = (512, 512)


@session_cached
def shared_positions(root):
    root = Path(root)
    data = json.loads(file_bytes(root / POSITIONS))
    if data.get("schemaVersion") != 1 or not isinstance(data.get("positions"), list):
        raise ValueError("Référentiel des postes incompatible")
    ids = [row["id"] for row in data["positions"]]
    keys = [key.lower().replace("-", "_") for key in ids]
    if len(set(ids)) != len(ids) or len(set(keys)) != len(keys):
        raise ValueError("Identifiants de poste dupliqués")
    translations = {lang: json.loads(file_bytes(root / "locales" / lang / "positions.json"))
                    for lang in ("fr", "en")}
    result = {}
    for key, normalized in zip(ids, keys):
        labels = {lang: dictionary.get(normalized, {}).get("name")
                  for lang, dictionary in translations.items()}
        if not isinstance(labels["en"], str) or not labels["en"].strip():
            raise ValueError("Traduction anglaise de poste manquante : " + key)
        result[key] = {"fr": labels["fr"] or labels["en"], "en": labels["en"]}
    return result


def native_positions(data, references):
    mapping = {}
    for native in data["positions"]:
        position = LEGACY_TO_POSITION.get(native, native)
        if position not in references or position in mapping:
            raise ValueError("Mapping de poste graphique inconnu ou dupliqué : " + native)
        mapping[position] = native
    return mapping


@session_cached
def equipment_catalogue(root, species='human'):
    root = Path(root)
    if species not in ('human', 'elf', 'orc', 'dwarf'):
        raise ValueError('Espèce équipement inconnue')
    data = json.loads(file_bytes(root / CATALOGUE.replace('human-male', species + '-male')))
    if (data["schema"] != "bb-equipment-spike-staging-v1"
            or data["speciesId"] != species or data["gender"] != "male"
            or data["templateId"] != species + "-male-png-v1"
            or data["templateRevision"] != 1 or data["canvas"] != [512, 512]):
        raise ValueError("Catalogue équipement incompatible")
    components = {item["id"]: item for item in data["components"]}
    if len(components) != len(data["components"]):
        raise ValueError("Identifiants équipement dupliqués")
    native_positions(data, shared_positions(root))
    used = []
    for pos, entry in data["positions"].items():
        for slot in ("armor", "helmet"):
            component = components[entry[slot]]
            if component["slot"] != slot or set(component["colorRoles"]) != set(ROLES):
                raise ValueError("Composant équipement incompatible")
            used.append(component["id"])
    if len(used) != len(set(used)) or set(used) != set(components):
        raise ValueError("Mapping des équipements incohérent")
    return data, components


def options(root, species='human'):
    data, components = equipment_catalogue(Path(root), species)
    references = shared_positions(Path(root))
    mapping = native_positions(data, references)
    return {"status": data["status"], "positions": [
        {"id": key, "label": labels["fr"], "labelEn": labels["en"],
         "armor": species + "/male/armor/" + data["positions"][mapping[key]]["armor"],
         "helmet": species + "/male/helmet/" + data["positions"][mapping[key]]["helmet"]}
        for key, labels in references.items() if key in mapping],
        "unavailablePositions": [{"id": key, "label": labels["fr"], "labelEn": labels["en"]}
                                 for key, labels in references.items() if key not in mapping]}


def selection(root, params, species='human'):
    position = params.get("position", "")
    helmet = params.get("helmet_visible", "1")
    if position:
        data, _ = equipment_catalogue(Path(root), species)
        mapping = native_positions(data, shared_positions(Path(root)))
        if LEGACY_TO_POSITION.get(position, position) not in mapping:
            raise ValueError("Poste équipement inconnu ou non disponible : " + position)
    if helmet not in ("0", "1"):
        raise ValueError("Visibilité casque invalide")
    colors = [params.get(k, "") for k in KEYS[2:]]
    if any(c and not re.fullmatch(r"#[0-9a-fA-F]{6}", c) for c in colors):
        raise ValueError("Couleur équipe invalide : format #RRGGBB attendu")
    return dict(zip(KEYS, (position, helmet, *colors)))


@session_cached
def checked_path(root, relative, digest, species='human'):
    root = Path(root).resolve()
    prefix = PREFIX.replace('/human/', '/' + species + '/')
    target = (root / relative).resolve()
    if not relative.startswith(prefix) or not target.is_relative_to(root / prefix):
        raise ValueError("Chemin équipement invalide")
    if sha256(file_bytes(target)) != digest:
        raise ValueError("Empreinte équipement invalide : " + relative)
    return target


def read_resource(root, entry, mode, species='human'):
    path = checked_path(root, entry["path"], entry["sha256"], species)
    with open_image(path) as image:
        if image.format != "PNG" or image.mode != mode or image.size != SIZE:
            raise ValueError("PNG équipement incompatible : " + path.name)
        return image.copy()


def recolor(layer, mask, color):
    if not color:
        return layer
    rgb = layer.convert("RGB")
    # Multiply luminance into the selected hue; white highlights retain detail.
    target = tuple(bytes.fromhex(color[1:]))
    tint = ImageOps.colorize(ImageOps.grayscale(rgb), black=(0, 0, 0),
                             mid=target, white=(255, 255, 255), midpoint=128)
    result = Image.composite(tint, rgb, mask).convert("RGBA")
    result.putalpha(layer.getchannel("A"))
    return result


def component_layer(root, item, colors, species='human'):
    layer = read_resource(root, item, "RGBA", species)
    alpha = layer.getchannel("A")
    support = alpha.point(lambda a: 255 if a else 0)
    if not support.getbbox():
        raise ValueError("Calque équipement vide")
    masks = [read_resource(root, item["colorRoles"][role], "L", species) for role in ROLES]
    binary = [mask.point(lambda a: 255 if a else 0) for mask in masks]
    if (any(not m.getbbox() or ImageChops.multiply(m, ImageChops.invert(support)).getbbox()
            for m in binary) or ImageChops.multiply(*binary).getbbox()):
        raise ValueError("Masques équipement invalides : " + item["id"])
    for mask, color in zip(masks, colors):
        layer = recolor(layer, mask, color)
    return layer


def apply_equipment(root, base, base_path, params, species='human'):
    root = Path(root)
    selected = selection(root, params, species)
    position = selected["position"]
    if not position:
        return base
    data, components = equipment_catalogue(root, species)
    native = native_positions(data, shared_positions(root))[LEGACY_TO_POSITION.get(position, position)]
    if sha256(file_bytes(Path(base_path))) != data["templateSha256"]:
        raise ValueError("Gabarit incompatible avec les équipements")
    colors = (selected["team_primary"], selected["team_secondary"])
    slots = ["armor"] + (["helmet"] if selected["helmet_visible"] == "1" else [])
    result = base
    for slot in slots:
        layer = component_layer(root, components[data["positions"][native][slot]], colors, species)
        _, result = compose(result, [layer], layer.getchannel("A"), "standard-overlay")
    return result
