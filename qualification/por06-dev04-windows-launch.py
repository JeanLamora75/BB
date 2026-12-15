"""Exercise the actual batch launcher in a fresh Windows pseudo-console.
CI explicitly consents to the real local portable downloads; never run on user data.
"""
import os,re,time,threading,queue,urllib.request,sys
sys.stdout.reconfigure(encoding='utf-8',errors='backslashreplace')
from winpty import PtyProcess
assert os.environ.get("GITHUB_ACTIONS")=="true"
p=PtyProcess.spawn(["cmd.exe","/d","/c","Test-BB-Data-Studio.bat"])
out=queue.Queue()
def read():
    while p.isalive():
        try: out.put(p.read())
        except EOFError: break
threading.Thread(target=read,daemon=True).start()
prompts=["Installer les dependances Node.js verrouillees du projet","Autoriser le telechargement et execution du runtime portable","Activer les essais de portraits candidats","Telecharger PostgreSQL depuis EnterpriseDB"]
answered=set()
buffer=""
opened=False
deadline=time.monotonic()+1200
try:
    while time.monotonic()<deadline:
        try: chunk=out.get(timeout=1)
        except queue.Empty:
            if not p.isalive():break
            continue
        print(chunk,end="",flush=True)
        buffer+=re.sub(r"\x1b\[[0-?]*[ -/]*[@-~]","",chunk)
        for prompt in prompts:
            if prompt in buffer and prompt not in answered:
                answered.add(prompt)
                p.write("o\r")
        if not opened:
            match=re.search(r"BB Data Studio : (http://127\.0\.0\.1:\d+/)",buffer)
            if match:
                with urllib.request.urlopen(match.group(1),timeout=10) as response:
                    assert response.status==200
                opened=True
        if opened and "Entree pour terminer cette session." in buffer:
            p.write("\r")
            break
        if "[BB] Echec a l etape" in buffer:
            # Keep draining the remaining diagnostic lines before terminating the harness.
            end=time.monotonic()+10
            while time.monotonic()<end:
                try:
                    detail=out.get(timeout=1)
                    print(detail,end="",flush=True)
                    buffer+=detail
                except queue.Empty:
                    if not p.isalive():break
            raise RuntimeError("Interactive launcher reported failure; see complete diagnostic above")
    assert opened and prompts[2] in answered,"No confirmed experimental session"
    end=time.monotonic()+120
    while p.isalive() and time.monotonic()<end:
        try:
            chunk=out.get(timeout=1)
            print(chunk,end="",flush=True)
            buffer+=chunk
        except queue.Empty:pass
    assert not p.isalive(),"Launcher did not stop"
    assert "BB : stopped" in buffer or "BB : detached" in buffer
    print("PASS P04 Windows actual interactive batch, local HTTP and session termination")
finally:
    if p.isalive():p.terminate(force=True)
