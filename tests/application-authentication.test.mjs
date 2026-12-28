import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { request } from 'node:http';
import { createApplicationServer } from '../server/application.mjs';
import { digest, token, hashPassword, verifyPassword, limiter, sessionSeconds } from '../server/auth/security.mjs';

// Explicit test double, never used by the launcher or production service.
function fixture() {
  const accounts=new Map(), sessions=new Map(), resets=new Map(), messages=[];
  let now=Date.now();
  const accountById=id=>[...accounts.values()].find(a=>a.id===id);
  const store={
    async register(email,password_hash) { if(!accounts.has(email)) accounts.set(email,{id:randomUUID(),email,password_hash}); },
    async findAccount(email) { return accounts.get(email)??null; },
    async createSession(id,expected,hash) {
      if(accountById(id)?.password_hash!==expected)return false;
      sessions.set(hash,{id,until:now+sessionSeconds*1000});return true;
    },
    async session(hash) {
      const row=sessions.get(hash);if(!row||row.until<=now)return null;
      const a=accountById(row.id);
      return {account_id:a.id,email:a.email,email_verified_at:null,manager_id:a.manager_id??null,club_id:a.club_id??null,
        club_name:a.club_name??null,initialized_at:a.initialized_at??null};
    },
    async revoke(hash) { sessions.delete(hash); },
    async createReset(id,hash) { for(const [k,v] of resets)if(v.id===id)resets.delete(k); resets.set(hash,{id,until:now+1800000});return true; },
    async resetPassword(hash,pw) {
      const row=resets.get(hash);if(!row||row.until<=now)return false;
      resets.delete(hash);accountById(row.id).password_hash=pw;
      for(const [k,v] of sessions)if(v.id===row.id)sessions.delete(k);
      return true;
    },
  };
  return {store,accounts,sessions,resets,messages,advance:ms=>{now+=ms;},now:()=>now,mailer:async m=>messages.push(m)};
}
async function withServer(t,fixture, fn, enableMailer=true) {
  const server=createApplicationServer({auth:{store:fixture.store,mailer:enableMailer?fixture.mailer:null,now:fixture.now}});
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
  t.after(()=>new Promise((ok,fail)=>server.close(e=>e?fail(e):ok())));
  const origin='http://127.0.0.1:'+server.address().port;
  const client=()=>{
    const jar=new Map();
    const req=async(path,{method='GET',body,headers={},update=true}={})=>{
      const response=await fetch(origin+path,{method,redirect:'manual',headers:{cookie:[...jar].map(([k,v])=>k+'='+v).join('; '),
        ...(body?{'content-type':'application/x-www-form-urlencoded',origin}:{}),...headers},body:body?new URLSearchParams(body):undefined});
      if(update)for(const c of response.headers.getSetCookie()){const [pair]=c.split(';');const i=pair.indexOf('=');jar.set(pair.slice(0,i),pair.slice(i+1));}
      return response;
    };
    return {req,jar,csrf:async path=>{const r=await req(path);assert.equal(r.status,200);return jar.get('bb_csrf');},
      post:async(path,body,headers)=>req(path,{method:'POST',body:{...body,csrf:jar.get('bb_csrf')??''},headers})};
  };
  await fn(client,origin);
}
const pw='mot-de-passe-valide-123';
const email='manager@example.test';
async function signup(c,e=email,p=pw) {await c.csrf('/register');const r=await c.post('/register',{email:e,password:p});assert.equal(r.status,303);assert.equal(r.headers.get('location'),'/login');}
async function login(c,e=email,p=pw) {await c.csrf('/login');const r=await c.post('/login',{email:e,password:p});assert.equal(r.status,303);return r;}

test('APP03 : hachage salé et vérification, mot de passe non stocké en clair',async()=>{
  const a=await hashPassword(pw),b=await hashPassword(pw);
  assert.notEqual(a,b);assert.ok(!a.includes(pw));assert.equal(await verifyPassword(pw,a),true);
  assert.equal(await verifyPassword('incorrect-password',a),false);
  assert.equal(await verifyPassword(pw,null),false);
});

test('APP03 : inscription, connexion, rotation, onboarding, expiration et déconnexion',async t=>{
  const f=fixture();
  await withServer(t,f,async client=>{
    const c=client();
    assert.equal((await c.req('/game/office')).status,302);
    await signup(c,'Manager@Example.Test');
    assert.equal(f.accounts.size,1);assert.ok(f.accounts.get(email));
    await signup(c,email);
    assert.equal(f.accounts.size,1);
    const r=await login(c);
    assert.match(r.headers.getSetCookie()[0],/HttpOnly; SameSite=Strict; Max-Age=604800/);
    const first=c.jar.get('bb_session');assert.ok(f.sessions.has(digest(first)));assert.ok(!f.sessions.has(first));
    assert.equal((await c.req('/game')).headers.get('location'),'/game/onboarding');
    assert.equal((await c.req('/game/world')).headers.get('location'),'/game/onboarding');
    const me=await (await c.req('/api/session')).json();assert.equal(me.clubId,null);assert.equal(me.managerId,null);
    await login(c);
    assert.notEqual(c.jar.get('bb_session'),first);assert.ok(!f.sessions.has(digest(first)));
    f.advance(sessionSeconds*1000+1);assert.equal((await c.req('/api/session')).status,401);
    await login(c);
    const old=c.jar.get('bb_session');
    assert.equal((await c.post('/logout',{})).status,303);
    assert.ok(!f.sessions.has(digest(old)));assert.equal((await c.req('/api/session')).status,401);
  });
});

