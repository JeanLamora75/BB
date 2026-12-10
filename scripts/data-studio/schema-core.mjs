export const businessTables=Object.freeze(["triggers","conditions","resolutions","outcomes","effects","outcome_effects","events","sponsors","objectives","objective_rewards","items"]);
export const qualificationTables=Object.freeze(["sim_teams","sim_characters","sim_inventory","sim_item_instances","sim_matches","sim_match_facts","sim_event_occurrences","sim_notifications","active_effects","active_objectives","sim_objective_contributions"]);
export const tableNames=Object.freeze([...businessTables,...qualificationTables]);
export function tablesFor(database){
  if(database==='bb')return businessTables;
  if(database==='bb_test')return tableNames;
  throw Error('BB-SCHEMA: cible interdite');
}
// Caller has verified cluster identity and holds transaction advisory lock.
export async function removeEmptyQualificationTables(client){
  const {rows}=await client.query("SELECT c.relname AS name,c.relkind AS kind,pg_get_userbyid(c.relowner) AS owner FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname=ANY($1::text[])",[qualificationTables]);
  if(rows.some(r=>r.kind!=='r'||r.owner!=='bb_owner'||!qualificationTables.includes(r.name)))throw Error('BB-SCHEMA: structure de qualification inattendue');
  const present=qualificationTables.filter(n=>rows.some(r=>r.name===n));
  if(!present.length)return 0;
  const names=present.map(n=>'public.'+n).join(', ');
  await client.query("SET LOCAL lock_timeout='5s'");
  await client.query('LOCK TABLE '+names+' IN ACCESS EXCLUSIVE MODE');
  for(const name of present){
    const {rows}=await client.query('SELECT EXISTS (SELECT 1 FROM public.'+name+') AS occupied');
    if(rows[0]?.occupied!==false)throw Error('BB-SCHEMA: donnees de simulation presentes dans bb');
  }
  // RESTRICT: refuse dependencies outside this explicitly listed group.
  await client.query('DROP TABLE '+names+' RESTRICT');
  return present.length;
}
export async function applySchema(client, sql, database, role, clusterId, qualificationSql='') {
  if (!((database==='bb'&&role==='bb_app')||(database==='bb_test'&&role==='bb_test'))) throw Error('BB-SCHEMA: cible interdite');
  const {rows}=await client.query("SELECT current_database() AS database, current_user AS role, btrim(pg_read_file('.bb-cluster-id'),chr(10)||chr(13)||chr(32)||chr(9)) AS id");
  if(rows[0]?.database!==database||rows[0]?.role!=='bb_owner'||rows[0]?.id!==clusterId)throw Error('BB-SCHEMA: identite incorrecte');
  if(database==='bb_test'&&!qualificationSql.trim())throw Error('BB-SCHEMA: qualification SQL absent');
  await client.query('BEGIN');
  try {
    await client.query('SELECT pg_advisory_xact_lock(55433, 5)');
    const removed=database==='bb'?await removeEmptyQualificationTables(client):0;
    await client.query(sql);
    if(database==='bb_test')await client.query(qualificationSql);
    const expected=tablesFor(database);
    const names=expected.map(n=>'public.'+n).join(', ');
    await client.query('GRANT USAGE ON SCHEMA public TO '+role);
    await client.query('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE '+names+' TO '+role);
    if(database==='bb_test'){
      const {rows:seq}=await client.query("SELECT pg_get_serial_sequence('public.'||n,'id') AS name FROM unnest($1::text[]) AS t(n) WHERE n = ANY($2::text[])",[expected,["sim_teams","sim_characters","sim_item_instances","sim_matches","sim_match_facts","sim_event_occurrences","sim_notifications","active_effects","active_objectives"]]);
      if(seq.length!==9)throw Error('BB-SCHEMA: sequences manquantes');
      for(const s of seq){if(!/^public\.[a-z_]+_id_seq$/.test(s.name??''))throw Error('BB-SCHEMA: sequence inattendue');await client.query('GRANT USAGE, SELECT ON SEQUENCE '+s.name+' TO '+role);}
    }
    const {rows:actual}=await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'");
    const present=actual.map(r=>r.table_name);
    if(expected.some(n=>!present.includes(n))||(database==='bb'&&qualificationTables.some(n=>present.includes(n))))throw Error('BB-SCHEMA: inventaire incorrect');
    await client.query('COMMIT');
    return removed;
  }catch(e){await client.query('ROLLBACK');throw e;}
}
