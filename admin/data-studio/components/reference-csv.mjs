const encode=v=>{const s=String(v??'');return /[;"\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;};
export function encodeReferenceCsv(fields,rows){
 const cols=['code',...Object.keys(fields)];
 return '\uFEFF'+[cols.join(';'),...rows.filter(r=>!r.archived).map(r=>cols.map(k=>encode(fields[k]?.kind==='scalar'?JSON.stringify(r[k]):r[k])).join(';'))].join('\r\n')+'\r\n';
}

export function encodeStructuredCsv(columns,rows){
 return '\uFEFF'+[columns.join(';'),...rows.map(r=>columns.map(k=>encode(r[k]!==null&&typeof r[k]==='object'?(r[k] instanceof Date?r[k].toISOString():JSON.stringify(r[k])):r[k])).join(';'))].join('\r\n')+'\r\n';
}

export function decodeStructuredCsv(text){
 const rows=[];let cells=[],value='',quoted=false,closed=false,line=1,start=1;
 text=text.replace(/^\uFEFF/,'');
 const fail=message=>{throw Error('Ligne '+line+' : '+message);};
 const cell=()=>{cells.push(value);value='';closed=false;};
 const row=()=>{cell();if(cells.length!==1||cells[0]!=='')rows.push({line:start,cells});cells=[];};
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){
   if(c==='"'){if(text[i+1]==='"'){value+='"';i++;}else{quoted=false;closed=true;}}
   else{value+=c;if(c==='\n'||c==='\r'&&text[i+1]!=='\n')line++;}
   continue;
  }
  if(c===';'){cell();continue;}
  if(c==='\r'||c==='\n'){row();if(c==='\r'&&text[i+1]==='\n')i++;line++;start=line;continue;}
  if(closed)fail('Caractère inattendu après un champ entre guillemets');
  if(c==='"'){if(value!=='')fail('Guillemet inattendu');quoted=true;}
  else value+=c;
 }
 if(quoted)fail('Champ entre guillemets non terminé');
 if(value!==''||cells.length||closed)row();
 if(!rows.length)throw Error('Ligne 1 : CSV vide');
 const header=rows.shift();
 if(header.cells.some(c=>!c)||new Set(header.cells).size!==header.cells.length)throw Error('Ligne '+header.line+' : en-tête vide ou dupliqué');
 return {columns:header.cells,rows:rows.map(r=>{
  if(r.cells.length!==header.cells.length)throw Error('Ligne '+r.line+' : nombre de colonnes incorrect');
  return {line:r.line,values:Object.fromEntries(header.cells.map((c,i)=>[c,r.cells[i]]))};
 })};
}
