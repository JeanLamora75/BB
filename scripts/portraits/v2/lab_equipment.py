"""Local equipment adapter for the V2 human portrait Lab (candidate catalogue)."""
import re
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageOps
from .lab_cache import session_cached, file_bytes, sha256, open_image
from .compositor import compose

CATALOGUE = "scripts/portraits/v2/catalogues/human-male-equipment-staging.json"
PREFIX = "assets/portraits/species/human/male/"
LABELS = {"trois-quarts": "Trois-quarts", "bloqueur": "Bloqueur",
          "blitzer": "Blitzer", "lanceur": "Lanceur", "receveur": "Receveur"}
KEYS = ("position", "helmet_visible", "team_primary", "team_secondary")
ROLES = ("team-primary", "team-secondary")
SIZE = (512, 512)


@session_cached
def equipment_catalogue(root):
    root = Path(root)
    data = json.loads(file_bytes(root / CATALOGUE))
    if (data["schema"] != "bb-equipment-spike-staging-v1"
            or data["speciesId"] != "human" or data["gender"] != "male"
            or data["templateId"] != "human-male-png-v1"
            or data["templateRevision"] != 1 or data["canvas"] != [512, 512]):
        raise ValueError("Catalogue équipement incompatible")
    components = {item["id"]: item for item in data["components"]}
    if len(components) != len(data["components"]):
        raise ValueError("Identifiants équipement dupliqués")
    if set(data["positions"]) != set(LABELS):
        raise ValueError("Postes équipement incomplets")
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


def options(root):
    data, components = equipment_catalogue(Path(root))
    return {"status": data["status"], "positions": [
        {"id": key, "label": label,
         "armor": "human/male/armor/" + data["positions"][key]["armor"],
         "helmet": "human/male/helmet/" + data["positions"][key]["helmet"]}
        for key, label in LABELS.items()]}


def selection(root, params):
    position = params.get("position", "")
    helmet = params.get("helmet_visible", "1")
    if position and position not in equipment_catalogue(Path(root))[0]["positions"]:
        raise ValueError("Poste équipement inconnu")
    if helmet not in ("0", "1"):
        raise ValueError("Visibilité casque invalide")
    colors = [params.get(k, "") for k in KEYS[2:]]
    if any(c and not re.fullmatch(r"#[0-9a-fA-F]{6}", c) for c in colors):
        raise ValueError("Couleur équipe invalide : format #RRGGBB attendu")
    return dict(zip(KEYS, (position, helmet, *colors)))


@session_cached
def checked_path(root, relative, digest):
    root = Path(root).resolve()
    target = (root / relative).resolve()
    if not relative.startswith(PREFIX) or not target.is_relative_to(root / PREFIX):
        raise ValueError("Chemin équipement invalide")
    if sha256(file_bytes(target)) != digest:
        raise ValueError("Empreinte équipement invalide : " + relative)
    return target


def read_resource(root, entry, mode):
    path = checked_path(root, entry["path"], entry["sha256"])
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


def component_layer(root, item, colors):
    layer = read_resource(root, item, "RGBA")
    alpha = layer.getchannel("A")
    support = alpha.point(lambda a: 255 if a else 0)
    if not support.getbbox():
        raise ValueError("Calque équipement vide")
    masks = [read_resource(root, item["colorRoles"][role], "L") for role in ROLES]
    binary = [mask.point(lambda a: 255 if a else 0) for mask in masks]
    if (any(not m.getbbox() or ImageChops.multiply(m, ImageChops.invert(support)).getbbox()
            for m in binary) or ImageChops.multiply(*binary).getbbox()):
        raise ValueError("Masques équipement invalides : " + item["id"])
    for mask, color in zip(masks, colors):
        layer = recolor(layer, mask, color)
    return layer


def apply_equipment(root, base, base_path, params):
    root = Path(root)
    selected = selection(root, params)
    position = selected["position"]
    if not position:
        return base
    data, components = equipment_catalogue(root)
    if sha256(file_bytes(Path(base_path))) != data["templateSha256"]:
        raise ValueError("Gabarit incompatible avec les équipements")
    colors = (selected["team_primary"], selected["team_secondary"])
    slots = ["armor"] + (["helmet"] if selected["helmet_visible"] == "1" else [])
    result = base
    for slot in slots:
        layer = component_layer(root, components[data["positions"][position][slot]], colors)
        _, result = compose(result, [layer], layer.getchannel("A"), "standard-overlay")
    return result
