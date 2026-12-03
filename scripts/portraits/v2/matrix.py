"""Versioned matrix planning and evidence, without implicit certification."""
from itertools import product
import re

AXES=('eyes','eyebrows','nose','mouth','hair')
STATUSES={'PASS','FAIL','NOT_RUN','NOT_APPLICABLE','BLOCKED','PENDING_HUMAN'}
RULES=tuple(f'BB-GFX-{i:02}' for i in range(1,47))

def _ids(values):
    if not isinstance(values,(list,tuple)) or not values or any(not isinstance(v,str) or not v.strip() for v in values) or len(set(values))!=len(values):
        raise ValueError('Missing or duplicate identifiers')
    return tuple(values)

def plan(profile):
    if type(profile.get('revision')) is not int or profile['revision']<1 or not profile.get('profileId'):
        raise ValueError('Versioned matrix profile required')
    kind=profile.get('kind')
    if kind=='eyebrows':
        brows=_ids(profile['brows']); eyes=_ids(profile['eyes'])
        if set(eyes)!={f'E{i:02}' for i in range(1,12)}:
            raise ValueError('All eleven gaze identifiers required')
        return tuple(product(brows,eyes))
    if kind=='facial-hair':
        mouths=_ids(profile['mouths']); states=_ids(profile['states'])
        if 'shaved' not in states:
            raise ValueError('Shaved state required')
        return tuple(product(mouths,states))
    if kind=='tattoo':
        rows=profile['rows']
        if len(rows)!=4:
            raise ValueError('Four tattoo scenarios required')
        for axis in AXES:
            _ids([row[axis] for row in rows])
        if any('hairBack' in row for row in rows):
            if not all('hairBack' in row for row in rows):
                raise ValueError('Incomplete rear hair matrix declaration')
            _ids([row['hairBack'] for row in rows])
        if set(row['skinDepth'] for row in rows)!={'light','medium','tan','dark'}:
            raise ValueError('Four skin depth classes required')
        return tuple((v,) for v in _ids([row['scenarioId'] for row in rows]))
    if kind=='targeted':
        return tuple((v,) for v in _ids(profile['scenarioIds']))
    raise ValueError('Unknown matrix kind')

def coverage(profile, actual):
    expected=plan(profile)
    actual=tuple(tuple(row) for row in actual)
    if len(actual)!=len(set(actual)) or set(actual)!=set(expected):
        raise ValueError('Incomplete, unexpected or duplicate matrix cases')
    return len(expected)

def require_resources(required, resources, approved):
    for identifier in _ids(required):
        ref=resources.get(identifier)
        if not ref or not isinstance(ref.get('path'),str) or not ref['path'] or not re.fullmatch('[a-f0-9]{64}',ref.get('sha256','')):
            raise ValueError('Missing immutable resource: '+identifier)
        if approved and ref.get('status')!='approved':
            raise ValueError('Approved resource required: '+identifier)

def rule_report(checks):
    result={r:{'status':'NOT_RUN'} for r in RULES}
    for rule,check in checks.items():
        if rule not in result or check.get('status') not in STATUSES:
            raise ValueError('Unknown rule or status')
        status=check['status']
        if status in ('PASS','FAIL') and not re.fullmatch('[a-f0-9]{64}',check.get('evidenceSha256','')):
            raise ValueError('Executed check requires evidence hash')
        if status in ('BLOCKED','NOT_APPLICABLE') and not check.get('reason'):
            raise ValueError('Status requires justification')
        result[rule]=dict(check)
    return result

def validate_production_matrix(resolved, scenarios):
    """Optional explicit matrix contract for production; legacy candidates remain uncertified."""
    profile=resolved['profiles']['scenario'].get('matrix')
    if profile is None:
        return {'coverageStatus':'NOT_RUN','compatibilityStatus':'NOT_RUN'}
    category=resolved['component']['categoryId']
    mandatory={'tattoo':'tattoo','eyebrows':'eyebrows','beard':'facial-hair','mustache':'facial-hair','sideburns':'facial-hair'}
    if category in mandatory and profile.get('kind')!=mandatory[category]:
        raise ValueError('Wrong matrix kind for category')
    count=coverage(profile,[s['matrixCase'] for s in scenarios])
    if profile['kind']=='tattoo':
        rows={r['scenarioId']:r for r in profile['rows']}
        for scenario in scenarios:
            row=rows[scenario['matrixCase'][0]]
            variation=scenario.get('variation',{})
            if scenario['scenarioId']!=row['scenarioId'] or any(variation.get(k)!=row.get(k) for k in (*AXES,'skinDepth','hairBack')):
                raise ValueError('Scenario variation mismatch')
    return {'coverageStatus':'PASS','plannedCases':count,'compatibilityStatus':'PENDING_HUMAN',
            'profileId':profile['profileId'],'revision':profile['revision']}
