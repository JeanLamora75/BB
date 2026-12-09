"""Optional Chromium qualification; no dependency added to the World Lab runtime.
Run from a complete clone after tsc. Default: verified real pilot; --fixture uses
only the existing repository unit-test fixture and never claims real-pilot coverage.
Requires Python Playwright and a local Chromium executable.
"""
import argparse
import base64
import json
from functools import lru_cache
from pathlib import Path
import re
import subprocess
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[3]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--fixture', action='store_true')
parser.add_argument('--chromium', default='/usr/bin/chromium')
parser.add_argument('--screenshots', type=Path, help='Optional local evidence directory')
args = parser.parse_args()
if args.fixture:
    source = (root / 'tests/world-repository.test.mjs').read_text(encoding='utf-8')
    script = source[source.index('function fixture()'):source.index('const reject =')] + 'console.log(JSON.stringify(fixture()))'
else:
    script = "import {readPilotSources} from './scripts/world/runtime/read-pilot.mjs'; console.log(JSON.stringify(readPilotSources()))"
pilot = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script], cwd=root, text=True))
regions = sorted(pilot['regions'], key=lambda r: r['regionId'])
region_for = {t: r['regionId'] for r in regions for t in r['territoryIds']}
by_region = {r['regionId']: sorted([d for d in pilot['destinations'] if region_for[d['territoryId']] == r['regionId']], key=lambda d: d['id']) for r in regions}

def data(source):
    return 'data:text/javascript;base64,' + base64.b64encode(source.encode()).decode()

@lru_cache(None)
def module(path):
    p = Path(path)
    source = p.read_text(encoding='utf-8')
    def replace(match):
        target = match.group(2)
        url = data('export const pilotSchema=1;export const pilot=' + json.dumps(pilot, ensure_ascii=False) + ';') if target.endswith('/pilot.mjs') else module(str((p.parent / target).resolve()))
        return match.group(1) + "'" + url + "'"
    return data(re.sub(r"(from\s+|import\()'([^']+)'", replace, source))

html = (root / 'lab/world/index.html').read_text(encoding='utf-8').replace('<html lang="fr">','<html lang="fr" data-diagnostic="true">').replace('<link rel="stylesheet" href="./style.css">', '<style>' + (root / 'lab/world/style.css').read_text(encoding='utf-8') + '</style>').replace('<script type="module" src="./app.mjs"></script>', '')
entry = module(str(root / 'lab/world/app.mjs'))

def select_key(page, key):
    target = page.locator('[data-focus-key=' + json.dumps(key) + ']')
    target.focus()
    page.keyboard.press('Enter')

def snapshot(page, name):
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(args.screenshots / name), full_page=True)

