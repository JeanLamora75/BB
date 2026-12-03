import unittest
from scripts.portraits.v2.contracts import validate, ContractError
from scripts.portraits.v2.resolver import resolve, ResolutionError

class ContractTests(unittest.TestCase):
    def manifest(self):
        return dict(schemaVersion=2, productionId="T03-r1", componentId="T03",
                    componentRevision=1, templateId="human-male-png-v1",
                    mode="candidate", scenarioProfileId="scenario-v1",
                    compatibilityProfileId="compat-v1", outputProfile="standard",
                    publicationPolicy="candidate-evidence")

    def test_single_candidate(self):
        validate("production-manifest", self.manifest())
        for extra in ({"components": ["T03", "T04"]}, {"componentId": ["T03", "T04"]}):
            with self.assertRaises(ContractError):
                validate("production-manifest", dict(self.manifest(), **extra))

    def test_unknown_version(self):
        with self.assertRaises(ContractError):
            validate("production-manifest", dict(self.manifest(), schemaVersion=3))

    def test_unknown_contract(self):
        with self.assertRaises(ContractError):
            validate("unknown", {})

    def test_incomplete_catalogue(self):
        with self.assertRaises(ResolutionError):
            resolve(".", "0"*40, self.manifest(), {})

if __name__ == "__main__":
    unittest.main()
