import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { browserLogin, desktopClient, signIn, renew } from '../src/cloud/auth.mjs';
import { indexLibrary, mergeRow, syncStats } from '../src/cloud/stats.mjs';

const a = 'a'.repeat(32), b = 'b'.repeat(32);
const auth = { owner: 'owner', uid: 'user1', project: 'demo-project', token: 'id' };
const signal = () => new AbortController().signal;
const reply = (obj, status = 200) => Response.json(obj, {status});

test('real loopback listener rejects a wrong state, binds the PKCE challenge and closes', async () => {
  let url;
  const grant = await browserLogin('example', async raw => {
    url = new URL(raw);
    const redirect = url.searchParams.get('redirect_uri');
    assert.equal(new URL(redirect).hostname,'127.0.0.1');
    assert.equal((await fetch(redirect+'?code=a&state=bad')).status,400);
    await fetch(redirect+'?code=ok&state='+url.searchParams.get('state'));
  }, signal());
  assert.equal(grant.code,'ok');
  assert.equal(url.searchParams.get('code_challenge'),createHash('sha256').update(grant.verifier).digest('base64url'));
  assert.equal(url.searchParams.get('scope'),'openid email profile');
  await assert.rejects(fetch(grant.redirect));
});

test('OAuth and refresh use fixed Google endpoints and bind the Firebase identity', async () => {
  const key = 'AIza'+'a'.repeat(35);
  assert.throws(()=>desktopClient('{"web":{}}',key));
  const client = desktopClient(JSON.stringify({installed:{project_id:auth.project,client_id:'123-demo.apps.googleusercontent.com',token_uri:'https://example.invalid'}}),key);
  const claims = {aud:auth.project,iss:'https://securetoken.google.com/'+auth.project,sub:auth.uid,
    email:'test@example.org',email_verified:true,exp:2000000000,firebase:{sign_in_provider:'google.com'}};
  const token = 'x.'+Buffer.from(JSON.stringify(claims)).toString('base64url')+'.x';
  const transport = async (raw,opt) => {
    const url = new URL(raw);
    if(url.host==='oauth2.googleapis.com') {
      assert.equal(opt.body.get('code_verifier'),'v');
      return reply({id_token:'google'});
    }
    if(url.host==='securetoken.googleapis.com') return reply({user_id:auth.uid,id_token:token,refresh_token:'new'});
    assert.equal(url.host,'identitytoolkit.googleapis.com');
    assert.match(JSON.parse(opt.body).postBody,/id_token=google/);
    return reply({localId:auth.uid,idToken:token,refreshToken:'old'});
  };
  const grant={code:'ok',verifier:'v',redirect:'http://127.0.0.1:5000/'};
  const session=await signIn(client,grant,signal(),transport);
  assert.equal((await renew(session,signal(),transport)).refresh,'new');
  await assert.rejects(signIn({...client,project:'different'},grant,signal(),transport),/did not match/);
});

test('shared history is counted once and independent offline plays add', () => {
  const first=mergeRow(null,{n:10,last:100},a,0);
  const second=mergeRow(first.row,{n:12,last:300},b,2);
  const third=mergeRow(second.row,{n:11,last:200},a,1);
  assert.deepEqual(third.total,{n:13,last:300,ticks:1});
  assert.equal(mergeRow(third.row,third.total,a,1).changed,false);
  assert.equal(mergeRow(third.row,{n:0,last:0},b,0).total.n,13);
});

function fakeStore() {
  const docs=new Map();
  let rev=0;
  const db={docs,writes:0};
  db.send=async (url,opt)=>{
    assert.equal(opt.headers.Authorization,'Bearer id');
    if(opt.method==='POST'){
      if(db.conflict){db.conflict=false;return reply({error:{status:'ABORTED'}},409);}
      const {writes}=JSON.parse(opt.body);
      for(const {update,currentDocument} of writes){
        const old=docs.get(update.name);
        assert.deepEqual(currentDocument,old?{updateTime:old.updateTime}:{exists:false});
        assert.doesNotMatch(JSON.stringify(update),/private-title|private-path|lyrics/);
        docs.set(update.name,{...update,updateTime:String(++rev)});
        db.writes++;
      }
      if(db.drop){db.drop=false;throw Error('offline');}
      return reply({writeResults:writes.map(w=>({updateTime:docs.get(w.update.name).updateTime}))});
    }
    const path=url.split('/v1/')[1].split('?')[0];
    if(docs.has(path))return reply(docs.get(path));
    return reply({documents:[...docs.values()].map(d=>url.includes('mask.')?{...d,fields:{schema:d.fields.schema}}:d)});
  };
  return db;
}

function sample(count) {
  const tracks={}, byId={};
  for(let i=0;i<count;i++){
    tracks[i]={n:5,last:100};
    byId[i]={id:String(i),title:'private-title'+i,path:'private-path',lyrics:'lyrics'};
  }
  const input={owner:auth.owner,device:a,ticks:{tracks:{},playlists:{}},stats:{tracks,playlists:{}},playlists:[]};
  return {index:indexLibrary(byId),input};
}

test('18,000 tracks, incremental updates, cold restore and no redundant writes', async () => {
  const {input,index}=sample(18000), db=fakeStore(), cache=new Map();
  const run=()=>syncStats(auth,input,index,cache,signal(),db.send);
  assert.equal((await run()).matched,18000);
  assert.equal(db.writes,16);
  await run();
  assert.equal(db.writes,16);
  input.stats.tracks[0].n++;input.ticks.tracks[0]=1;
  db.conflict=true;
  await run();
  assert.equal(db.writes,17);
  cache.clear();input.stats.tracks={};input.ticks.tracks={};input.device=b;
  assert.equal((await run()).updates.tracks[0].n,6);
  assert.equal(db.writes,17);
});

test('lost commit response and retries cannot duplicate played songs or playlist totals',async()=>{
  const {input,index}=sample(1), db=fakeStore(), cache=new Map();
  input.ticks.tracks[0]=1;input.playlists=['mix'];input.stats.playlists.mix={n:3,last:1};
  const run=()=>syncStats(auth,input,index,cache,signal(),db.send);
  db.drop=true;
  await assert.rejects(run(),/offline/);
  const writes=db.writes;
  await run();
  assert.equal(db.writes,writes);
  input.owner='other';
  await assert.rejects(run(),/linked/);
  input.owner=auth.owner;
  [...db.docs.values()][0].fields.payload.stringValue='invalid';
  cache.clear();
  await assert.rejects(run(),/Unrecognized/);
  assert.equal(db.writes,writes);
});