def full_scenario(page, scenario, open_count):
    page.locator('#scenario').select_option(scenario)
    assert page.locator('#geometry path').count() == 222
    assert page.locator('#geometry [data-region]').count() == 12
    assert page.locator('#geometry .region-open').count() == open_count
    first = next((d for r in regions[:open_count] for d in by_region[r['regionId']]), None)
    consulted = challenged = empty = 0
    for n, r in enumerate(regions):
        rid = r['regionId']
        select_key(page, 'region:' + rid)
        if n >= open_count:
            assert 'Région verrouillée' in page.locator('#status').inner_text()
            assert page.locator('#panel-title').inner_text() == 'Monde'
            continue
        assert page.locator('#panel-title').inner_text() == r['name']
        expected_surfaces = sum(len(t['surfaceIds']) for t in pilot['territories'] if t['id'] in r['territoryIds'])
        assert page.locator('#geometry path').count() == expected_surfaces
        assert page.locator('#panel-body [data-focus-key^="destination:"]').count() == len(by_region[rid])
        if not by_region[rid]:
            assert 'Aucune destination pilote' in page.locator('#panel-body').inner_text()
            empty += 1
        for d in by_region[rid]:
            key = 'destination:' + d['id']
            select_key(page, key)
            if scenario == 'S07' and first and d['id'] == first['id']:
                assert 'Destination verrouillée' in page.locator('#status').inner_text()
                continue
            consulted += 1
            assert page.locator('#panel-title').inner_text() == d['americanName']
            if scenario == 'S09' and first and d['id'] == first['id']:
                assert 'Aucune équipe disponible' in page.locator('#panel-body').inner_text()
                assert page.locator('#panel-body button').count() == 0
            else:
                team = 'team:SIM-' + d['id'] + '-A'
                assert page.locator('#panel-body button').count() == 2
                select_key(page, team)
                assert 'Défi simulé accepté' in page.locator('#panel-body').inner_text()
                challenged += 1
                page.locator('#back').click()
                assert page.evaluate('document.activeElement.dataset.focusKey') == team
            page.locator('#back').click()
            assert page.evaluate('document.activeElement.dataset.focusKey') == key
        page.locator('#back').click()
        assert page.evaluate('document.activeElement.dataset.focusKey') == 'region:' + rid
    return consulted, challenged, empty

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=args.chromium, headless=True, args=['--no-sandbox'])
    results = []
    for w, h in [(360, 640), (1280, 720)]:
        page = browser.new_page(viewport={'width': w, 'height': h}, has_touch=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_content(html)
        page.add_script_tag(type='module', content='import ' + json.dumps(entry) + ';')
        page.locator('[data-focus-key="region:R01"]').wait_for(timeout=15000)
        assert page.locator('#mode').input_value() == 'player'
        snapshot(page, f'{w}-world.png')
        page.locator('#mode').select_option('lab')
        for scenario, count in [('S01',1),('S03',6),('S05',12),('S07',1),('S09',1)]:
            a, b, empty = full_scenario(page, scenario, count)
            results.append({'viewport':[w,h], 'scenario':scenario,'consulted':a,'challenges':b,'empty_region_visits':empty})
        page.locator('#scenario').select_option('S05')
        select_key(page, 'region:R01')
        snapshot(page, f'{w}-region.png')
        # Preserve DOM identities during camera changes.
        page.locator('#map').scroll_into_view_if_needed()
        page.evaluate("window.testPath=document.querySelector('#geometry path')")
        page.locator('[data-camera="in"]').click()
        assert page.evaluate("window.testPath===document.querySelector('#geometry path')")
        page.locator('[data-camera="fit"]').click()
        page.locator('#map').scroll_into_view_if_needed()
        # All visible map targets have complete 44 CSS px circles.
        for marker in page.locator('.marker:not([hidden])').all():
            box = marker.bounding_box(); assert box and box['width'] >= 44 and box['height'] >= 44
        # Mouse drag from a visible marker must not open a destination or group.
        marker = page.locator('.marker:not([hidden])').first
        if marker.count():
            marker.scroll_into_view_if_needed(); m = marker.bounding_box()
            x, y = m['x']+m['width']/2, m['y']+m['height']/2
            page.mouse.move(x,y); page.mouse.down(); page.mouse.move(x+18,y+12,steps=4); page.mouse.up()
            assert page.locator('#panel-title').inner_text() == regions[0]['name']
            assert page.locator('#panel-body [data-focus-key^="destination:"]').count() == len(by_region['R01'])
        # Real Chromium touch events via CDP: spread and release without selection.
        page.locator('#map').scroll_into_view_if_needed(); box = page.locator('#map').bounding_box()
        x,y = int(box['x']+box['width']/2), int(box['y']+box['height']/2)
        client = page.context.new_cdp_session(page)
        def touch(kind, points):
            client.send('Input.dispatchTouchEvent', {'type':kind,'touchPoints':[{'x':a,'y':b,'id':i} for i,a,b in points]})
        before = float(page.locator('#zoom').inner_text().lstrip('×'))
        touch('touchStart',[(1,x-20,y),(2,x+20,y)])
        touch('touchMove',[(1,x-40,y),(2,x+40,y)])
        touch('touchEnd',[])
        assert float(page.locator('#zoom').inner_text().lstrip('×')) > before
        assert page.locator('#panel-title').inner_text() == regions[0]['name']
        assert page.locator('#panel-body [data-focus-key^="destination:"]').count() == len(by_region['R01'])
        assert page.evaluate("window.testPath===document.querySelector('#geometry path')")
        # Resolve groups without losing their contextual list on return.
        page.locator('[data-camera="fit"]').click()
        found_list = False
        for rid in (['R10'] if not args.fixture else [r['regionId'] for r in regions]):
            page.locator('#scenario').select_option('S05')
            # Re-selecting the same option may not dispatch change, so reset explicitly.
            page.locator('#reset').click()
            select_key(page, 'region:' + rid)
            if not args.fixture:
                # Exact membership comes from the stable group identity.
                group = page.locator('[data-item*="BB-D0043"][data-item*="BB-D0044"]:not([hidden])')
            else:
                group = page.locator('[data-item]:not([hidden])').filter(has_text=re.compile(r'^\d+$'))
            for i in range(group.count()):
                button = group.nth(i)
                if not button.is_visible(): continue
                identity = button.get_attribute('data-item')
                button.focus(); page.keyboard.press('Enter')
                if page.locator('[data-focus-key="group:all"]').count():
                    members = json.loads(identity)[1:]
                    count = page.locator('#panel-body [data-focus-key^="destination:"]').count()
                    assert count == len(members)
                    select_key(page, 'destination:' + members[0])
                    assert page.locator('#panel-body [data-focus-key^="team:"]').count() == 2
                    page.locator('#back').click()
                    assert page.locator('[data-focus-key="group:all"]').count() == 1
                    assert page.locator('#panel-body [data-focus-key^="destination:"]').count() == count
                    page.locator('#back').click()
                    assert page.locator('[data-focus-key="group:all"]').count() == 0
                    assert page.locator('#panel-title').inner_text() == next(r['name'] for r in regions if r['regionId'] == rid)
                    found_list = True
                    break
                else:
                    # A useful targeted zoom is also a valid resolution.
                    assert page.locator('#panel-title').inner_text() == next(r['name'] for r in regions if r['regionId'] == rid)
                    break
            if found_list: break
        if not args.fixture and w == 360: assert found_list, 'Expected a group list at the reference size'
        results.append({'viewport':[w,h], 'group_list_return': 'PASS' if found_list else 'NOT_EXERCISED'})
        assert not errors, errors
        page.close()
    if args.fixture:
        # Stress the fallback in a constrained test map without changing the existing corpus.
        page = browser.new_page(viewport={'width':360,'height':640})
        page.set_content(html)
        page.add_style_tag(content='#map { height: 110px !important; min-height: 0 !important; }')
        page.add_script_tag(type='module', content='import ' + json.dumps(entry) + ';')
        page.locator('[data-focus-key="region:R01"]').wait_for()
        page.locator('#mode').select_option('lab'); page.locator('#scenario').select_option('S05')
        select_key(page, 'region:R01')
        group = page.locator('[data-item]:not([hidden])').filter(has_text=re.compile(r'^\d+$')).first
        members = json.loads(group.get_attribute('data-item'))[1:]
        group.focus(); page.keyboard.press('Enter')
        assert page.locator('[data-focus-key="group:all"]').count() == 1
        select_key(page, 'destination:' + members[0])
        page.locator('#back').click()
        assert page.locator('[data-focus-key="group:all"]').count() == 1
        assert page.locator('#panel-body [data-focus-key^="destination:"]').count() == len(members)
        page.locator('#back').click()
        assert page.locator('[data-focus-key="group:all"]').count() == 0
        assert page.locator('#panel-title').inner_text() == regions[0]['name']
        results.append({'map_height':110, 'group_list_return':'PASS'})
        page.close()
    browser.close()
    print(json.dumps({'corpus':'fixture existante' if args.fixture else 'pilote vérifié', 'results':results,'gestures_and_reuse':'PASS','errors':0}, ensure_ascii=False))
