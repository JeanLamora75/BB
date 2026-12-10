// Fixed identifiers only. Caller holds the bootstrap session advisory lock.
const pairs = [['bb_spike','bb'],['bb_spike_test','bb_test']];
export async function migrateDatabaseNames(client) {
  await client.query('BEGIN');
  try {
    const {rows}=await client.query("SELECT datname AS name, pg_get_userbyid(datdba) AS owner FROM pg_database WHERE datname = ANY($1::text[])",[pairs.flat()]);
    const names=new Map(rows.map(r=>[r.name,r.owner]));
    const pending=[];
    for(const [oldName,newName] of pairs){
      if(names.has(oldName)&&names.has(newName))throw Error('BB-DB: collision de noms');
      if([oldName,newName].some(n=>names.has(n)&&names.get(n)!=='bb_owner'))throw Error('BB-DB: proprietaire incompatible');
      if(names.has(oldName))pending.push([oldName,newName]);
    }
    if(pending.length){
      const {rows:active}=await client.query('SELECT datname FROM pg_stat_activity WHERE datname = ANY($1::text[])',[pending.map(p=>p[0])]);
      if(active.length)throw Error('BB-DB: connexions actives sur les anciennes bases');
      for(const [oldName,newName] of pending)await client.query('ALTER DATABASE '+oldName+' RENAME TO '+newName);
    }
    await client.query('COMMIT');
    return pending.length;
  }catch(e){await client.query('ROLLBACK');throw e;}
}
