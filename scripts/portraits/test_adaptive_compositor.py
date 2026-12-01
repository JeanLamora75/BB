import unittest
from PIL import Image, ImageDraw
from adaptive_compositor import SIZE, compose, split_hair


def layer(color, box):
    im = Image.new('RGBA', SIZE)
    ImageDraw.Draw(im).rectangle(box, fill=color)
    return im


def mask(box):
    im = Image.new('L', SIZE)
    ImageDraw.Draw(im).rectangle(box, fill=255)
    return im


class AdaptiveTest(unittest.TestCase):
    def setUp(self):
        self.base = Image.new('RGBA', SIZE, (220, 130, 70, 255))
        self.mouth = layer((240, 20, 20, 255), (200, 250, 310, 300))
        self.essential = mask((220, 260, 290, 280))
        self.opening = mask((230, 265, 280, 275))
        self.beard = layer((40, 20, 10, 255), (190, 245, 320, 320))

    def test_opening_and_periphery(self):
        out, audit = compose(self.base, self.mouth, self.essential, self.opening, {'beard': self.beard})
        self.assertEqual(out.getpixel((250, 270)), self.mouth.getpixel((250, 270)))
        self.assertEqual(out.getpixel((210, 255)), self.beard.getpixel((210, 255)))
        self.assertEqual(out.getpixel((10, 10)), self.base.getpixel((10, 10)))
        self.assertEqual(audit['outside_changed'], 0)

    def test_slot_clearance(self):
        out, _ = compose(self.base, self.mouth, self.essential, self.opening, {'mustache': self.beard}, {'mustache': mask((220, 260, 230, 264))})
        self.assertEqual(out.getpixel((225, 262)), self.mouth.getpixel((225, 262)))
        self.assertEqual(out.getpixel((240, 262)), self.beard.getpixel((240, 262)))

    def test_invalid_mask(self):
        with self.assertRaises(ValueError):
            compose(self.base, self.mouth, self.essential, mask((0, 0, 10, 10)), {})

    def test_wrong_size(self):
        with self.assertRaises(ValueError):
            compose(self.base, Image.new('RGBA', (8, 8)), self.essential, self.opening, {})

    def test_partition(self):
        parts = split_hair(self.beard, {'beard': mask((0, 280, 511, 511)), 'mustache': mask((0, 0, 511, 279)), 'sideburns': Image.new('L', SIZE)})
        out = Image.new('RGBA', SIZE)
        for part in parts.values():
            out.alpha_composite(part)
        self.assertEqual(out.tobytes(), self.beard.tobytes())

    def test_partition_overlap(self):
        with self.assertRaises(ValueError):
            split_hair(self.beard, {k: mask((0, 0, 511, 511)) for k in ('beard', 'mustache', 'sideburns')})

    def test_matrix_deterministic(self):
        original = self.base.tobytes(), self.mouth.tobytes(), self.beard.tobytes()
        for i in range(4):
            opening = mask((230, 265, 280, 265+i*3))
            for hair in ({}, {'beard': self.beard}, {'mustache': self.beard}, {'sideburns': self.beard}):
                a, _ = compose(self.base, self.mouth, self.essential, opening, hair)
                b, _ = compose(self.base, self.mouth, self.essential, opening, hair)
                self.assertEqual(a.tobytes(), b.tobytes())
        self.assertEqual(original, (self.base.tobytes(), self.mouth.tobytes(), self.beard.tobytes()))


if __name__ == '__main__':
    unittest.main()
