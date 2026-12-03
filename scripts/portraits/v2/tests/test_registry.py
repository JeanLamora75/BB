"""Contract tests for the standalone V2 category registry."""

import copy
import json
from pathlib import Path
import tempfile
import unittest

from scripts.portraits.v2.registry import (
    KNOWN_STRATEGIES,
    RegistryError,
    load_registry,
    load_registry_data,
)


CONFIG_PATH = Path(__file__).resolve().parents[1] / "registry.json"


class RegistryTests(unittest.TestCase):
    def setUp(self):
        self.configuration = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))

    def modified(self, **fields):
        config = copy.deepcopy(self.configuration)
        config["categories"][0].update(fields)
        return config

    def test_all_documented_families_and_categories_are_registered(self):
        registry = load_registry()
        self.assertEqual(registry.schema_version, 2)
        self.assertEqual(len(registry.families), 13)
        self.assertEqual(len(registry.categories), 42)
        self.assertEqual(registry.get("tattoo").composition_strategy, "skin-overlay")
        self.assertEqual(registry.get("hair-front").visibility_policy, "linked-pair")
        self.assertEqual(registry.get("skin-palette").resource_type, "palette")
        self.assertEqual(registry.get("background").resource_type, "presentation")
        self.assertEqual(set(KNOWN_STRATEGIES), {
            "standard-overlay", "skin-overlay", "facial-hair",
            "adaptive-eyebrows", "equipment", "anchored-overlay", "palette-transform",
        })

    def test_new_category_requires_configuration_only(self):
        config = copy.deepcopy(self.configuration)
        addition = copy.deepcopy(config["categories"][0])
        addition.update(categoryId="ribbon", familyId="ornaments", resourceType="layer",
                        allowedSlots=["ribbon"], compositionStrategy="anchored-overlay",
                        multiplicity={"min": 0, "max": 2})
        config["categories"].append(addition)
        registry = load_registry_data(config)
        self.assertEqual(registry.get("ribbon").multiplicity.maximum, 2)
        self.assertEqual(len(registry.categories), 43)
        self.assertEqual(len(self.configuration["categories"]), 42)
        registry.get("ribbon").validate_count(2)
        with self.assertRaises(RegistryError):
            registry.get("ribbon").validate_count(3)

    def test_config_file_can_add_category_without_python_changes(self):
        config = copy.deepcopy(self.configuration)
        category = copy.deepcopy(config["categories"][0])
        category.update(categoryId="ribbon", familyId="ornaments",
                        resourceType="layer", allowedSlots=["ribbon"],
                        compositionStrategy="anchored-overlay")
        config["categories"].append(category)
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "custom-registry.json"
            path.write_text(json.dumps(config), encoding="utf-8")
            self.assertEqual(load_registry(path).get("ribbon").category_id, "ribbon")
            config["categories"][-1]["compositionStrategy"] = "runtime-plugin"
            path.write_text(json.dumps(config), encoding="utf-8")
            with self.assertRaisesRegex(RegistryError, "compositionStrategy"):
                load_registry(path)

    def test_unknown_strategy_rejected(self):
        with self.assertRaisesRegex(RegistryError, "compositionStrategy"):
            load_registry_data(self.modified(compositionStrategy="import-malicious-plugin"))

    def test_unknown_schema_version_rejected(self):
        config = copy.deepcopy(self.configuration)
        config["schemaVersion"] = 3
        with self.assertRaisesRegex(RegistryError, "schemaVersion"):
            load_registry_data(config)

    def test_duplicate_category_id_rejected(self):
        config = copy.deepcopy(self.configuration)
        config["categories"].append(copy.deepcopy(config["categories"][0]))
        with self.assertRaisesRegex(RegistryError, "duplicate categoryId"):
            load_registry_data(config)

    def test_unknown_family_rejected(self):
        with self.assertRaisesRegex(RegistryError, "familyId"):
            load_registry_data(self.modified(familyId="nonexistent"))

    def test_missing_field_rejected(self):
        config = copy.deepcopy(self.configuration)
        del config["categories"][0]["requiredMasks"]
        with self.assertRaisesRegex(RegistryError, "requiredMasks"):
            load_registry_data(config)

    def test_unknown_resource_type_and_visibility_policy_rejected(self):
        with self.assertRaisesRegex(RegistryError, "resourceType"):
            load_registry_data(self.modified(resourceType="script"))
        with self.assertRaisesRegex(RegistryError, "visibilityPolicy"):
            load_registry_data(self.modified(visibilityPolicy="evaluate"))

    def test_invalid_multiplicity_rejected(self):
        for value in ({"min": -1, "max": 1}, {"min": 2, "max": 1},
                      {"min": True, "max": 1}, {"min": 0, "max": 0},
                      {"min": 0, "max": "infinite"}):
            with self.subTest(value=value), self.assertRaisesRegex(RegistryError, "multiplicity"):
                load_registry_data(self.modified(multiplicity=value))

    def test_invalid_slots_and_anchor_lists_rejected(self):
        for field, value in (("allowedSlots", []),
                             ("allowedSlots", ["slot", "slot"]),
                             ("requiredAnchors", [4]),
                             ("colorRoles", "ink")):
            with self.subTest(field=field), self.assertRaisesRegex(RegistryError, field):
                load_registry_data(self.modified(**{field: value}))

    def test_bad_ids_and_undeclared_fields_rejected(self):
        with self.assertRaisesRegex(RegistryError, "categoryId"):
            load_registry_data(self.modified(categoryId="../../outside"))
        with self.assertRaisesRegex(RegistryError, "unexpected"):
            load_registry_data(self.modified(arbitraryScript="python:eval"))

    def test_registry_is_immutable_and_lookup_fails_closed(self):
        registry = load_registry()
        with self.assertRaises(TypeError):
            registry.categories["arbitrary"] = registry.get("tattoo")
        with self.assertRaisesRegex(RegistryError, "unknown category"):
            registry.get("arbitrary")
        with self.assertRaisesRegex(RegistryError, "multiplicity"):
            registry.get("base").validate_count(0)

    def test_json_file_errors_are_explicit(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "registry.json"
            with self.assertRaisesRegex(RegistryError, "cannot read"):
                load_registry(path)
            path.write_text('{"schemaVersion":2,"schemaVersion":2}', encoding="utf-8")
            with self.assertRaisesRegex(RegistryError, "duplicate JSON key"):
                load_registry(path)
            path.write_text("{invalid", encoding="utf-8")
            with self.assertRaisesRegex(RegistryError, "invalid JSON"):
                load_registry(path)


if __name__ == "__main__":
    unittest.main()
