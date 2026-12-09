"""ICO02 V1: independent editable SVG icons and deterministic PNG exports."""
from pathlib import Path
import argparse
import cairosvg
from PIL import Image
from io import BytesIO

STROKE = '#281c15'
GOLD = '#d1ae73'
IVORY = '#fff0cc'
ICONS = {
    'accessible': f'''<circle cx="24" cy="24" r="20" fill="#364b35" stroke="{STROKE}" stroke-width="3"/><circle cx="24" cy="24" r="17.5" fill="none" stroke="{GOLD}" stroke-width="2"/><path d="M14 24l7 7 14-15" fill="none" stroke="{IVORY}" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>''',
    'verrouille': f'''<path d="M11 5h26l7 7v24l-7 7H11l-7-7V12Z" fill="#4b3529" stroke="{STROKE}" stroke-width="3" stroke-linejoin="round"/><path d="M12 8h24l5 5v22l-5 5H12l-5-5V13Z" fill="none" stroke="{GOLD}" stroke-width="2"/><path d="M17 21v-5a7 7 0 0 1 14 0v5" fill="none" stroke="{IVORY}" stroke-width="3.6" stroke-linecap="round"/><rect x="13" y="20" width="22" height="16" rx="3" fill="{IVORY}"/><path d="M24 25v6" stroke="{STROKE}" stroke-width="3" stroke-linecap="round"/>''',
    'mixte': f'''<path d="M24 2 46 24 24 46 2 24Z" fill="#674820" stroke="{STROKE}" stroke-width="3" stroke-linejoin="round"/><path d="M24 6 42 24 24 42 6 24Z" fill="none" stroke="{GOLD}" stroke-width="2"/><path d="M24 11v26" stroke="{GOLD}" stroke-width="2"/><path d="m10 24 5 5 6-8" fill="none" stroke="{IVORY}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M29 22v-3a4 4 0 0 1 8 0v3" fill="none" stroke="{IVORY}" stroke-width="2.5"/><rect x="27" y="21" width="12" height="10" rx="1.5" fill="{IVORY}"/><path d="M33 24v4" stroke="{STROKE}" stroke-width="2"/>''',
    'selection-overlay': f'''<g fill="none" stroke-linejoin="round"><circle cx="24" cy="24" r="21" stroke="{STROKE}" stroke-width="4"/><circle cx="24" cy="24" r="21" stroke="#ffe0a0" stroke-width="2"/></g><g fill="#ffe0a0" stroke="{STROKE}" stroke-width="1"><path d="M24 0l3.5 5L24 10l-3.5-5Z M48 24l-5 3.5-5-3.5 5-3.5Z M24 48l-3.5-5 3.5-5 3.5 5Z M0 24l5-3.5 5 3.5-5 3.5Z"/></g>''',
}

def produce(root):
    dest=Path(root)/'assets/world/ornaments'; dest.mkdir(parents=True,exist_ok=True)
    for key,body in ICONS.items():
        svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">{body}</svg>\n'
        (dest/f'ICO02-{key}.svg').write_text(svg,encoding='utf-8')
        raw=cairosvg.svg2png(bytestring=svg.encode(),output_width=96,output_height=96)
        im=Image.open(BytesIO(raw)).convert('RGBA')
        im.save(dest/f'ICO02-{key}.png', optimize=True)

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('--root',type=Path,required=True); produce(p.parse_args().root)
