"""Exploratory alpha-only derivation, never an approved mouth-specific source."""
from PIL import Image, ImageChops

def derive(layer, opening, nose, clearance):
    if layer.mode!='RGBA' or layer.size!=(512,512) or any(m.mode!='L' or m.size!=layer.size for m in (opening,nose,clearance)):
        raise ValueError('Invalid derivation inputs')
    protected=ImageChops.lighter(opening.point([0]+[255]*255),nose.point([0]+[255]*255))
    # Remove only forbidden opaque pixels from the donor; leave fractional
    # clearance to the compositor to avoid applying its attenuation twice.
    blocked=ImageChops.lighter(protected,clearance.point([0]*255+[255]))
    result=layer.copy()
    result.putalpha(ImageChops.multiply(layer.getchannel('A'),ImageChops.invert(blocked)))
    if result.convert('RGB').tobytes()!=layer.convert('RGB').tobytes():
        raise AssertionError('Donor RGB changed')
    if not result.getchannel('A').getbbox():
        raise ValueError('Derived slot entirely invisible')
    return result
