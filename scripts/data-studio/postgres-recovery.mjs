// Recovery is deliberately restricted to a confirmed stopped local cluster.
export function residueIdentity(text,expected,canonical){
  const lines=text.split(/\r?\n/),pid=Number(lines[0]),port=Number(lines[3]);
  const data=lines[1]?canonical(lines[1]):null;
  if(!/^[1-9]\d*$/.test(lines[0]??'')||!Number.isSafeInteger(pid)||
     !data||data!==expected.data||
     !/^[1-9]\d*$/.test(lines[2]??'')||!Number.isSafeInteger(Number(lines[2]))||
     !/^\d+$/.test(lines[3]??'')||port!==expected.port||lines[5]!==expected.host)
    throw Error('residual PID identity mismatch');
  return pid;
}
export function samePidSnapshot(a,b){return !!a&&!!b&&a.text===b.text&&a.stamp===b.stamp;}
export async function recoverPostmasterResidue(adapter,expected,canonical){
  const first=await adapter.snapshot();
  const pid=residueIdentity(first.text,expected,canonical);
  async function stopped(){
    for(const [check,verify] of [['SERVER_NOT_STOPPED',()=>adapter.controlStatus().then(s=>s==='stopped')],['PID_STILL_USED_OR_UNCONFIRMED',()=>adapter.processAbsent(pid)],['PORT_BUSY_OR_UNCONFIRMED',()=>adapter.portFree(expected)]]){
      if(await verify()!==true){const error=Error('residual PID safety checks failed');error.bbDiagnostic=check;throw error;}
    }
  }
  await stopped();
  if(!samePidSnapshot(first,await adapter.snapshot()))throw Error('residual PID changed');
  await stopped();
  if(!samePidSnapshot(first,await adapter.snapshot()))throw Error('residual PID changed');
  await adapter.archive(first);
}
