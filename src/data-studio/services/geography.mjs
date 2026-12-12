const geography=Object.freeze(['regions','territories','destinations']);
export const isGeography=t=>geography.includes(t);
export function validCode(table,id){
 if(typeof id!=='string')return false;
 if(table==='regions')return /^R[0-9]{2,6}$/.test(id);
 if(table==='territories')return /^[A-Z][A-Z0-9]{1,15}(?:-[A-Z0-9]{1,15})?$/.test(id);
 if(table==='destinations')return /^BB-D[0-9]{4,10}$/.test(id);
 return /^[a-z][a-z0-9_]{0,79}$/.test(id);
}
export function validGeographyKey(table,key){
 return typeof key==='string'&&key.startsWith(table+'.')&&key.split('.').every(p=>/^[a-z][a-z0-9_]{0,79}$/.test(p)&&!['constructor','prototype','__proto__'].includes(p));
}
export async function assertCapital(db,record){
 if(record.capital_destination_id==null)return;
 const {rows}=await db.query('SELECT territory_id FROM public.destinations WHERE id=$1',[record.capital_destination_id]);
 if(rows[0]?.territory_id!==record.code)throw Object.assign(Error('La capitale doit appartenir au territoire'),{status:400});
}
export async function listDatabaseDestinations(db){
 const {rows}=await db.query('SELECT id,american_name AS label,territory_id AS "territoryId",category,name_key FROM public.destinations ORDER BY id');
 return rows;
}
