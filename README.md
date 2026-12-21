# 7LM Discord Manager

Arabic Discord OAuth2 site with a server-verified Owner dashboard.

## Deploy
Upload the contents of this folder to the existing Netlify site. Keep `netlify.toml`, `package.json`, and `netlify/functions/` together. Netlify installs `@netlify/blobs` for persistent user-profile storage.

## Netlify environment variables
- `DISCORD_CLIENT_ID`
- `DISCORD_CLIENT_SECRET`
- `DISCORD_REDIRECT_URI` — `https://YOUR-SITE.netlify.app/auth/discord/callback`
- `SESSION_SECRET` — long random secret (32+ random bytes)
- `OWNER_DISCORD_ID` — owner's Discord user ID
- `OWNER_PASSWORD_HASH` — scrypt hash, never the plain password

Generate a password hash locally with Node.js (replace `YOUR_PASSWORD`):

```js
const crypto = require('crypto');
const salt = crypto.randomBytes(16).toString('hex');
const hash = crypto.scryptSync('YOUR_PASSWORD', salt, 64).toString('hex');
console.log(`scrypt$${salt}$${hash}`);
```

Paste the printed value into Netlify's `OWNER_PASSWORD_HASH` environment variable. Do not send the password or hash in chat. Set the exact redirect URI in Discord Developer Portal > OAuth2 > Redirects.

## Privacy and security
The login page clearly asks users to agree before profile details are stored. The site stores only Discord user ID, username, display name, email (if returned by Discord), avatar URL, and latest login time in Netlify Blobs. OAuth access tokens are not stored. The owner dashboard requires BOTH the configured owner Discord account and the scrypt-verified owner password; the owner-only API checks both server-side. Sessions are HttpOnly and signed.

The dashboard lists users who sign in after this version is deployed and consent to storage. It cannot show users from earlier logins unless they sign in again. Users should be given a way to contact the site owner about their stored data before the site is made public.

Never collect or request a personal Discord user token. Server-copy functionality remains disabled until a legitimate Discord bot is configured with appropriate permissions and server-side authorization.
