const downloads=new WeakMap();
export function clearCsvDownload(host){
 const old=downloads.get(host);
 if(old){old.urls.revokeObjectURL(old.url);downloads.delete(host);}
 host.replaceChildren();host.hidden=true;
}
export function publishCsvDownload(payload,name,host,{ready='CSV prêt',retry='Télécharger le fichier',doc=globalThis.document,urls=globalThis.URL,BlobType=globalThis.Blob}={}){
 const blob=payload instanceof BlobType?payload:new BlobType([payload],{type:'text/csv;charset=utf-8'});
 if(!blob.size||!/^text\/csv(?:;|$)/i.test(blob.type))throw Error('Réponse CSV invalide ou vide');
 clearCsvDownload(host);
 const url=urls.createObjectURL(blob),notice=doc.createElement('span'),link=doc.createElement('a');
 notice.textContent=ready+' : '+name;link.href=url;link.download=name;link.textContent=retry;link.className='ds-csv-link';
 host.append(notice,link);host.hidden=false;downloads.set(host,{url,urls});
 try{link.click();}catch{} // Keep a usable manual download link even if automatic download is blocked.
 return {name,size:blob.size};
}
