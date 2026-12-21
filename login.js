const crypto = require('crypto');
exports.handler = async event => {
  if (event.queryStringParameters?.consent !== '1') return { statusCode:400, body:'Please accept the privacy notice before signing in.' };
  const id = process.env.DISCORD_CLIENT_ID;
  const redirect = process.env.DISCORD_REDIRECT_URI;
  if (!id || !redirect) return { statusCode:503, body:'Discord OAuth2 is not configured.' };
  const state = crypto.randomBytes(24).toString('hex');
  const cookies = [
    `oauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    'oauth_consent=1; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600'
  ];
  const url = new URL('https://discord.com/oauth2/authorize');
  url.search = new URLSearchParams({ client_id:id, response_type:'code', redirect_uri:redirect, scope:'identify email', state }).toString();
  return { statusCode:302, headers:{ Location:url.toString(), 'Set-Cookie':cookies } };
};
