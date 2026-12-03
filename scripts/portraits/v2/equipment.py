"""Explicit equipment selection, reversible visibility and masked team colors."""
from .palette import recolor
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
    return recolor(image,{'team-primary':primary,'team-secondary':secondary},
                   {'team-primary':primary_color,'team-secondary':secondary_color},
                   ('team-primary','team-secondary'))
