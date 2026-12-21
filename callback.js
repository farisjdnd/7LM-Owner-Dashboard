const crypto = require('crypto');
const { getStore } = require('@netlify/blobs');
const enc = x => Buffer.from(JSON.stringify(x)).toString('base64url');
function sign(value, secret) { return crypto.createHmac('sha256', secret).update(value).digest('base64url'); }
exports.handler = async event => {
  const q = event.queryStringParameters || {};
  const cookies = Object.fromEntries((event.headers.cookie || '').split(';').map(x => { const i=x.trim().indexOf('='); return i<0?[x.trim(),'']:[x.trim().slice(0,i),x.trim().slice(i+1)]; }));
  const secret = process.env.SESSION_SECRET;
  if (!q.code || !q.state || q.state !== cookies.oauth_state || cookies.oauth_consent !== '1' || !secret) return { statusCode: 400, body: 'Invalid OAuth2 callback or consent missing.' };
  const form = new URLSearchParams({ client_id:process.env.DISCORD_CLIENT_ID, client_secret:process.env.DISCORD_CLIENT_SECRET, grant_type:'authorization_code', code:q.code, redirect_uri:process.env.DISCORD_REDIRECT_URI });
  try {
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', { method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:form });
    if (!tokenRes.ok) throw new Error('Token exchange failed');
    const token = await tokenRes.json();
    const userRes = await fetch('https://discord.com/api/users/@me', { headers:{Authorization:`Bearer ${token.access_token}`} });
    if (!userRes.ok) throw new Error('User lookup failed');
    const u = await userRes.json();
    const user = { id:u.id, username:u.username, global_name:u.global_name||null, email:u.email||null, avatar_url:u.avatar?`https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=128`:null, login_at:new Date().toISOString() };
    // Store only the disclosed profile fields needed by the owner dashboard; never store OAuth tokens.
    const store = getStore('7lm-discord-users');
    await store.setJSON(`users/${user.id}`, user);
    const payload = enc(user), value = `${payload}.${sign(payload, secret)}`;
    return { statusCode:302, headers:{ Location:'/', 'Set-Cookie':[
      `session=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400`,
      'oauth_state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
      'oauth_consent=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0'
    ]}};
  } catch (e) { return { statusCode:502, body:'Discord sign-in or profile storage failed. Please try again.' }; }
};
