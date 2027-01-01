// Synthetic SDK and DOM only. Never load a Supabase client or contact Google here.
document.body=node('body');
const checks=[];
function expect(label,value){checks.push([label,Boolean(value)])}
async function rejected(fn){try{await fn();return false}catch{return true}}
function pending(){
 let resolve;
 const promise=new Promise(done=>{resolve=done});
 return {resolve,promise};
}
const user={id:'a',email:'student@example.invalid'};
const account={user};
const local={url:'https://private-demo.supabase.co',key:'sb_publishable_test'};
expect('only HTTPS',!validConfig(local,'http:')&&validConfig(local,'https:'));
expect('only public key',!validConfig({...local,key:'sb_secret_fake'},'https:'));
expect('reject lookalike origin',!validConfig({...local,url:local.url+'.invalid'},'https:'));
let cleaned='';
const callback=search=>consumeCallback({pathname:'/tracker/',searchParams:new URLSearchParams(search),hash:''},value=>{cleaned=value});
expect('consume code and strip callback',callback('code=one')==='one'&&cleaned==='/tracker/');
expect('consent denied',await rejected(()=>callback('error=access_denied')));
expect('ambiguous callback',await rejected(()=>callback('code=one&code=two')));
expect('callback with fragment tokens rejected',await rejected(()=>consumeCallback({pathname:'/',hash:'#access_token=invalid',searchParams:new URLSearchParams('')},()=>{})));

let record=null,inserts=0,reads=0,writes=0,uploads=0;
const sdk={
 auth:{
  getSession:async()=>({data:{session:account}}),
  getUser:async()=>({data:{user}}),
  exchangeCodeForSession:async code=>code==='valid'?{data:{session:account}}:{error:true},
  signOut:async()=>({error:null})
 },
 from(name){
  if(name!=='tracker_workspaces')throw Error('Unexpected table');
  const filters={};let patch;
  return {
   select(){return this},
   eq(key,value){filters[key]=value;return this},
   update(change){patch=change;return this},
   async maybeSingle(){
    if(filters.owner!=='a')throw Error('Missing owner');
    if(patch){
     writes++;
     if(filters.revision!==record.revision)return {data:null};
     return sdk.updateResult||{data:{revision:patch.revision}};
    }
    reads++;return sdk.readResult||{data:record};
   },
   async insert(row){
    inserts++;
    record={...row,revision:0};
    if(sdk.race){record.data.seen.push('other-tab');return {error:{code:'23505'}}}
    return {error:null};
   }
  };
 },
 storage:{from:()=>({
  upload:async()=>{uploads++;return sdk.uploadResult||{}},
  createSignedUrl:async()=>sdk.pdfResult
 })}
};
db=sdk;
const begin=()=>landing('','checking');
begin();
expect('replay rejected before workspace read',await rejected(()=>restore(db,'used',epoch))&&reads===0);
begin();
const verified=db.auth.getUser;
db.auth.getUser=async()=>({data:{user:{id:'b'}}});
expect('verified owner must match',await rejected(()=>restore(db,null,epoch))&&reads===0);
db.auth.getUser=verified;
begin();await restore(db,'valid',epoch);
expect('first sign-in creates empty account',inserts===1&&phase==='private'&&!state.jobs.length&&session.id==='a');
begin();await restore(db,null,epoch);
expect('returning users retain row',inserts===1&&session.id==='a');
record=null;sdk.race=true;
begin();await restore(db,null,epoch);
expect('first-login race preserves peer data',state.seen[0]==='other-tab'&&inserts===2);
node('dialog').innerHTML='unsaved';
identityChanged('TOKEN_REFRESHED',account);
identityChanged('SIGNED_IN',account);
expect('same user keeps unsaved form',node('dialog').innerHTML==='unsaved');
const saved=workspaceContext();
const original=record;
record={...record,owner:'b'};
expect('reject mismatched workspace',await rejected(()=>readWorkspace(sdk,'a',()=>{})));
record=original;
identityChanged('SIGNED_IN',{user:{id:'b'}});
expect('switch clears private state',!session&&!state.seen.length&&!node('dialog').innerHTML&&phase==='signedOut');
expect('old context rejected',await rejected(()=>save(empty(),'old',saved))&&writes===0);

const read=pending();sdk.readResult=read.promise;
begin();const opening=restore(db,null,epoch);
await Promise.resolve();
await Promise.resolve();
identityChanged('SIGNED_OUT',null);read.resolve({data:record});
expect('late read cannot reopen account',await rejected(()=>opening)&&!session);
sdk.readResult=null;
begin();await restore(db,null,epoch);
const change=pending();sdk.updateResult=change.promise;
const saving=save({...state,seen:['private']},'saved');
identityChanged('SIGNED_OUT',null);change.resolve({data:{revision:1}});
expect('late save cannot repaint workspace',await rejected(()=>saving)&&!state.seen.length&&!revision);
sdk.updateResult=null;
begin();await restore(db,null,epoch);
record.revision=1;
expect('stale revision rejected',await rejected(()=>save(empty(),'saved'))&&revision===0);
record.revision=0;
const pdf=pending();
state.resumes=[{id:'r',name:'Resume',path:'a/r.pdf'}];sdk.pdfResult=pdf.promise;
const viewing=action('pdf','r');
identityChanged('SIGNED_OUT',null);pdf.resolve({data:{signedUrl:'https://example.invalid/private'}});
expect('late signed URL suppressed',await rejected(()=>viewing)&&!node('dialog').innerHTML);
begin();await restore(db,null,epoch);
const file=pending();
const checkingFile=addVersion(empty(),{size:5,type:'application/pdf',slice:()=>({text:()=>file.promise})},'Example');
identityChanged('SIGNED_OUT',null);file.resolve('%PDF-');
expect('stale file check stops upload',await rejected(()=>checkingFile)&&!uploads);
begin();await restore(db,null,epoch);
const upload=pending(),prior=writes;sdk.uploadResult=upload.promise;
const adding=addVersion(empty(),{size:5,type:'application/pdf',slice:()=>({text:async()=>'%PDF-'})},'Example');
await Promise.resolve();
identityChanged('SIGNED_OUT',null);upload.resolve({});
expect('late upload cannot write workspace',await rejected(()=>adding)&&uploads===1&&writes===prior);
begin();await restore(db,null,epoch);
db.auth.signOut=async()=>({error:true});
await signOut();
expect('sign-out failure hides records and allows retry',phase==='locked'&&!session&&node('main').innerHTML.includes('Retry sign-out'));
db.auth.signOut=async({scope})=>({error:scope!=='local'});await signOut();
expect('sign-out scoped to browser',phase==='signedOut'&&!session);
sampleWorkspace();
const writeCount=writes;
await save(sample(indiaDay()),'demo');
expect('demo saves stay temporary',writes===writeCount&&!session&&state.jobs.length>0);
let loginOptions;
const location={origin:'https://example.invalid',pathname:'/tracker/'};
db.auth.signInWithOAuth=async args=>{loginOptions=args;return {}};
landing();
await signIn();
expect('Google without mailbox scopes',loginOptions.provider==='google'&&!loginOptions.options.scopes);
expect('redirect fixed to current path',loginOptions.options.redirectTo==='https://example.invalid/tracker/');
begin();
db.auth.getSession=async()=>({data:{session:null}});
const initialReads=reads;
await restore(db,null,epoch);
expect('signed-out visit skips workspace access',phase==='signedOut'&&reads===initialReads);
return checks;
