"""Exploratory alpha-only compositor. Historical fused assets are diagnostic only."""
from PIL import Image, ImageChops
SIZE=(512,512)
SLOTS=('beard','sideburns','mustache')
def support(a): return a.point([0]+[255]*255)
def check(im,mode):
    if im.mode!=mode or im.size!=SIZE: raise ValueError('invalid mode or dimensions')
def subset(a,b): return not ImageChops.subtract(a,b).getbbox()
def clip(im,mask):
    out=im.copy(); out.putalpha(ImageChops.multiply(im.getchannel('A'),mask)); return out
def equal_inside(a,b,mask):
    return all(not ImageChops.multiply(c,mask).getbbox() for c in ImageChops.difference(a,b).split())
def compose(base,mouth,essential,opening,hair,nose_protection=None,clearance=None,*,exploratory=False):
    for im in (base,mouth,*hair.values()): check(im,'RGBA')
    for im in (essential,opening): check(im,'L')
    allowed=set(SLOTS)|({'historical-fused'} if exploratory else set())
    if not set(hair)<=allowed: raise ValueError('invalid slot')
    if not subset(support(essential),support(mouth.getchannel('A'))) or not subset(support(opening),support(essential)): raise ValueError('invalid mouth masks')
    nose= nose_protection if nose_protection is not None else Image.new('L',SIZE)
    check(nose,'L'); protected=ImageChops.lighter(support(opening),support(nose))
    clean=clip(mouth,essential); ref=base.copy(); ref.alpha_composite(clean); out=ref.copy(); affected=Image.new('L',SIZE)
    clearance=clearance or {}
    if not set(clearance)<=set(hair): raise ValueError('invalid clearance slot')
    for slot in (*SLOTS,'historical-fused'):
        if slot not in hair: continue
        extra=clearance.get(slot,Image.new('L',SIZE)); check(extra,'L')
        if not subset(extra,essential): raise ValueError('clearance outside essential')
        blocked=ImageChops.lighter(protected,extra); effective=clip(hair[slot],ImageChops.invert(blocked)); out.alpha_composite(effective); affected=ImageChops.lighter(affected,support(effective.getchannel('A')))
    if not equal_inside(ref,out,protected): raise AssertionError('protected pixels changed')
    if not equal_inside(ref,out,ImageChops.invert(affected)): raise AssertionError('outside alpha changed')
    return out, {'protected_changed':0,'outside_changed':0,'protected_pixels':protected.histogram()[255]}
