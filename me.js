const crypto=require('crypto');
const sign=(v,s)=>crypto.createHmac('sha256',s).update(v).digest('base64url');
exports.handler=async event=>{
 const secret=process.env.SESSION_SECRET; const cookies=Object.fromEntries((event.headers.cookie||'').split(';').map(x=>x.trim().split('='))); const raw=cookies.session||''; const [payload,sig]=raw.split('.');
 if(!secret||!payload||!sig||sign(payload,secret)!==sig)return {statusCode:401,headers:{'Content-Type':'application/json'},body:JSON.stringify({user:null})};
 try{const user=JSON.parse(Buffer.from(payload,'base64url').toString());return {statusCode:200,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify({user,is_owner:!!process.env.OWNER_DISCORD_ID&&user.id===process.env.OWNER_DISCORD_ID})}}catch{return {statusCode:401,body:JSON.stringify({user:null})}}
};
