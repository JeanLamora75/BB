from pathlib import Path
import json
BASE=Path('assets/teams/banners')
def load_catalogue(root):return json.loads((Path(root)/BASE/'catalogue.json').read_text(encoding='utf-8'))
def drawings(c):return [d for e in c['emblems'] for d in [e,*e.get('variants',[])]]
def lookup(entries,id):
 for e in entries:
  if e['id'].lower()==id.lower():return e
 raise ValueError(f'Identifiant inconnu : {id}')
