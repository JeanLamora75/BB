export const tableNames = Object.freeze(["triggers","conditions","resolutions","outcomes","effects","outcome_effects","events","sponsors","objectives","objective_rewards","sim_teams","sim_characters","items","sim_inventory","sim_item_instances","sim_matches","sim_match_facts","sim_event_occurrences","sim_notifications","active_effects","active_objectives","sim_objective_contributions"]);
export async function applySchema(client, sql, database, role, clusterId) {
  if (!((database==='bb'&&role==='bb_app')||(database==='bb_test'&&role==='bb_test'))) throw Error('BB-SCHEMA: cible interdite');
  const {rows}=await client.query("SELECT current_database() AS database, current_user AS role, btrim(pg_read_file('.bb-cluster-id'),chr(10)||chr(13)||chr(32)||chr(9)) AS id");
  if(rows[0]?.database!==database||rows[0]?.role!=='bb_owner'||rows[0]?.id!==clusterId)throw Error('BB-SCHEMA: identite incorrecte');
  await client.query('BEGIN');
  try {
    await client.query('SELECT pg_advisory_xact_lock(55433, 5)');
    await client.query(sql);
    const names=tableNames.map(n=>'public.'+n).join(', ');
    await client.query('GRANT USAGE ON SCHEMA public TO '+role);
    await client.query('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE '+names+' TO '+role);
    const {rows:seq}=await client.query("SELECT pg_get_serial_sequence('public.'||n,'id') AS name FROM unnest($1::text[]) AS t(n) WHERE n = ANY($2::text[])",[tableNames,["sim_teams","sim_characters","sim_item_instances","sim_matches","sim_match_facts","sim_event_occurrences","sim_notifications","active_effects","active_objectives"]]);
    for(const s of seq){if(!/^public\.[a-z_]+_id_seq$/.test(s.name??''))throw Error('BB-SCHEMA: sequence inattendue');await client.query('GRANT USAGE, SELECT ON SEQUENCE '+s.name+' TO '+role);}
    await client.query('COMMIT');
  }catch(e){await client.query('ROLLBACK');throw e;}
}
