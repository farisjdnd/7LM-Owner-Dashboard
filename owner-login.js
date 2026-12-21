const crypto = require('crypto');
const parseCookies = h => Object.fromEntries((h||'').split(';').map(x=>{const i=x.trim().indexOf('=');return i<0?[x.trim(),'']:[x.trim().slice(0,i),x.trim().slice(i+1)];}));
const sign = (v,s) => crypto.createHmac('sha256',s).update(v).digest('base64url');
exports.handler = async event => {
  if (event.httpMethod !== 'POST') return {statusCode:405,body:'Method not allowed'};
  const secret=process.env.SESSION_SECRET, hash=process.env.OWNER_PASSWORD_HASH, ownerId=process.env.OWNER_DISCORD_ID;
  if(!secret||!hash||!ownerId) return {statusCode:503,body:JSON.stringify({error:'Owner settings are incomplete.'})};
  const cookies=parseCookies(event.headers.cookie), raw=cookies.session||'';
  try {
    const [payload,sig]=raw.split('.');
    if(!payload||!sig||sign(payload,secret)!==sig) throw new Error();
    const user=JSON.parse(Buffer.from(payload,'base64url').toString());
    if(user.id!==ownerId) return {statusCode:403,body:JSON.stringify({error:'Owner account only.'})};
    const input=JSON.parse(event.body||'{}').password;
    const parts=hash.split('$');
    if(parts.length!==3||parts[0]!=='scrypt'||typeof input!=='string') throw new Error();
    const expected=Buffer.from(parts[2],'hex');
    const actual=crypto.scryptSync(input,parts[1],expected.length);
    if(expected.length!==actual.length||!crypto.timingSafeEqual(expected,actual)) return {statusCode:401,headers:{'Content-Type':'application/json'},body:JSON.stringify({error:'كلمة المرور غير صحيحة.'})};
    const exp=Date.now()+8*60*60*1000, token=`${ownerId}.${exp}`, ownerSig=sign(token,secret);
    return {statusCode:200,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Set-Cookie':`owner_session=${Buffer.from(`${token}.${ownerSig}`).toString('base64url')}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800`},body:JSON.stringify({ok:true})};
  } catch { return {statusCode:401,headers:{'Content-Type':'application/json'},body:JSON.stringify({error:'سجّل الدخول بحساب المالك أولاً.'})}; }
};
