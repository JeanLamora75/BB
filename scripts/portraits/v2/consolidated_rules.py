"""Consolidate scoped rule evidence from pinned, remotely verified matrices."""
import argparse
import hashlib
import json
from pathlib import Path
from .resolver import _blob, _json_blob
from .resume import verify_state
from .matrix import RULES

PROTOCOL='_bmad-output/planning-artifacts/architecture/spike-portraits/GRAPHICS-PRODUCTION-PROTOCOL.md'

# A partial technical proof must never promote an entire normative rule.
CHECKS={
1:('Original template identity','PNG source inventory'),
2:('No AI mannequin recreation','Source provenance'),
3:('Single candidate','Resolved component identity'),
4:('No anatomical alterations','Locality and visual review'),
5:('No additional elements','Isolated layer visual review'),
6:('Framing and proportions','Native and normalized comparison'),
7:('Computer comparison with original','RGBA witness comparison'),
8:('Only target extracted','Isolation and visual review'),
9:('Transparent PNG 512x512','PNG mode, size and alpha'),
10:('Python assemblies','Deterministic replay'),
11:('Direct display of actual assemblies','Conversation display evidence'),
12:('Individual artistic approval','Explicit human approval'),
13:('No AI assembly misrepresentation','Deterministic replay and provenance'),
14:('Reject invalid resources','Negative contract tests'),
15:('Local source editing','Source provenance and visual review'),
16:('No AI final portrait','Deterministic replay and provenance'),
17:('Original SHA256 before and after','Committed source hashes'),
18:('Local RGBA equality','Outside-support comparison and visual review'),
19:('Display isolated and composed PNG','Conversation evidence and approval'),
20:('No procedural art replacement','Artistic source review'),
21:('Preserved textures and volume','Native visual review'),
22:('Only extracted component repositioned','Rigid geometry and immutable base'),
23:('Native and 512 quality','Human visual review'),
24:('Reject artistic degradation','Human visual review'),
25:('Approved compatibility resources','Approval binding and blocked status'),
26:('Independent facial hair slots','Per-slot visibility and references'),
27:('Mouth anchors in PNG coordinates','Versioned semantic anchor profile'),
28:('Essential and opening masks','Committed mask checks'),
29:('Local mouth and slot occlusion','Strict facial hair replay'),
30:('Peripheral skin does not erase hair','Strict facial hair replay'),
31:('Cartesian hair matrix','140 cases and blocked homologation'),
32:('RGB preserved, alpha-only adaptation','Donor comparison and mask checks'),
33:('No global deformation or resizing','Geometry and visual review'),
34:('Python hair adaptation','Strict facial hair replay'),
35:('Separate artistic and compatibility states','Verified resume state'),
36:('Gaze-specific semantic anchors','Versioned anchor review'),
37:('Independent rigid brow transforms','110 candidate translations'),
38:('Original brow texture and sources','Source hashes and texture comparison'),
39:('Opaque eye protection and visual review','Collision checks and human review'),
40:('Eleven gazes per eyebrow','110 cases and blocked homologation'),
41:('Python brow adaptation','Brow candidate replay'),
42:('ZIP after approval or explicit request','Approval or request and archive evidence'),
43:('Complete archive inventory','Sources, masks, scripts, audits, assemblies'),
44:('Approved resource SHA256 manifest','Approval-linked manifest'),
45:('Remote resource presence','Verified remote resume state'),
46:('Delivery only after verified backup','Delivery gate and complete backup')
}
HUMAN={4,5,6,8,11,12,15,19,20,21,23,24,27,36,39}
HAIR={17,18,25,26,28,29,30,31,32,33,34}
BROW={17,18,22,25,33,37,38,39,40,41}
PUB={35,42,43,44,45,46}

