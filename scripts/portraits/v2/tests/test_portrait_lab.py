import unittest
from scripts.portraits.v2.portrait_lab import BASE, catalog, render, batch

class PortraitLabTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.entries = catalog()

    def test_reference(self):
        choice = dict(eyes="E01", eyebrows="S01", noses="N01", mouths="B01", tattoo="", hair="C02")
        image = render(choice, self.entries)
        self.assertEqual((image.mode, image.size), ("RGBA", (512, 512)))
        self.assertTrue(image.getbbox())

    def test_random_unique(self):
        rows = batch(self.entries, 50, seed=3)
        self.assertEqual(len({tuple(sorted(x.items())) for x in rows}), 50)
        self.assertEqual(rows, batch(self.entries, 50, seed=3))
        for row in rows:
            self.assertTrue(all(v in self.entries[k] for k,v in row.items()))

    def test_invalid(self):
        for count in (0, 51, True):
            with self.assertRaises(ValueError):
                batch(self.entries, count)
        choice = batch(self.entries, 1, seed=1)[0]
        choice["eyes"] = "../../unknown"
        with self.assertRaises(ValueError):
            render(choice, self.entries)
