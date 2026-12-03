"""Persist and verify a resumable state against committed evidence."""
import hashlib
import json
import re
from pathlib import Path
from .resolver import _blob, _git

def verify_state(root, state, remote_ref):
    required = {'productionId','sourceCommit','evidenceCommit','evidencePath','hashes','technical','artistic','compatibility','publication','nextAction','blockers'}
    if not isinstance(state,dict) or not required <= state.keys():
        raise ValueError('Incomplete resume state')
    for key in ('sourceCommit','evidenceCommit'):
        if not re.fullmatch('[a-f0-9]{40}',state[key]):
            raise ValueError('Exact commit required')
    commit=state['evidenceCommit']
    _git(root,'merge-base','--is-ancestor',state['sourceCommit'],commit)
    _git(root,'merge-base','--is-ancestor',commit,remote_ref)
    if not state['hashes']:
        raise ValueError('Missing evidence inventory')
    for name,digest in state['hashes'].items():
        path=state['evidencePath']+'/'+name
        for ref in (commit,remote_ref):
            if hashlib.sha256(_blob(root,ref,path)).hexdigest()!=digest:
                raise ValueError('Evidence mismatch: '+path)
    return state

def write_state(state,path):
    with Path(path).open('x',encoding='utf-8') as f:
        json.dump(state,f,sort_keys=True,indent=2,allow_nan=False)
        f.write('\n')
