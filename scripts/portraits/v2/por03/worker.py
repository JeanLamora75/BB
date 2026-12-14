"""One persistent spawned Python renderer per Node-managed slot."""
import json
import multiprocessing as mp
import sys
from pathlib import Path
from .composer import Composer, Rejected

def serve(root):
    composer = Composer(root)
    for line in sys.stdin:
        request = None
        try:
            request = json.loads(line)
            result = composer.compose(request)
        except Rejected as exc:
            result = {"ok":False,"diagnostics":exc.diagnostics}
        except Exception as exc:
            result = {"ok":False,"diagnostics":[{"code":"COMPOSITION_FAILED","detail":str(exc)}]}
        result["id"] = request.get("id") if isinstance(request,dict) else None
        print(json.dumps(result,separators=(",",":")),flush=True)

def child(root, connection):
    composer = Composer(root)
    while True:
        try:
            request = connection.recv()
        except EOFError:
            break
        if request is None:
            break
        try:
            result = composer.compose(request)
        except Rejected as exc:
            result = {"ok":False,"diagnostics":exc.diagnostics}
        except Exception as exc:
            result = {"ok":False,"diagnostics":[{"code":"COMPOSITION_FAILED","detail":str(exc)}]}
        result["id"] = request.get("id")
        connection.send(result)
    connection.close()

def main():
    ctx = mp.get_context("spawn")
    parent, endpoint = ctx.Pipe()
    worker = ctx.Process(target=child,args=(str(Path.cwd()),endpoint),daemon=True)
    worker.start()
    endpoint.close()
    try:
        for line in sys.stdin:
            request = json.loads(line)
            parent.send(request)
            while not parent.poll(.1):
                if not worker.is_alive():
                    raise RuntimeError("WORKER_EXIT")
            print(json.dumps(parent.recv(),separators=(",",":")),flush=True)
    finally:
        parent.close()
        if worker.is_alive():
            worker.terminate()
        worker.join(timeout=5)

if __name__ == "__main__":
    mp.freeze_support()
    main()
