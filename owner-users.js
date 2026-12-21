const crypto=require('crypto');
const {getStore}=require('@netlify/blobs');
const sign=(v,s)=>crypto.createHmac('sha256',s).update(v).digest('base64url');
const parseCookies=h=>Object.fromEntries((h||'').split(';').map(x=>{const i=x.trim().indexOf('=');return i<0?[x.trim(),'']:[x.trim().slice(0,i),x.trim().slice(i+1)];}));
exports.handler=async event=>{
 const secret=process.env.SESSION_SECRET,ownerId=process.env.OWNER_DISCORD_ID,c=parseCookies(event.headers.cookie);
 if(!secret||!ownerId)return {statusCode:503,body:JSON.stringify({error:'Owner settings missing'})};
 try{
  const session=c.session||'', [p,s]=session.split('.');
  if(!p||!s||sign(p,secret)!==s||JSON.parse(Buffer.from(p,'base64url').toString()).id!==ownerId)throw new Error();
  const raw=Buffer.from(c.owner_session||'','base64url').toString();
  const parts=raw.split('.'), token=parts.slice(0,2).join('.'), sig=parts[2];
  if(parts.length!==3||parts[0]!==ownerId||Number(parts[1])<Date.now()||sign(token,secret)!==sig)throw new Error();
  const store=getStore('7lm-discord-users'), listed=await store.list({prefix:'users/'});
  const users=await Promise.all((listed.blobs||[]).map(async b=>{const u=await store.get(b.key,{type:'json'});return u?{id:u.id,username:u.username,global_name:u.global_name,email:u.email,login_at:u.login_at}:null;}));
  users.sort((a,b)=>(b?.login_at||'').localeCompare(a?.login_at||''));
  return {statusCode:200,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify({users:users.filter(Boolean)})};
 }catch{return {statusCode:401,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify({error:'Owner authentication required'})};}
};
