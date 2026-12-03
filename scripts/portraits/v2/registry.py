"""Validated, declarative BB-GFX V2 component category registry.

This module defines metadata only. It never imports or executes a strategy,
composes an image, or modifies a V1 resource.
"""

from dataclasses import dataclass
import json
from pathlib import Path
import re
from types import MappingProxyType
from typing import Mapping


KNOWN_STRATEGIES = frozenset({
    "standard-overlay", "skin-overlay", "facial-hair",
    "adaptive-eyebrows", "equipment", "anchored-overlay", "palette-transform",
})
RESOURCE_TYPES = frozenset({"layer", "template", "palette", "presentation"})
VISIBILITY_POLICIES = frozenset({
    "default", "linked-pair", "equipment-occlusion", "presentation-only",
})
_IDENTIFIER = re.compile(r"[a-z][a-z0-9]*(?:-[a-z0-9]+)*\Z")
_CATEGORY_FIELDS = frozenset({
    "categoryId", "familyId", "resourceType", "allowedSlots", "requiredAnchors",
    "requiredMasks", "colorRoles", "compatibilityProfile", "validationProfile",
    "compositionStrategy", "visibilityPolicy", "multiplicity",
})
_REGISTRY_FIELDS = frozenset({"schemaVersion", "registryVersion", "families", "categories"})


class RegistryError(ValueError):
    """The registry configuration violates the V2 metadata contract."""


def _check_fields(value, required, label):
    if not isinstance(value, dict):
        raise RegistryError(f"{label}: expected an object")
    absent = required - value.keys()
    if absent:
        raise RegistryError(f"{label}: missing {', '.join(sorted(absent))}")
    extra = value.keys() - required
    if extra:
        raise RegistryError(f"{label}: unexpected {', '.join(sorted(extra))}")


def _identifier(value, label):
    if not isinstance(value, str) or not _IDENTIFIER.fullmatch(value):
        raise RegistryError(f"{label}: expected a lowercase hyphenated identifier")
    return value


def _identifiers(value, label, *, allow_empty=True):
    if not isinstance(value, list) or (not allow_empty and not value):
        raise RegistryError(f"{label}: expected {'nonempty ' if not allow_empty else ''}list")
    result = tuple(_identifier(item, label) for item in value)
    if len(set(result)) != len(result):
        raise RegistryError(f"{label}: duplicate identifier")
    return result


def _choice(value, choices, label):
    if not isinstance(value, str) or value not in choices:
        raise RegistryError(f"{label}: unknown value {value!r}")
    return value


@dataclass(frozen=True)
class Multiplicity:
    minimum: int
    maximum: int | None

    def validate_count(self, count):
        if (type(count) is not int or count < self.minimum or
                (self.maximum is not None and count > self.maximum)):
            raise RegistryError(f"multiplicity: invalid component count {count!r}")


@dataclass(frozen=True)
class Category:
    category_id: str
    family_id: str
    resource_type: str
    allowed_slots: tuple[str, ...]
    required_anchors: tuple[str, ...]
    required_masks: tuple[str, ...]
    color_roles: tuple[str, ...]
    compatibility_profile: str
    validation_profile: str
    composition_strategy: str
    visibility_policy: str
    multiplicity: Multiplicity

    def validate_count(self, count):
        self.multiplicity.validate_count(count)


@dataclass(frozen=True)
class Registry:
    schema_version: int
    registry_version: str
    families: tuple[str, ...]
    categories: Mapping[str, Category]

    def get(self, category_id: str) -> Category:
        try:
            return self.categories[category_id]
        except (KeyError, TypeError) as exc:
            raise RegistryError(f"unknown category: {category_id!r}") from exc

    def by_family(self, family_id: str) -> tuple[Category, ...]:
        if family_id not in self.families:
            raise RegistryError(f"unknown family: {family_id!r}")
        return tuple(category for category in self.categories.values()
                     if category.family_id == family_id)


def _parse_multiplicity(value, label):
    _check_fields(value, {"min", "max"}, f"{label}.multiplicity")
    minimum, maximum = value["min"], value["max"]
    if (type(minimum) is not int or minimum < 0 or
            (maximum is not None and (type(maximum) is not int or maximum < 1 or
                                      maximum < minimum))):
        raise RegistryError(f"{label}.multiplicity: invalid bounds")
    return Multiplicity(minimum, maximum)


def load_registry_data(data: dict) -> Registry:
    """Parse validated metadata. Adding a category requires JSON only."""
    _check_fields(data, _REGISTRY_FIELDS, "registry")
    if type(data["schemaVersion"]) is not int or data["schemaVersion"] != 2:
        raise RegistryError("schemaVersion: only version 2 is supported")
    version = data["registryVersion"]
    if not isinstance(version, str) or not version.strip():
        raise RegistryError("registryVersion: expected a nonempty string")
    families = _identifiers(data["families"], "families", allow_empty=False)
    raw_categories = data["categories"]
    if not isinstance(raw_categories, list) or not raw_categories:
        raise RegistryError("categories: expected nonempty list")

    categories = {}
    for index, raw in enumerate(raw_categories):
        label = f"categories[{index}]"
        _check_fields(raw, _CATEGORY_FIELDS, label)
        category_id = _identifier(raw["categoryId"], f"{label}.categoryId")
        if category_id in categories:
            raise RegistryError(f"duplicate categoryId: {category_id}")
        family_id = _identifier(raw["familyId"], f"{label}.familyId")
        if family_id not in families:
            raise RegistryError(f"{label}.familyId: undeclared family {family_id!r}")
        categories[category_id] = Category(
            category_id=category_id,
            family_id=family_id,
            resource_type=_choice(raw["resourceType"], RESOURCE_TYPES,
                                  f"{label}.resourceType"),
            allowed_slots=_identifiers(raw["allowedSlots"], f"{label}.allowedSlots",
                                       allow_empty=False),
            required_anchors=_identifiers(raw["requiredAnchors"], f"{label}.requiredAnchors"),
            required_masks=_identifiers(raw["requiredMasks"], f"{label}.requiredMasks"),
            color_roles=_identifiers(raw["colorRoles"], f"{label}.colorRoles"),
            compatibility_profile=_identifier(raw["compatibilityProfile"],
                                               f"{label}.compatibilityProfile"),
            validation_profile=_identifier(raw["validationProfile"],
                                            f"{label}.validationProfile"),
            composition_strategy=_choice(raw["compositionStrategy"], KNOWN_STRATEGIES,
                                         f"{label}.compositionStrategy"),
            visibility_policy=_choice(raw["visibilityPolicy"], VISIBILITY_POLICIES,
                                      f"{label}.visibilityPolicy"),
            multiplicity=_parse_multiplicity(raw["multiplicity"], label),
        )
    return Registry(2, version, families, MappingProxyType(categories))


def _reject_duplicate_json_keys(pairs):
    value = {}
    for key, item in pairs:
        if key in value:
            raise RegistryError(f"duplicate JSON key: {key}")
        value[key] = item
    return value


def load_registry(path: str | Path | None = None) -> Registry:
    """Read the packaged registry or an explicit configuration file."""
    file_path = Path(path) if path is not None else Path(__file__).with_name("registry.json")
    try:
        with file_path.open("r", encoding="utf-8") as handle:
            data = json.load(handle, object_pairs_hook=_reject_duplicate_json_keys)
    except OSError as exc:
        raise RegistryError(f"cannot read registry: {file_path}: {exc}") from exc
    except (UnicodeError, json.JSONDecodeError) as exc:
        raise RegistryError(f"invalid JSON registry: {file_path}: {exc}") from exc
    return load_registry_data(data)
