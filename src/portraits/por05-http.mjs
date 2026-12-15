import {route} from './por05-contract.mjs';
export function portraitHandler(resolver){
 return async(req,res,url)=>{
  const match=route(url.pathname);
  if(!match)return false;
  let result;
  try{result=req.method==='GET'?await resolver.resolve({...match,params:url.searchParams,request:req,ifNoneMatch:req.headers['if-none-match']}):{http:405,body:{code:'INVALID_REQUEST'},cache:'no-store'};}catch{result={http:500,body:{code:'INTERNAL_ERROR'},cache:'no-store'};}
  const h={'Cache-Control':result.cache,'X-Content-Type-Options':'nosniff'};
  if(result.etag)h.ETag=result.etag;
  if(result.http===429)h['Retry-After']='60';
  if(result.http===405)h.Allow='GET';
  if(result.body?.sourceMode)for(const [name,key] of [['Source','sourceMode'],['Resolved','resolvedMode'],['Status','status'],['Code','code']])if(result.body[key])h['X-BB-Portrait-'+name]=result.body[key];
  if(result.bytes){h['Content-Type']='image/'+result.body.profile.format;h['Content-Length']=result.bytes.length;}
  else if(result.http!==304)h['Content-Type']='application/json; charset=utf-8';
  res.writeHead(result.http,h);res.end(result.http===304?undefined:result.bytes??JSON.stringify(result.body));return true;
 };
}
