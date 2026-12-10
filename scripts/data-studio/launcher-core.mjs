export async function launch(adapter) {
  const state = await adapter.inspect();
  if (state.blocked) throw Error(state.code);
  if (state.binaries === 'missing') {
    const consent = state.archive === 'missing' ? await adapter.consent() : false;
    if (state.archive === 'missing' && consent !== true) return 'cancelled';
    if (adapter.cancelled()) return 'cancelled';
    await adapter.prepareBinaries({consent});
  }
  if (adapter.cancelled()) return 'cancelled';
  await adapter.prepareCluster();
  if (adapter.cancelled()) return 'cancelled';
  const runtime = adapter.runtime();
  const session = await runtime.start();
  try { await adapter.wait(session); }
  finally { if (session.owned === true) await runtime.stop(); }
  return session.owned ? 'stopped' : 'detached';
}
