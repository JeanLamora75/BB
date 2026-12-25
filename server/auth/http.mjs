import {resolveMessages} from '../../src/data-studio/services/localization-integration.mjs';
async function localizeTravel(result){
  if(!result)return result;
  const phases=result.presentation?[result.presentation.opening,result.presentation.closing,...(result.presentation.steps??[])]:[];
  const keys=[...new Set([result.eventNameKey,...phases.flatMap(p=>[p?.titleKey,p?.descriptionKey]),...(result.choices??[]).flatMap(c=>[c.name_key,c.description_key])].filter(Boolean))];
  if(!keys.length)return result;
  try{
    const messages=await resolveMessages({language:'fr',messages:keys.map(key=>({key,name:true}))});
    const labels=new Map(keys.map((key,i)=>[key,messages[i].source?messages[i].text:null]));
    return {...result,...(result.presentation?{presentation:{...result.presentation,messages:Object.fromEntries([...labels].filter(([,v])=>v!==null))}}:{}),eventName:labels.get(result.eventNameKey)??null,choices:(result.choices??[]).map(c=>({...c,name:labels.get(c.name_key)??null,description:labels.get(c.description_key)??null}))};
  }catch{return result;}
}
import {createHash as portraitHash} from 'node:crypto';
import { cookie, makeCookie, token, validToken, equal, digest, validPassword, normalizeEmail, hashPassword, verifyPassword, limiter, sessionSeconds } from './security.mjs';

