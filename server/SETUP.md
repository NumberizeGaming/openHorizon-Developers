# Turning on anonymous posting

About 10 minutes, on Cloudflare's free plan. Button names may differ slightly if Cloudflare has moved things.

1. Sign up at https://dash.cloudflare.com/sign-up and confirm your email.
2. **Database:** go to **Storage & Databases > D1 SQL database > Create**. Name it `ohdev`.
   Open its **Console** tab, paste the line from `schema.sql`, and run it.
3. **Worker:** go to **Workers & Pages > Create**, pick the **Hello World** starter, name it `ohdev-comments` and deploy.
   Choose **Edit code**, delete what's there, paste all of `worker.js`, and deploy.
4. **Connect the database:** in the Worker, **Bindings > Add > D1 database**. Variable name `DB` (capitals), database `ohdev`.
5. **Admin key:** in the Worker, **Settings > Variables and Secrets > Add**. Type **Secret**, name `ADMIN_KEY`.
   For the value, make up a long password (16 characters or more) that you use nowhere else. Keep it to yourself.
6. Copy the Worker's address (it ends in `.workers.dev`). That address is not secret: send it to Claude,
   or put it between the quotes in `config.js`.

## Moderating

Open https://numberizegaming.github.io/openHorizon-Developers/admin.html and type your admin key.
New posts are outlined in yellow: **Approve** shows them on the site, **Delete** removes them.

## What gets stored

The nickname, the post, the time, and a scrambled form of the sender's IP address, used only to limit
flooding (5 posts an hour). No accounts, no cookies.