test('APP03 : CSRF, origine, limitation et cookies forgés',async t=>{
  const f=fixture();
  await withServer(t,f,async (cfn,origin)=>{
    const c=cfn();await c.csrf('/register');
    assert.equal((await c.post('/register',{email,password:pw},{origin:'http://evil.test'})).status,403);
    assert.equal((await c.req('/register',{method:'POST',body:{email,password:pw,csrf:token()}})).status,403);
    assert.equal(f.accounts.size,0);
    await signup(c);
    assert.equal((await c.post('/login',{email,password:'incorrect-password'})).status,401);
    for(let i=0;i<4;i++)assert.equal((await c.post('/login',{email,password:'incorrect-password'})).status,401);
    assert.equal((await c.post('/login',{email,password:pw})).status,429);
    c.jar.set('bb_session',token());
    assert.equal((await c.req('/api/session')).status,401);
    const status=await new Promise((ok,fail)=>{const req=request(origin+'/api/session',{headers:{host:'evil.test'}},res=>{res.resume();ok(res.statusCode);});req.on('error',fail);req.end();});
    assert.equal(status,403);
  });
});

test('APP03 : isolation intercomptes et orientation réelle vers le bureau',async t=>{
  const f=fixture();
  await withServer(t,f,async client=>{
    const a=client(),b=client();
    await signup(a);await signup(b,'other@example.test');await login(a);await login(b,'other@example.test');
    const clubId=randomUUID();Object.assign(f.accounts.get(email),{manager_id:randomUUID(),club_id:clubId,club_name:'Club test',initialized_at:new Date()});
    assert.equal((await a.req('/game')).headers.get('location'),'/game/office');
    assert.equal((await b.req('/game')).headers.get('location'),'/game/onboarding');
    assert.equal((await a.req('/api/clubs/'+clubId)).status,200);
    assert.equal((await b.req('/api/clubs/'+clubId)).status,403);
    assert.equal((await a.req('/game/office')).status,200);
    for(const path of ['/lab/index.html','/dist/world/index.js','/server/auth/security.mjs','/.env'])assert.equal((await a.req(path)).status,404);
  });
});

test('APP03 : récupération injectable, jeton unique, révocation des sessions',async t=>{
  const f=fixture();
  await withServer(t,f,async(client)=>{
    const a=client(),b=client();await signup(a);await login(a);await login(b);
    await a.csrf('/forgot-password');assert.equal((await a.post('/forgot-password',{email})).status,200);
    assert.equal(f.messages.length,1);
    const url=new URL(f.messages[0].resetUrl),reset=url.searchParams.get('token');
    assert.ok(f.resets.has(digest(reset)));assert.ok(!f.resets.has(reset));
    await a.csrf(url.pathname+url.search);
    assert.equal((await a.post('/reset-password',{token:reset,password:'nouveau-mot-de-passe-123'})).status,303);
    assert.equal((await b.req('/api/session')).status,401);
    assert.equal((await a.post('/reset-password',{token:reset,password:pw})).status,403);
    await a.csrf(url.pathname+url.search);
    assert.equal((await a.post('/reset-password',{token:reset,password:pw})).status,400);
    await login(a,email,'nouveau-mot-de-passe-123');
  });
});

test('APP03 : pas de messagerie fictive ni de limite contournable par multiplication des clés',async t=>{
  const f=fixture();
  await withServer(t,f,async client=>{
    const a=client();assert.equal((await a.req('/forgot-password')).status,503);
  },false);
  let now=0;const limit=limiter({now:()=>now,globalLimit:2,keyLimit:1,maxKeys:2});
  assert.equal(limit('a'),true);assert.equal(limit('a'),false);assert.equal(limit('b'),true);assert.equal(limit('c'),false);
  now=60001;assert.equal(limit('c'),true);
});

