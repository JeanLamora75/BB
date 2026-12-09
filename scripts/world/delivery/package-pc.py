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
        target=Path(tmp)/'payload'
        target.mkdir()
        for rel in ('lab/world','dist/world'):
            shutil.copytree(ROOT/rel,target/rel,ignore=shutil.ignore_patterns('README.md','*.map','run','artwork.mjs'))
        for rel in ('scripts/world/runtime/serve-pc.mjs','Test-BB-World-Lab-Portable.bat'):
            dest=target/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/rel,dest)
        (target/'docs/world').mkdir(parents=True)
        guide=f"""# BB World Lab — édition de test PC

Distribution de test compatible avec la racine BB, commit {commit}. Runtime qualifié jusqu'au commit aa5a16cd43e29d39a58484819fed5794bf7d02da. Aucun moteur sportif réel, aucune progression persistante.\n\nNouveautés : cadrage décoratif complet au recentrage, cache WebP persistant vérifié, repli sans cadre, protection contre les demandes obsolètes et diagnostics. R3 conserve le fond régional pendant la consultation d'une destination et le défi, délègue les événements du panneau et retire explicitement les sources des images libérées. Fermer l'ancien serveur World Lab avant extraction. Ne pas remplacer les fichiers partagés de BB.

## Démarrage Windows
1. Extraire entièrement le ZIP à la racine du dossier BB (ou dans un dossier de test vide). Aucun fichier partagé de main n'est fourni.
2. Prérequis : Node.js 22 ou plus récent (https://nodejs.org/), et un navigateur moderne.
3. Double-cliquer sur Test-BB-World-Lab-Portable.bat. Autoriser uniquement le serveur local si nécessaire.
4. Si le navigateur ne s'ouvre pas, ouvrir http://127.0.0.1:3008/lab/world/index.html.
5. Pour arrêter, fermer la fenêtre de commande ou faire Ctrl+C.

Aucun npm install, Python, compte GitHub ou connexion réseau nécessaire pendant le test (si Node est installé).
Si le port est occupé, ouvrir un terminal dans ce dossier et exécuter :
node scripts/world/runtime/serve-pc.mjs 3009
Puis ouvrir http://127.0.0.1:3009/lab/world/index.html.

## Recette
- Joueur / Début : sélectionner Pacifique puis une destination ; tester une région verrouillée.
- Laboratoire / Intégral : visiter les 12 régions, dont les 3 sans destination ; vérifier Alaska et Hawaï.
- Zoom, déplacement, regroupement, retour, clavier, sélection d'une équipe et défi simulé.
- Comparer Économique / Standard / HD ; cadre facultatif (affichage complet au fit lorsque le budget mémoire le permet).
- Laboratoire / Destination verrouillée puis Sans équipe : vérifier les informations, sans contourner les règles.
- Noter les anomalies avec région, profil, zoom, scénario et capture.

- Recharger la page en ligne, revisiter une région et vérifier le cache ; le démarrage complet hors ligne n'est pas garanti.\n- En cas d'anomalie, ouvrir la console du navigateur et saisir bbWorldDiagnostics() pour joindre les diagnostics.\n\nRéserves : qualification tactile/accessibilité exhaustive, objectifs P95 et fluidité respectés sur Chromium émulé (50 destinations), confirmation longue Q31 sans biais de mesure en cours, mémoire GPU réelle, protection multi-onglets et transitions de version. Ceci n'est pas une release finale.
"""
        (target/'docs/world/TEST-PC.md').write_text(guide,encoding='utf-8')
        boot=json.loads((target/'lab/world/assets/manifest.json').read_text())
        require(len(boot['assets'])==92,'Unexpected asset count')
        for a in boot['assets'].values():
            p=target/'lab/world/assets'/a['path']
            require(p.stat().st_size==a['bytes'] and sha(p)==a['sha256'],'Resource mismatch')
        require(not any((target/p).exists() for p in ('_bmad-output','package.json','scripts/bb-lab-server.mjs','lab/world/assets/run','lab/world/artwork.mjs')),'Unexpected shared or obsolete path')
        require(sum(1 for p in (target/'lab/world/assets/maps').rglob('*.webp'))==80,'Map/frame inventory')
        require(sum(1 for p in (target/'lab/world/assets/markers').rglob('*.webp'))==12,'Marker inventory')
        files=sorted(p for p in target.rglob('*') if p.is_file())
        # Strict overlay allowlist, no shared file and no alternate root.
        allowed={'Test-BB-World-Lab-Portable.bat','scripts/world/runtime/serve-pc.mjs','docs/world/TEST-PC.md'}
        for f in files:
            n=f.relative_to(target).as_posix()
            require(n in allowed or n.startswith(('lab/world/','dist/world/')),'Forbidden overlay path '+n)
        require((target/'lab/world/asset-loader.mjs').is_file() and (target/'lab/world/assets/geometry/pilot.mjs').is_file(),'D93 loader or geometry absent')
        (target/'docs/world/PC-SHA256SUMS.txt').write_text(''.join(sha(p)+'  '+p.relative_to(target).as_posix()+'\n' for p in files))
        archive=out/'BB-World-Lab-PC-D93-R3.zip'
        with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
            for p in sorted(target.rglob('*')):
                if p.is_file():z.write(p,p.relative_to(target).as_posix())
        with zipfile.ZipFile(archive) as z:
            require(z.testzip() is None,'ZIP CRC error')
            z.extractall(Path(tmp)/'recheck')
        copy=Path(tmp)/'recheck'
        for line in (copy/'docs/world/PC-SHA256SUMS.txt').read_text().splitlines():
            h,n=line.split('  ',1);require(sha(copy/n)==h,'ZIP roundtrip mismatch')
        evidence={'commit':commit,'file':archive.name,'bytes':archive.stat().st_size,'sha256':sha(archive),'files':len(files)+1,'webp':92,'nodePrerequisite':'>=22','status':'packaged-candidate'}
        (out/'package-evidence.json').write_text(json.dumps(evidence,indent=2)+'\n')
        print(json.dumps(evidence,indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--output',type=Path,required=True);main(a.parse_args().output)
