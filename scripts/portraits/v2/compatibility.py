"""Explicit V1 candidate adapter and RGBA regression gate."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops
from scripts.portraits import production_pipeline as legacy

class CompatibilityError(ValueError):
    pass

def compare_png(expected, actual):
    with Image.open(expected) as a, Image.open(actual) as b:
        if any(im.format != 'PNG' or im.mode != 'RGBA' or im.size != (512,512) for im in (a,b)):
            raise CompatibilityError('Expected RGBA PNG 512x512')
        delta = Image.new('L',a.size)
        for channel in ImageChops.difference(a,b).split():
            delta = ImageChops.lighter(delta,channel)
        return sum(delta.histogram()[1:])

def reproduce(root, manifest, reference, output):
    root, manifest, reference, output = map(lambda p: Path(p).resolve(),(root,manifest,reference,output))
    cfg=json.loads(manifest.read_text(encoding='utf-8'))
    if cfg.get('schema_version') != 1 or cfg.get('component') != 'P06-v2':
        raise CompatibilityError('Explicit P06-v2 candidate manifest required')
    names=[f"P06-v2-{face['id']}{suffix}.png" for face in cfg['faces'] for suffix in ('','-reference','-layer')]
    if output.exists() or output == reference or output.is_relative_to(reference):
        raise CompatibilityError('Output must be new and separate from reference')
    before={name:hashlib.sha256((reference/name).read_bytes()).hexdigest() for name in names}
    report=legacy.run(manifest,output,root)
    deltas={name:compare_png(reference/name,output/name) for name in names}
    if any(hashlib.sha256((reference/name).read_bytes()).hexdigest()!=digest for name,digest in before.items()):
        raise CompatibilityError('Reference changed')
    evidence=dict(component='P06-v2',referenceHashes=before,changedPixels=deltas,
                  status='FAIL' if any(deltas.values()) else 'PASS',sourceHashes=report['inputs'])
    (output/'compatibility.json').write_text(json.dumps(evidence,indent=2,sort_keys=True)+'\n',encoding='utf-8')
    if any(deltas.values()):
        raise CompatibilityError('Pixel differences require explicit approval')
    return evidence

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ('root','manifest','reference','output'):
        parser.add_argument('--'+name,required=True)
    args=parser.parse_args()
    print(json.dumps(reproduce(args.root,args.manifest,args.reference,args.output),indent=2))

if __name__=='__main__':
    main()
