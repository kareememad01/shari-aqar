# Telegram lead notifications

## Status: live

- Bot: `@shari_aqar_leads_bot` (Shari Aqar Leads), created via @BotFather
  on Kareem's Telegram account and started by Kareem.
- Worker: `shari-aqar-telegram` on Cloudflare (free tier),
  https://shari-aqar-telegram.kareememad12007925.workers.dev
- Secrets `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are stored as
  encrypted Worker secrets in Cloudflare. They are never in this repo.
- Site hook: `../telegram-notify.js`, loaded by `../index.html`. It
  fires after the lead gate shows its success panel (i.e. after
  Firestore accepts the lead) and POSTs the lead to the Worker.
- Deployment: Workers Builds is connected to this repo (`main`,
  `npx wrangler deploy`, config in `../wrangler.toml`), so pushing to
  `main` redeploys the Worker automatically.

## Why a Worker is needed

The site is static and public (GitHub Pages) and leads are saved to
Firestore from the browser. A Telegram bot token placed in any
committed file would be visible to everyone, and anyone could then
send messages as the bot. The Worker holds the token as an encrypted
secret; the public site only knows the Worker's URL. Firebase Cloud
Functions would also work but require the paid Blaze plan.

## How it works

1. Visitor signs in with Google and submits the lead form.
2. Lead is saved to Firestore as before; success panel appears.
3. `telegram-notify.js` POSTs name/phone/area/purpose/budget to the
   Worker. Notification failure never blocks the lead.
4. Worker checks the Origin is the site, validates name and Egyptian
   mobile format, then calls Telegram `sendMessage` to Kareem.

Note: Origin checks stop other websites, but a public endpoint can
still be called directly with a forged Origin header. If fake-lead
spam ever appears, add a Cloudflare rate-limiting rule for the
Worker (for example 10 requests/minute per IP).

## If the token ever leaks

Send `/revoke` to @BotFather for this bot, then update the
`TELEGRAM_BOT_TOKEN` secret in Cloudflare (Worker > Settings >
Variables and secrets). No site change needed.

## Rebuilding from scratch

1. @BotFather: `/newbot`, name `Shari Aqar Leads`, username ending
   in `bot`. Keep the token secret.
2. Open the bot, press Start, then read the chat id from
   `https://api.telegram.org/bot<TOKEN>/getUpdates` in a private
   window (close it and clear that history entry afterwards).
3. Cloudflare: create Worker `shari-aqar-telegram`, connect this
   repo in Settings > Builds, add the two secrets above.
4. Put the Worker URL in `NOTIFY_URL` in `../telegram-notify.js`.
