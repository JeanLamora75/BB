"""Explicit equipment selection, reversible visibility and masked team colors."""
from PIL import Image, ImageChops
import re

def resolve_variant(position, mapping, variants, template):
    if position not in mapping:
        raise ValueError('Unmapped position')
    if len(template)!=3 or not re.fullmatch('[a-f0-9]{64}',template[2]):
        raise ValueError('Invalid template identity')
    matches=[v for v in variants if v['profile']==mapping[position] and
             (v['templateId'],v['templateRevision'],v['templateSha256'])==tuple(template)]
    if len(matches)!=1:
        raise ValueError('Missing or ambiguous equipment variant')
    return dict(matches[0])

def visible_layers(layers, helmet_visible, helmet_layers, occluded_layers):
    layers,helmet_layers,occluded_layers=tuple(layers),tuple(helmet_layers),tuple(occluded_layers)
    if type(helmet_visible)!=bool or len(set(layers))!=len(layers):
        raise ValueError('Invalid visibility input')
    helmet,occluded=set(helmet_layers),set(occluded_layers)
    if not helmet or helmet & occluded or not (helmet|occluded)<=set(layers):
        raise ValueError('Invalid visibility references')
    hidden=occluded if helmet_visible else helmet
    return tuple(layer for layer in layers if layer not in hidden)

def tint_team(image,primary,secondary,primary_color,secondary_color):
    if image.mode!='RGBA' or image.size!=(512,512):
        raise ValueError('Invalid equipment image')
    alpha=image.getchannel('A')
    for mask in (primary,secondary):
        if mask.mode!='L' or mask.size!=image.size or ImageChops.subtract(mask,alpha).getbbox():
            raise ValueError('Invalid chromatic mask')
    if ImageChops.multiply(primary.point([0]+[255]*255),secondary.point([0]+[255]*255)).getbbox():
        raise ValueError('Overlapping team masks')
    result=image.convert('RGB')
    luminance=image.convert('L')
    for mask,color in ((primary,primary_color),(secondary,secondary_color)):
        if len(color)!=3 or any(type(c)!=int or not 0<=c<=255 for c in color):
            raise ValueError('Invalid team color')
        tint=Image.merge('RGB',tuple(luminance.point([round(i*c/255) for i in range(256)]) for c in color))
        result=Image.composite(tint,result,mask.point([0]+[255]*255))
    result=result.convert('RGBA')
    result.putalpha(alpha)
    return result
