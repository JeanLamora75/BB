"""Compact, evidence-linked summaries; never serialize a whole catalogue."""
import hashlib
from pathlib import Path
import re
from PIL import Image

def summarize(root, manifest, audit):
    root=Path(root)
    if manifest['sourceCommit'] != audit['sourceCommit'] or not re.fullmatch('[a-f0-9]{40}',manifest['sourceCommit']):
        raise ValueError('Source commit mismatch')
    count=audit['scenarioCount']
    if type(count) is not int or count < 1:
        raise ValueError('Invalid portrait count')
    preview=root/'assemblages.png'
    digest=hashlib.sha256(preview.read_bytes()).hexdigest()
    if digest != audit['outputHashes'].get('assemblages.png'):
        raise ValueError('Preview SHA mismatch')
    columns=min(2,count)
    with Image.open(preview) as image:
        if image.format!='PNG' or image.mode!='RGBA' or image.size!=(512*columns,512*((count+columns-1)//columns)):
            raise ValueError('Invalid preview dimensions')
        image.load()
    return dict(productionId=manifest['productionId'],technical='CANDIDATE_COMPOSED',
                artistic='PENDING',compatibility='UNVERIFIED',publication='UNVERIFIED',
                portraitsProduced=count,baseShaUnchanged=None,
                pixelsOutsideAllowedArea=0 if audit.get('outsideSupport')=='PASS' else None,
                failedChecks=[],blockedChecks=['base immutability not independently verified','full QA pending','isolated component preview pending','remote publication pending'],
                preview={'path':'assemblages.png','sha256':digest},
                component={'id':manifest['componentId'],'revision':manifest['componentRevision']},
                sourceCommit=manifest['sourceCommit'])
