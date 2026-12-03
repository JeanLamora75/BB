"""Non-destructive migration inventory; never promotes historical resources."""
import hashlib
import re
import io
from PIL import Image
from .resolver import _blob, _git

def migrate(root, commit, entries, previous=()):
    if not re.fullmatch('[a-f0-9]{40}',commit) or _git(root,'rev-parse',commit+'^{commit}').decode().strip()!=commit:
        raise ValueError('Exact source commit required')
    old={(r['id'],r['revision']):r for r in previous}
    result=dict(old)
    seen=set()
    for entry in entries:
        identifier=entry['id']
        revision=entry['revision']
        if not isinstance(identifier,str) or not re.fullmatch('[A-Za-z0-9][A-Za-z0-9_-]*',identifier) or type(revision)!=int or revision<1:
            raise ValueError('Invalid historical identity')
        key=(identifier,revision)
        if key in seen: raise ValueError('Duplicate identity')
        seen.add(key)
        path=entry['path']
        data=_blob(root,commit,path)
        digest=hashlib.sha256(data).hexdigest()
        if digest!=entry['sha256']: raise ValueError('SHA-256 mismatch')
        status=entry['status']
        if status=='approved' or not isinstance(status,str) or not status:
            raise ValueError('Migration cannot establish approval')
        if identifier.upper() in ('SC13','T03') and status not in ('candidate','blocked','historical','pending-review'):
            raise ValueError('Protected candidate status')
        if path.lower().endswith('.svg'):
            kind='historical-svg'
        elif path.lower().endswith('.png'):
            with Image.open(io.BytesIO(data)) as image:
                image.load()
                if image.format!='PNG': raise ValueError('Invalid PNG')
                kind='png-reference'
        else: raise ValueError('Unsupported format')
        record=dict(entry,sourceCommit=commit,kind=kind,productionStatus='NOT_RUN')
        if key in old:
            if any(old[key].get(k)!=record[k] for k in ('path','sha256','status','kind')):
                raise ValueError('Silent replacement forbidden')
        else:
            result[key]=record
    return [result[k] for k in sorted(result)]
