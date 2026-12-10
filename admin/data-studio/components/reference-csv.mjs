const encode=v=>{const s=String(v??'');return /[;"\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;};
export function encodeReferenceCsv(fields,rows){
 const cols=['code',...Object.keys(fields)];
 return '\uFEFF'+[cols.join(';'),...rows.filter(r=>!r.archived).map(r=>cols.map(k=>encode(fields[k]?.kind==='scalar'?JSON.stringify(r[k]):r[k])).join(';'))].join('\r\n')+'\r\n';
}