def consolidate(root,remote_ref,state_path):
    state=_json_blob(root,remote_ref,state_path)
    if state['publication']!='VERIFIED' or state['artistic']!='PENDING_HUMAN' or state['compatibility']!='BLOCKED':
        raise ValueError('Unexpected publication or approval state')
    if state_path!=state['evidencePath']+'/resume.json':
        raise ValueError('Resume path mismatch')
    verify_state(root,state,remote_ref)
    base=state['evidencePath']
    source=state['sourceCommit']
    def evidence(name):
        sha=state['hashes'][name]
        data=_blob(root,remote_ref,base+'/'+name)
        if hashlib.sha256(data).hexdigest()!=sha:
            raise ValueError('Evidence mismatch')
        return dict(path=base+'/'+name,sha256=sha,commit=state['evidenceCommit'])
    hair_name='hair-matrix-complete/matrix.json'
    brow_name='brow-preflight/matrix.json'
    hair=_json_blob(root,remote_ref,base+'/'+hair_name)
    brow=_json_blob(root,remote_ref,base+'/'+brow_name)
    if any(r['sourceCommit']!=source for r in (hair,brow)):
        raise ValueError('Matrix source mismatch')
    if hair['counts']!={'PASS':140,'FAIL':0,'BLOCKED':0,'NOT_RUN':0} or len(hair['cases'])!=140:
        raise ValueError('Incomplete hair evidence')
    if brow['candidatePass']!=110 or brow['correctedOverlapCases']!=23 or len(brow['cases'])!=110:
        raise ValueError('Incomplete brow evidence')
    if any(r['status']!='PASS' or r['outsideChanged'] or r['protectedChanged'] for r in hair['cases']):
        raise ValueError('Hair protection failure')
    if any(r['candidateStatus']!='PASS' or r['remainingOverlap'] for r in brow['cases']):
        raise ValueError('Brow protection failure')
    protocol=_blob(root,source,PROTOCOL)
    for rule in RULES:
        if ('| '+rule+' |').encode() not in protocol:
            raise ValueError('Normative rule missing: '+rule)
    resume=dict(path=state_path,sha256=hashlib.sha256(_blob(root,remote_ref,state_path)).hexdigest(),commit=remote_ref)
    reports={1:[],2:[]}
    result={}
    for i,rule in enumerate(RULES,1):
        title,control=CHECKS[i]
        refs=[]
        if i in HAIR: refs.append(evidence(hair_name))
        if i in BROW: refs.append(evidence(brow_name))
        if i in PUB: refs.append(resume)
        if i in (42,43,44,46):
            for folder in ('hair-matrix-complete','brow-preflight'):
                refs.append(evidence(folder+'-archive-inventory.json'))
        status='PENDING_HUMAN' if i in HUMAN else 'NOT_RUN'
        reason='Human or semantic review is still required' if i in HUMAN else 'Full normative control not yet demonstrated'
        if i in (25,31,40,42,43,44,46):
            status='BLOCKED'
            reason='Exploratory resources only; approval or complete delivery evidence is missing'
        if i in (34,35,41,45):
            status='PASS'
            reason='Scoped to the pinned exploratory matrices and their verified publication'
        result[rule]=dict(requirement=title,control=control,status=status,reason=reason,
                          evidence=refs,scope='Exploratory human male matrix candidates only',
                          technicalEvidenceStatus='AVAILABLE' if refs else 'NOT_RUN')
    return dict(sourceCommit=source,evidenceCommit=state['evidenceCommit'],protocolPath=PROTOCOL,
                protocolSha256=hashlib.sha256(protocol).hexdigest(),rules=result,
                matrixCounts={'facialHair':140,'eyebrows':110,'correctedOverlaps':23},
                publishedFiles=len(state['hashes']),artisticStatus='PENDING_HUMAN',
                compatibilityStatus='BLOCKED',certificationStatus='INCOMPLETE')

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--root',default='.')
    p.add_argument('--remote-ref',required=True)
    p.add_argument('--state',required=True)
    p.add_argument('--output',required=True)
    a=p.parse_args()
    report=consolidate(a.root,a.remote_ref,a.state)
    Path(a.output).write_text(json.dumps(report,indent=2,sort_keys=True)+'\n')
    print('Consolidated',len(report['rules']),'rules;',report['publishedFiles'],'verified files')

if __name__=='__main__': main()