const sessionName='bb_session', csrfName='bb_csrf';
// Native HTML POSTs must retain the origin; no-referrer can serialize it as
// null. Send only the origin, never the path/query (including reset tokens).
const formReferrerPolicy='strict-origin';
const titles={'/login':'Connexion','/register':'Inscription','/forgot-password':'Mot de passe oublié','/reset-password':'Réinitialisation'};
import { publicPage, gamePage } from '../../app/shared/pages.mjs';
const html=(title,body)=>publicPage(title,body,'<nav class="auth-links" aria-label="Autres accès"><a href="/login">Se connecter</a><a href="/register">Créer un compte</a><a href="/forgot-password">Mot de passe oublié</a></nav>',true);
function hidden(name,value) { return `<input type="hidden" name="${name}" value="${value}">`; }
const emailInput='<label>Adresse e-mail <input type="email" name="email" autocomplete="email" required maxlength="254"></label>';
const passwordInput=mode=>`<label>Mot de passe <input type="password" name="password" autocomplete="${mode}" minlength="12" maxlength="128" required></label>`;
const form=(path,csrf,fields,button)=>`<form action="${path}" method="post">${hidden('csrf',csrf)}${fields}<button type="submit">${button}</button></form>`;
const nextPage = session => session.initialized_at ? '/game/office' : '/game/onboarding';
const error = status=>Object.assign(Error('Requête refusée'),{status});
async function fields(req) {
  if (!/^application\/x-www-form-urlencoded(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type']??'')) throw error(415);
  if (Number(req.headers['content-length']??0)>8192) throw error(413);
  const data=[]; let size=0;
  // Do not drain an arbitrarily large request when the limit is reached.
  for await (const chunk of req.iterator({destroyOnReturn:false})) {
    size+=chunk.length;
    if(size>8192) throw error(413);
    data.push(chunk);
  }
  const params=new URLSearchParams(Buffer.concat(data).toString('utf8'));
  const out=Object.create(null);
  for(const [k,v] of params) { if(Object.hasOwn(out,k)) throw error(400); out[k]=v; }
  return out;
}

export function createAuthHandler({store, clubInitialization=null, lineupService=null, trainingService=null, travelRead=null, travelCommand=null, recruitmentRead=null, recruitmentPurchase=null, tavernRead=null, tavernCommand=null, pendingEventRead=null, pendingEventCommand=null, commerceRead=null, commercePurchase=null, mailer=null, secure=false, now=Date.now}={}) {
  const allow = limiter({now});
  const allowIp = limiter({now,keyLimit:20,globalLimit:40});
  const cookieOptions={secure};
  const set=(name,value,age)=>makeCookie(name,value,age,cookieOptions);
  return async function handle(req,res,route,send,origin,serveWorld) {
    const path=route.path;
    const json=(status,data)=>send(req,res,status,JSON.stringify(data),'application/json; charset=utf-8');
    const page=(status,title,body,extra={})=>send(req,res,status,html(title,body),'text/html; charset=utf-8',
      {...extra,'Referrer-Policy':formReferrerPolicy,'Content-Security-Policy':"default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"});
    const formFailure=(status,message)=>{
      const retry=path==='/logout'?'/game':path==='/reset-password'?'/forgot-password':path;
      return page(status,titles[path]??'Déconnexion','<p role="alert">'+message+'</p><a href="'+retry+'">Réessayer</a>');
    };
    const redirect=(to,extra={})=>send(req,res,303,'',undefined,{Location:to,...extra});
    const methodDenied=()=>send(req,res,405,'Méthode non autorisée',undefined,{Allow:path==='/logout'?'POST':isAuthForm?'GET, HEAD, POST':'GET, HEAD'});
    const rawSession=cookie(req,sessionName);
    const getSession=()=>validToken(rawSession)?store.session(digest(rawSession)):null;
    const isAuthForm=Object.hasOwn(titles,path)||path==='/logout';
    if (!isAuthForm && !['private-api','private-page','private-world'].includes(route.kind)) return false;
    if (isAuthForm) {
      if (req.method==='POST') {
        if(req.headers.origin!==origin) return formFailure(403,'Origine de la demande non reconnue. Rechargez le formulaire depuis Roughby.');
        if(!allowIp('ip:'+req.socket.remoteAddress)) throw error(429);
        const data=await fields(req);
        if (!validToken(data.csrf)||!equal(data.csrf,cookie(req,csrfName))) return formFailure(403,'Formulaire expiré ou cookie de sécurité absent. Rechargez le formulaire.');
        if(path==='/logout') {
          if(validToken(rawSession)) await store.revoke(digest(rawSession));
          return redirect('/',{'Set-Cookie':[set(sessionName,'',0),set(csrfName,'',0)]});
        }
        const email=normalizeEmail(data.email);
        if(path!=='/reset-password'&&!email) return formFailure(400,'Saisissez une adresse e-mail valide.');
        if(!allow(path+':'+(email??req.socket.remoteAddress))) throw error(429);
        if(path==='/forgot-password') {
          if(!mailer) return page(503,titles[path],'<p>La récupération par e-mail n’est pas encore configurée.</p>');
          const account=await store.findAccount(email);
          if(account) {
            const reset=token();
            if(await store.createReset(account.id,digest(reset))) {
              // No token or provider error is written to application logs.
              try { await mailer({to:account.email,resetUrl:origin+'/reset-password?token='+reset}); } catch {}
            }
          }
          return page(200,titles[path],'<p>Si un compte correspond, une demande de réinitialisation a été traitée.</p>');
        }
        if(!validPassword(data.password)) return formFailure(400,'Le mot de passe doit comporter entre 12 et 128 caractères (512 octets maximum).');
        if(path==='/register') {
          await store.register(email,await hashPassword(data.password));
          return redirect('/login');
        }
        if(path==='/login') {
          const account=await store.findAccount(email);
          if(!await verifyPassword(data.password,account?.password_hash)) return page(401,titles[path],'<p>Identifiants invalides.</p><a href="/login">Réessayer</a>');
          const session=token();
          if(!await store.createSession(account.id,account.password_hash,digest(session))) return page(401,titles[path],'<p>Identifiants invalides.</p><a href="/login">Réessayer</a>');
          if(validToken(rawSession)) await store.revoke(digest(rawSession));
          return redirect('/game',{'Set-Cookie':[set(sessionName,session,sessionSeconds),set(csrfName,token(),3600)]});
        }
        if(path==='/reset-password') {
          if(!validToken(data.token)) throw error(400);
          const changed=await store.resetPassword(digest(data.token),await hashPassword(data.password));
          if(!changed) return page(400,titles[path],'<p>Lien invalide ou expiré.</p>');
          return redirect('/login',{'Set-Cookie':[set(sessionName,'',0),set(csrfName,'',0)]});
        }
      }
      if(!['GET','HEAD'].includes(req.method)||path==='/logout') return methodDenied();
      const csrf=cookie(req,csrfName);
      const value=validToken(csrf)?csrf:token();
      let content;
      if(path==='/login'||path==='/register') {
        content=form(path,value,emailInput+passwordInput(path==='/login'?'current-password':'new-password'),path==='/login'?'Se connecter':'Créer le compte');
      } else if(path==='/forgot-password') {
        if(!mailer) return page(503,titles[path],'<p>La récupération par e-mail n’est pas encore configurée.</p>');
        content=form(path,value,emailInput,'Demander un lien');
      } else {
        const supplied=new URL(req.url,origin).searchParams.get('token');
        if(!validToken(supplied)) return page(400,titles[path],'<p>Lien invalide ou expiré.</p>');
        content=form(path,value,hidden('token',supplied)+passwordInput('new-password'),'Modifier le mot de passe');
      }
      return page(200,titles[path],content,{'Set-Cookie':set(csrfName,value,3600)});
    }
    const session=await getSession();
    if(route.kind==='private-world') {
      if(!session) return send(req,res,404,'Introuvable');
      if(!session.initialized_at&&!clubInitialization) return json(403,{error:'forbidden'});
      if(!session.initialized_at&&path==='/app/world/index.html'&&req.url!==path+'?founding=1')return json(403,{error:'forbidden'});
      if(!['GET','HEAD'].includes(req.method)) return methodDenied();
      return serveWorld(req,res,route,send,{founding:!session.initialized_at&&!!clubInitialization});
    }
    if(route.kind==='private-api') {
      if(!session) return json(401,{error:'authentication_required'});
      if(path==='/api/events/pending'){
        if(!session.initialized_at)return json(403,{error:'forbidden'});
        if(!pendingEventRead||!pendingEventCommand)return json(503,{error:'Événements interactifs indisponibles'});
        try{
          if(req.method==='GET'){
            const csrf=cookie(req,csrfName),value=validToken(csrf)?csrf:token();
            return send(req,res,200,JSON.stringify({event:await pendingEventRead(session.account_id),csrf:value}),'application/json; charset=utf-8',{'Set-Cookie':set(csrfName,value,3600)});
          }
          if(req.method!=='POST')return methodDenied();
          if(req.headers.origin!==origin)throw error(403);
          const data=await fields(req);
          if(!validToken(data.csrf)||!equal(data.csrf,cookie(req,csrfName)))throw error(403);
          if(!/^\d+$/.test(data.version??''))throw error(400);
          return json(200,await pendingEventCommand({accountId:session.account_id,commandId:data.commandId,eventId:data.eventId,version:Number(data.version),choiceCode:data.choiceCode}));
        }catch(e){if([400,403,404,409].includes(e.status)||e.code==='P0001')return json(e.status??409,{error:e.message,definitive:true});throw e;}
      }
      if(path==='/api/tavern'){
        if(!session.initialized_at)return json(403,{error:'forbidden'});
        if(req.method==='POST'){
          if(!tavernCommand)return json(503,{error:'Prestation indisponible',definitive:true});
          try{
            if(req.headers.origin!==origin)throw error(403);
            const data=await fields(req);
            if(!validToken(data.csrf)||!equal(data.csrf,cookie(req,csrfName)))throw error(403);
            if(!/^\d+$/.test(data.price??''))throw error(400);
            return json(200,await tavernCommand({accountId:session.account_id,commandId:data.commandId,placeId:data.placeId,action:data.action,expectedPrice:Number(data.price)}));
          }catch(e){if([400,403,404,409].includes(e.status)||e.code==='P0001')return json(e.status??409,{error:e.message,definitive:true});throw e;}
        }
        if(req.method!=='GET')return methodDenied();
        if(!tavernRead)return json(503,{error:'Taverne indisponible'});
        const placeId=new URL(req.url,origin).searchParams.get('placeId');
        if(!placeId||placeId.length>200)return json(400,{error:'Localité invalide'});
        try{const csrf=cookie(req,csrfName),value=validToken(csrf)?csrf:token();return send(req,res,200,JSON.stringify({...await tavernRead(session.account_id,placeId),enabled:!!tavernCommand,csrf:value}),'application/json; charset=utf-8',{'Set-Cookie':set(csrfName,value,3600)});}catch(e){if([403,404,409].includes(e.status))return json(e.status,{error:e.message});throw e;}
      }
      if(['/api/commerce/catalogue','/api/commerce/purchase'].includes(path)){
        if(!session.initialized_at)return json(403,{error:'forbidden'});
        if(!commerceRead||!commercePurchase)return json(503,{error:'Commerce indisponible'});
        try{
          if(path.endsWith('/catalogue')){
            if(req.method!=='GET')return methodDenied();
            const placeId=new URL(req.url,origin).searchParams.get('placeId');
            if(!placeId||placeId.length>200)throw error(400);
            const csrf=cookie(req,csrfName),value=validToken(csrf)?csrf:token();
            return send(req,res,200,JSON.stringify({...await commerceRead(session.account_id,placeId),csrf:value}),'application/json; charset=utf-8',{'Set-Cookie':set(csrfName,value,3600)});
          }
          if(req.method!=='POST')return methodDenied();
          if(req.headers.origin!==origin)throw error(403);
          const data=await fields(req);
          if(!validToken(data.csrf)||!equal(data.csrf,cookie(req,csrfName)))throw error(403);
          if(!/^[0-9]+$/.test(data.price??'')||!/^\d+$/.test(data.quantity??'1'))throw error(400);
          return json(200,await commercePurchase({accountId:session.account_id,commandId:data.commandId,context:'shop',sourceId:data.placeId,itemCode:data.itemCode,quantity:Number(data.quantity??1),expectedPrice:Number(data.price)}));
        }catch(e){if([400,403,404,409].includes(e.status)||e.code==='P0001')return json(e.status??409,{error:e.message,definitive:true});throw e;}
      }
      const marketPortrait=/^\/api\/recruitment\/portrait\/([a-f0-9-]{36})$/i.exec(path);
      if(path==='/api/recruitment'||marketPortrait){
        if(!session.initialized_at)return json(403,{error:'forbidden'});
        if(!recruitmentRead||!recruitmentPurchase)return json(503,{error:'Marché indisponible'});
        if(marketPortrait){
          if(!['GET','HEAD'].includes(req.method))return methodDenied();
          const size=Number(new URL(req.url,origin).searchParams.get('size')??128);
          if(![64,128,256].includes(size))return json(400,{error:'invalid_profile'});
          const bytes=await recruitmentRead.portrait(session.account_id,marketPortrait[1],size).catch(()=>null);
          return bytes?send(req,res,200,bytes,'image/webp'):json(404,{error:'not_found'});
        }
        if(req.method==='GET'){
          const csrf=cookie(req,csrfName),value=validToken(csrf)?csrf:token();
          return send(req,res,200,JSON.stringify({...await recruitmentRead.read(session.account_id),csrf:value}),'application/json; charset=utf-8',{'Set-Cookie':set(csrfName,value,3600)});
        }
        if(req.method!=='POST')return methodDenied();
        if(req.headers.origin!==origin)throw error(403);
        const data=await fields(req);
        if(!validToken(data.csrf)||!equal(data.csrf,cookie(req,csrfName)))throw error(403);
        if(!/^[0-9]+$/.test(data.price??''))throw error(400);
        try{return json(200,await recruitmentPurchase({accountId:session.account_id,commandId:data.commandId,raceId:data.raceId,playerId:data.playerId,price:Number(data.price)}));}
        catch(e){if([400,409].includes(e.status)||e.code==='P0001')return json(e.status??409,{error:e.message,definitive:true});throw e;}
      }
      const portraitMatch=/^\/api\/club-portrait\/([a-f0-9-]{36})$/.exec(path);
      if(path==='/api/club-banner'||path==='/api/club-emblem'||portraitMatch){
        if(!clubInitialization||!session.initialized_at)return json(404,{error:'not_found'});
        if(!['GET','HEAD'].includes(req.method))return methodDenied();
        const params=new URL(req.url,'http://localhost').searchParams;
        let profile;
        if(portraitMatch&&params.size){
          const size=params.get('size');
          if(params.size!==1||!['64','128','256'].includes(size))return json(400,{error:'invalid_profile'});
          profile={size:Number(size),format:'webp',lossless:false,quality:85};
        }
        const bytes=await clubInitialization.artwork(session.account_id,portraitMatch?'portrait':path==='/api/club-emblem'?'emblem':'banner',portraitMatch?.[1],profile).catch(()=>null);
        if(!bytes)return json(404,{error:'not_found'});
        if(!portraitMatch)return send(req,res,200,bytes,'image/png');
        const etag='"'+portraitHash('sha256').update(bytes).digest('hex')+'"';
        const extra={'Cache-Control':'private, no-cache, must-revalidate','ETag':etag,'Vary':'Cookie'};
        if(req.headers['if-none-match']?.split(',').some(v=>v.trim()===etag||v.trim()==='W/'+etag))return send(req,res,304,'',profile?'image/webp':'image/png',extra);
        return send(req,res,200,bytes,profile?'image/webp':'image/png',extra);
      }
      // ENT08: fail closed until the authoritative match lifecycle is qualified.
      if(path==='/api/club/training'){
        if(!session.initialized_at)return json(403,{error:'forbidden'});
        if(req.method==='POST'){
          if(req.headers.origin!==origin)throw error(403);
          const data=await fields(req);
          if(!validToken(data.csrf)||!equal(data.csrf,cookie(req,csrfName)))throw error(403);
          return json(409,{error:'training_disabled',commandId:data.commandId??null,settled:false,definitive:true});
        }
        if(req.method==='GET'){
          if(!trainingService)return json(503,{error:'training_configuration_unavailable'});
          const csrf=cookie(req,csrfName);const value=validToken(csrf)?csrf:token();
          return send(req,res,200,JSON.stringify({...await trainingService.read(session.account_id),enabled:false,reason:'training_disabled',csrf:value}),'application/json; charset=utf-8',{'Set-Cookie':set(csrfName,value,3600)});
        }
        return send(req,res,405,'Méthode non autorisée',undefined,{Allow:'GET, POST'});
      }
      if(['/api/club/travel/options','/api/club/travel/pending','/api/club/travel','/api/club/travel/resolve','/api/club/travel/advance','/api/club/travel/heartbeat','/api/club/travel/summary','/api/club/travel/acknowledge'].includes(path)){
        if(!session.initialized_at)return json(403,{error:'forbidden'});
        if(!travelRead||!travelCommand)return json(503,{error:'travel_unavailable'});
        const read=path.endsWith('/options')||path.endsWith('/pending')||path.endsWith('/summary');
        if(req.method!==(read?'GET':'POST'))return send(req,res,405,'Méthode non autorisée',undefined,{Allow:read?'GET':'POST'});
        try{
          if(read){
            const csrf=cookie(req,csrfName),value=validToken(csrf)?csrf:token();
            const data=await (path.endsWith('/options')?travelRead.options(session.account_id):path.endsWith('/summary')?travelRead.summary(session.account_id):travelRead.pending(session.account_id));
            if(data.travel)data.travel=await localizeTravel(data.travel);
            return send(req,res,200,JSON.stringify({...data,csrf:value}),'application/json; charset=utf-8',{'Set-Cookie':set(csrfName,value,3600)});
          }
          if(req.headers.origin!==origin)throw error(403);
          const data=await fields(req);
          if(!validToken(data.csrf)||!equal(data.csrf,cookie(req,csrfName)))throw error(403);
          if(path.endsWith('/heartbeat'))return json(200,await travelRead.heartbeat(session.account_id,data.travelId));
          if(path.endsWith('/acknowledge'))return json(200,await travelRead.acknowledge(session.account_id,data.travelId));
          const operation=path.endsWith('/resolve')?'resolve':path.endsWith('/advance')?'advance':'start';
          if(operation!=='start'&&!/^[0-9]+$/.test(data.version??''))throw error(400);
          return json(200,await localizeTravel(await travelCommand({accountId:session.account_id,operation,commandId:data.commandId,destinationId:data.destinationId,travelId:data.travelId,choiceCode:data.choiceCode,version:Number(data.version)})));
        }catch(e){
          if([400,403,404,409].includes(e.status))return json(e.status,{error:e.message,settled:false,definitive:true});
          throw e;
        }
      }
      if(path==='/api/club/lineup'){
        if(!session.initialized_at||!lineupService)return json(403,{error:'forbidden'});
        if(req.method==='GET'){
          const csrf=cookie(req,csrfName);const value=validToken(csrf)?csrf:token();
          const data=await lineupService.read(session.account_id);
          return send(req,res,200,JSON.stringify({...data,csrf:value}),'application/json; charset=utf-8',{'Set-Cookie':set(csrfName,value,3600)});
        }
        if(req.method!=='PUT')return send(req,res,405,'Méthode non autorisée',undefined,{Allow:'GET, PUT'});
        if(req.headers.origin!==origin)throw error(403);
        const data=await fields(req);
        if(!validToken(data.csrf)||!equal(data.csrf,cookie(req,csrfName)))throw error(403);
        let formation;try{formation=JSON.parse(data.formation);}catch{throw error(400);}
        return json(200,await lineupService.save(session.account_id,{mode:data.mode,version:data.version,formation}));
      }
      if(path==='/api/club-initialization'){
        if(!clubInitialization)return json(503,{error:'initialization_unavailable'});
        if(req.method==='GET'){
          const csrf=cookie(req,csrfName);const value=validToken(csrf)?csrf:token();
          const data=await clubInitialization.status(session.account_id);
          return send(req,res,200,JSON.stringify({...data,csrf:value}),'application/json; charset=utf-8',{'Set-Cookie':set(csrfName,value,3600)});
        }
        if(req.method!=='POST')return send(req,res,405,'Méthode non autorisée',undefined,{Allow:'GET, HEAD, POST'});
        if(req.headers.origin!==origin)throw error(403);
        const data=await fields(req);if(!validToken(data.csrf)||!equal(data.csrf,cookie(req,csrfName)))throw error(403);
        const {csrf,...input}=data;const resume=Object.keys(input).length===1&&input.resume==='true';
        if(!allow('club:'+session.account_id))throw error(429);
        if(session.initialized_at)return json(200,await clubInitialization.status(session.account_id));
        return json(200,await clubInitialization.start(session.account_id,resume?null:input));
      }
      if(path==='/api/session') {
        if(!['GET','HEAD'].includes(req.method)) return methodDenied();
        if(req.method==='GET')await store.activity?.(session.account_id);
        return json(200,{accountId:session.account_id,email:session.email,emailVerified:!!session.email_verified_at,
          managerId:session.manager_id,clubId:session.club_id,clubInitialized:!!session.initialized_at,next:nextPage(session)});
      }
      const match=/^\/api\/clubs\/([a-f0-9-]{36})$/.exec(path);
      if(match) {
        if(session.club_id!==match[1]) return json(403,{error:'forbidden'});
        if(!['GET','HEAD'].includes(req.method)) return methodDenied();
        if(req.method==='GET')await store.activity?.(session.account_id);
        if(clubInitialization&&session.initialized_at){const data=await clubInitialization.status(session.account_id);if(data.club)return json(200,{...data.club,initialized:true});}
        return json(200,{id:session.club_id,name:session.club_name,initialized:!!session.initialized_at});
      }
      return json(404,{error:'not_found'});
    }
    if(!['GET','HEAD'].includes(req.method)) return methodDenied();
    if(!session) return send(req,res,302,'',undefined,{Location:'/login'});
    if(req.method==='GET')await store.activity?.(session.account_id);
    if(path==='/game'||(path==='/game/onboarding'&&session.initialized_at)||
      (path!=='/game/onboarding'&&!session.initialized_at)) return redirect(nextPage(session));
    const csrf=cookie(req,csrfName);
    const value=validToken(csrf)?csrf:token();
    return send(req,res,200,gamePage(path,session,form('/logout',value,'','Se déconnecter')),'text/html; charset=utf-8',{
      'Set-Cookie':set(csrfName,value,3600),
      'Referrer-Policy':formReferrerPolicy,
      'Content-Security-Policy':"default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; connect-src 'self'; frame-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
    });
  };
}
