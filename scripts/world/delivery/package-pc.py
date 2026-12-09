"""Produce a minimal relocatable PC test ZIP from the compiled World Lab, no art re-encoding."""
import argparse, hashlib,json,shutil,subprocess,tempfile,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def require(ok,msg):
    if not ok:raise ValueError(msg)
def main(out):
    out.mkdir(parents=True,exist_ok=True)
    commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
    with tempfile.TemporaryDirectory() as tmp:
        target=Path(tmp)/'BB-World-Lab'
        target.mkdir()
        for rel in ('lab/world','dist/world'):
            shutil.copytree(ROOT/rel,target/rel,ignore=shutil.ignore_patterns('README.md','*.map'))
        (target/'scripts').mkdir()
        # The test edition opens its own page, not the unrelated Simulation Lab.
        server=(ROOT/'scripts/bb-lab-server.mjs').read_text()
        # Redirect instead of rewriting: relative ESM/CSS URLs must resolve below /lab/world/.
        original="if(p==='/')p='/lab/index.html';"
        require(original in server,'Unexpected server entry point')
        server=server.replace(original,"if(p==='/'){res.writeHead(302,{'Location':'/lab/world/index.html','Cache-Control':'no-store'}).end();return;}")
        (target/'scripts/bb-lab-server.mjs').write_text(server,encoding='utf-8')
        (target/'package.json').write_text('{"name":"bb-world-lab-test","private":true,"type":"module"}\n')
        (target/'LANCER-WORLD-LAB.cmd').write_text(
            '@echo off\nsetlocal\ncd /d "%~dp0"\nwhere node >nul 2>nul\nif errorlevel 1 (\n  echo Node.js 22 ou plus recent est necessaire.\n  echo https://nodejs.org/\n  pause\n  exit /b 1\n)\nnode -e "process.exit(Math.min(22,Number(process.versions.node.split(\'.\')[0]))===22?0:1)"\nif errorlevel 1 (\n  echo Mettre Node.js a jour vers la version 22 ou plus recente.\n  pause\n  exit /b 1\n)\necho World Lab - fermer cette fenetre pour arreter le serveur.\nnode scripts/bb-lab-server.mjs 3007 --open\npause\n',encoding='ascii',newline='\r\n')
        guide=f"""# BB World Lab — édition de test PC

Version candidate, commit {commit}. Aucun moteur sportif réel, aucune progression persistante.

## Démarrage Windows
1. Extraire entièrement le ZIP dans un dossier de votre choix.
2. Prérequis : Node.js 22 ou plus récent (https://nodejs.org/), et un navigateur moderne.
3. Double-cliquer sur LANCER-WORLD-LAB.cmd. Autoriser uniquement le serveur local si nécessaire.
4. Si le navigateur ne s'ouvre pas, ouvrir http://127.0.0.1:3007/lab/world/index.html.
5. Pour arrêter, fermer la fenêtre de commande ou faire Ctrl+C.

Aucun npm install, Python, compte GitHub ou connexion réseau nécessaire pendant le test (si Node est installé).
Si le port est occupé, ouvrir un terminal dans ce dossier et exécuter :
node scripts/bb-lab-server.mjs 3008
Puis ouvrir http://127.0.0.1:3008/lab/world/index.html.

## Recette
- Joueur / Début : sélectionner Pacifique puis une destination ; tester une région verrouillée.
- Laboratoire / Intégral : visiter les 12 régions, dont les 3 sans destination ; vérifier Alaska et Hawaï.
- Zoom, déplacement, regroupement, retour, clavier, sélection d'une équipe et défi simulé.
- Comparer Économique / Standard / HD ; cadre facultatif (marges encore rognées au fit).
- Laboratoire / Destination verrouillée puis Sans équipe : vérifier les informations, sans contourner les règles.
- Noter les anomalies avec région, profil, zoom, scénario et capture.

Réserves : cadre décoratif au fit, qualification tactile/accessibilité exhaustive, temps NET02, endurance, mémoire et cache, transitions de version. Ceci n'est pas une release finale.
"""
        (target/'LISEZ-MOI.md').write_text(guide,encoding='utf-8')
        boot=json.loads((target/'lab/world/assets/run/bootstrap.json').read_text())
        require(len(boot['assets'])==92,'Unexpected asset count')
        for a in boot['assets'].values():
            p=target/'lab/world/assets/run'/a['path']
            require(p.stat().st_size==a['bytes'] and sha(p)==a['sha256'],'Resource mismatch')
        require(not (target/'_bmad-output').exists(),'Unexpected archives')
        files=sorted(p for p in target.rglob('*') if p.is_file())
        (target/'SHA256SUMS.txt').write_text(''.join(sha(p)+'  '+p.relative_to(target).as_posix()+'\n' for p in files))
        archive=out/'BB-World-Lab-PC-test.zip'
        with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
            for p in sorted(target.rglob('*')):
                if p.is_file():z.write(p,p.relative_to(target.parent).as_posix())
        with zipfile.ZipFile(archive) as z:
            require(z.testzip() is None,'ZIP CRC error')
            z.extractall(Path(tmp)/'recheck')
        copy=Path(tmp)/'recheck/BB-World-Lab'
        for line in (copy/'SHA256SUMS.txt').read_text().splitlines():
            h,n=line.split('  ',1);require(sha(copy/n)==h,'ZIP roundtrip mismatch')
        evidence={'commit':commit,'file':archive.name,'bytes':archive.stat().st_size,'sha256':sha(archive),'files':len(files)+1,'webp':92,'nodePrerequisite':'>=22','status':'packaged-candidate'}
        (out/'package-evidence.json').write_text(json.dumps(evidence,indent=2)+'\n')
        print(json.dumps(evidence,indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--output',type=Path,required=True);main(a.parse_args().output)
