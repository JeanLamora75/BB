"""Conservative rule evidence for a successful candidate execution."""
import hashlib
import json
from .matrix import rule_report

def write_rule_evidence(stage,resolved,hashes,outputs,scenario_count,control_count):
    source=resolved['template']['source']
    evidence=dict(sourceCommit=resolved['sourceCommit'],componentId=resolved['componentId'],
                  componentRevision=resolved['componentRevision'],sourceSha256=source['sha256'],
                  inputHashes=hashes,outputHashes=outputs,scenarioCount=scenario_count,
                  shavedControlCount=control_count,checks={
                      'singleCandidate':True,'committedInputsRehashed':True,
                      'candidateLayersRGBA512':True,'pillowCompositionExecuted':True,
                      'zeroRGBAOutsideDeclaredSupport':True,
                      'artisticApproval':False,'remotePublicationVerified':False})
    if hashes.get(source['path'])!=source['sha256']:
        raise ValueError('Template evidence mismatch')
    path=stage/'technical-rule-evidence.json'
    path.write_text(json.dumps(evidence,sort_keys=True,indent=2)+'\n',encoding='utf-8')
    digest=hashlib.sha256(path.read_bytes()).hexdigest()
    scopes={
        'BB-GFX-03':'One declared candidate component and revision',
        'BB-GFX-10':'Actual Python/Pillow candidate composition',
        'BB-GFX-13':'Generated assembly files produced by Python/Pillow',
        'BB-GFX-17':'Original committed PNG SHA-256 checked before and after',
        'BB-GFX-34':'Python/Pillow execution of the selected strategy',
        'BB-GFX-35':'Technical evidence separated from artistic approval and compatibility',
        'BB-GFX-41':'Python/Pillow execution of the selected strategy'}
    # Full artistic/locality requirements are not inferred from a pixel comparison.
    checks={rule:dict(status='PASS',scope=scope,evidencePath=path.name,evidenceSha256=digest)
            for rule,scope in scopes.items() if rule not in ('BB-GFX-34','BB-GFX-41')}
    strategy=resolved['component']['compositionStrategy']
    if strategy=='facial-hair': checks['BB-GFX-34']=dict(status='PASS',scope=scopes['BB-GFX-34'],evidencePath=path.name,evidenceSha256=digest)
    if strategy=='adaptive-eyebrows': checks['BB-GFX-41']=dict(status='PASS',scope=scopes['BB-GFX-41'],evidencePath=path.name,evidenceSha256=digest)
    for rule in ('BB-GFX-04','BB-GFX-05','BB-GFX-06','BB-GFX-08','BB-GFX-12','BB-GFX-20','BB-GFX-21','BB-GFX-23','BB-GFX-24'):
        checks[rule]={'status':'PENDING_HUMAN','reason':'Independent visual or artistic approval required'}
    for rule in ('BB-GFX-45','BB-GFX-46'):
        checks[rule]={'status':'BLOCKED','reason':'Remote publication and verified backup are not performed by candidate composition'}
    return rule_report(checks),path.name,digest
