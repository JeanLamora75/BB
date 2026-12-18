import {existsSync} from 'node:fs';
import {join} from 'node:path';

// On Windows all normal BB entry points use the same local portable Python.
// Never resolve a stale environment variable, a legacy runtime or the PATH.
export function portraitPythonExecutable(root,{platform=process.platform,env=process.env}={}){
 return platform==='win32'?join(root,'python','python.exe'):env.BB_PORTRAIT_PYTHON||'python3';
}
export function selectPortraitPython(root,{platform=process.platform,env=process.env,exists=existsSync}={}){
 const python=portraitPythonExecutable(root,{platform,env});
 return platform==='win32'&&!exists(python)?null:python;
}
