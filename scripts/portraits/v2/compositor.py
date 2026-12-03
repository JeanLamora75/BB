"""Deterministic, non-mutating PNG composition."""
from PIL import Image, ImageChops

SIZE = (512, 512)

class CompositionError(ValueError):
    pass

def _check(image, mode):
    if image.mode != mode or image.size != SIZE:
        raise CompositionError(f'Expected {mode} image at 512x512')

def compose(base, layers, support, strategy):
    """Return the unchanged witness and composited candidate in declared order."""
    _check(base, 'RGBA')
    _check(support, 'L')
    if strategy not in ('standard-overlay', 'skin-overlay'):
        raise CompositionError('Unsupported strategy')
    layers = tuple(layers)
    if not layers:
        raise CompositionError('No candidate layers')
    forbidden = support.point(lambda x: 255 if x == 0 else 0)
    witness = base.copy()
    result = base.copy()
    for layer in layers:
        _check(layer, 'RGBA')
        if ImageChops.multiply(layer.getchannel('A'), forbidden).getbbox():
            raise CompositionError('Candidate alpha outside authorized support')
        result = Image.alpha_composite(result, layer)
    for channel in ImageChops.difference(witness, result).split():
        if ImageChops.multiply(channel, forbidden).getbbox():
            raise CompositionError('RGBA difference outside authorized support')
    return witness, result

def contact_sheet(images, required_count=4):
    images = tuple(images)
    if type(required_count) is not int or required_count < 1 or len(images) != required_count:
        raise CompositionError('Incorrect assembly count')
    columns = min(2, required_count)
    rows = (required_count + columns - 1) // columns
    sheet = Image.new('RGBA', (512*columns, 512*rows))
    for i, image in enumerate(images):
        _check(image, 'RGBA')
        sheet.paste(image, ((i % columns)*512, (i // columns)*512))
    return sheet