test('APP06 : identité publique, formulaires sécurisés, Shell unique et ressources exactes',async t=>{
  const f=fixture();
  await withServer(t,f,async client=>{
    const c=client();
    const publicHtml=await (await c.req('/')).text();
    assert.match(publicHtml,/Roughby/);
    assert.doesNotMatch(publicHtml,/game-nav|Blood Bowl Manager|<title>BB/);
    assert.match(publicHtml,/href="\/register"/);
    const loginPage=await c.req('/login');
    const loginHtml=await loginPage.text();
    assert.match(loginHtml,/name="csrf"/);
    assert.match(loginHtml,/action="\/login" method="post"/);
    assert.match(loginPage.headers.get('content-security-policy'),/script-src 'self'/);
    await signup(c); await login(c);
    const onboarding=await (await c.req('/game/onboarding')).text();
    assert.match(onboarding,/Club à initialiser/);
    const clubId=randomUUID();
    Object.assign(f.accounts.get(email),{manager_id:randomUUID(),club_id:clubId,club_name:'<script>club</script>',initialized_at:new Date()});
    const response=await c.req('/game/office');
    const body=await response.text();
    assert.match(body,/&lt;script&gt;club&lt;\/script&gt;/);
    assert.doesNotMatch(body,/<script>club<\/script>/);
    assert.equal((body.match(/class="game-nav dark"/g)||[]).length,1);
    assert.match(body,/Bureau<\/span>.*Équipe<\/span>.*Club<\/span>.*Monde<\/span>.*Plus<\/span>/s);
    assert.match(body,/action="\/logout" method="post"/);
    for(const path of ['/static/roughby.css','/static/roughby-shell.css','/static/roughby-shell.mjs','/static/roughby-module-ui.mjs','/static/roughby-office.mjs','/static/roughby-onboarding.mjs','/static/roughby-unavailable.mjs','/static/roughby-password.mjs','/static/roughby-parchment.svg']) assert.equal((await c.req(path)).status,200,path);
    for(const path of ['/app/shell/shell.mjs','/assets/world/textures/parchemin-eprouve.svg','/static/roughby-unknown.mjs','/static/%2e%2e/.env']) assert.equal((await c.req(path)).status,404,path);
  });
});

test('APP03 : formulaires HTML natifs compatibles avec le contrôle Origin et sans fuite de chemin',async t=>{
  const f=fixture();
  await withServer(t,f,async(client,origin)=>{
    const c=client();
    const publicPage=await c.req('/');
    assert.equal(publicPage.headers.get('referrer-policy'),'strict-origin');
    assert.match(publicPage.headers.get('content-security-policy'),/form-action 'self'/);
    for(const path of ['/register','/login','/forgot-password','/reset-password?token='+token()]){
      const r=await c.req(path);
      assert.equal(r.status,200,path);
      assert.equal(r.headers.get('referrer-policy'),'strict-origin',path);
      assert.match(r.headers.get('content-security-policy'),/form-action 'self'/);
      assert.match(r.headers.getSetCookie()[0],/HttpOnly; SameSite=Strict/);
    }
    const registration=await c.req('/register');
    const csrf=(await registration.text()).match(/name="csrf" value="([A-Za-z0-9_-]+)"/)?.[1];
    assert.equal(csrf,c.jar.get('bb_csrf'));
    const fields={email,password:pw,csrf};
    // Origin:null is what a native form can send with the old no-referrer policy.
    // It must remain forbidden; the document policy is what needs changing.
    for(const rejected of ['null','http://evil.test',origin.replace('127.0.0.1','localhost')]){
      const response=await c.req('/register',{method:'POST',body:fields,headers:{origin:rejected}});
      assert.equal(response.status,403);
      assert.match(await response.text(),/Origine de la demande non reconnue/);
    }
    assert.equal(f.accounts.size,0);
    const missingOrigin=await new Promise((ok,fail)=>{
      const body=new URLSearchParams(fields).toString();
      const req=request(origin+'/register',{method:'POST',headers:{cookie:'bb_csrf='+csrf,'content-type':'application/x-www-form-urlencoded','content-length':Buffer.byteLength(body)}},res=>{res.resume();ok(res.statusCode);});
      req.on('error',fail);req.end(body);
    });
    assert.equal(missingOrigin,403);
    const registered=await c.req('/register',{method:'POST',body:fields});
    assert.equal(registered.status,303);
    assert.equal(registered.headers.get('location'),'/login');
    assert.equal(f.accounts.size,1);
    await login(c);
    const managerPage=await c.req('/game/onboarding');
    assert.equal(managerPage.headers.get('referrer-policy'),'strict-origin');
    assert.equal((await c.post('/logout',{})).status,303);
  });
});

test('APP03 : refus explicites sans divulgation des données ni création de compte',async t=>{
  const f=fixture();
  await withServer(t,f,async client=>{
    const c=client();await c.csrf('/register');
    const password='secret-123';
    const invalid=await c.post('/register',{email,password});
    assert.equal(invalid.status,400);
    const invalidBody=await invalid.text();
    assert.match(invalidBody,/entre 12 et 128 caractères/);
    assert.ok(!invalidBody.includes(password));
    const invalidEmail=await c.post('/register',{email:'not-an-email',password:pw});
    assert.equal(invalidEmail.status,400);
    assert.match(await invalidEmail.text(),/adresse e-mail valide/);
    const forged=await c.req('/register',{method:'POST',body:{email,password:pw,csrf:token()}});
    assert.equal(forged.status,403);
    assert.match(await forged.text(),/cookie de sécurité absent/);
    c.jar.delete('bb_csrf');
    const noCookie=await c.post('/register',{email,password:pw});
    assert.equal(noCookie.status,403);
    assert.match(await noCookie.text(),/Rechargez le formulaire/);
    assert.equal(f.accounts.size,0);
  });
});
