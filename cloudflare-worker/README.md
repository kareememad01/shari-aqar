# Telegram lead notifications - setup

## Why a Worker is needed

The site is static and public (GitHub Pages) and leads are saved to
Firestore from the browser. A Telegram bot token placed in `index.html`
or any committed file would be visible to everyone, and anyone could
then send messages as the bot. So the token must live on a server.
The safest free option prepared here is a Cloudflare Worker (free tier
is far more than lead volume needs): the site calls the Worker URL,
and the Worker - holding the token as an encrypted secret - calls
Telegram. Firebase Cloud Functions would also work but require the
paid Blaze plan.

Status: code is ready but notifications are OFF until the steps below
are done. `NOTIFY_URL` in `../telegram-notify.js` is empty, so the
site behaves exactly as before.

## 1. Create the bot (Kareem's Telegram account)

1. In Telegram, open `@BotFather` and send `/newbot`.
2. Name: `Shari Aqar Leads`. Username must end in `bot`, for example
   `shari_aqar_leads_bot` (BotFather says if it is taken; pick another).
3. BotFather replies with a token. Treat it like a password: never
   paste it into this repo, a chat, or a screenshot.
4. Open the new bot and press Start (send `/start`). A bot cannot
   message Kareem until he has started it.

## 2. Get Kareem's chat id

After `/start`, in a private browser window open:
`https://api.telegram.org/bot<TOKEN>/getUpdates`
(replace `<TOKEN>`), find `"chat":{"id":...}` - that number is
`TELEGRAM_CHAT_ID`. Close the tab and clear that history entry,
because the URL contains the token.

## 3. Deploy the Worker (free)

1. Create/sign in to a Cloudflare account, then Workers & Pages >
   Create > Worker, name it `shari-aqar-telegram`.
2. Replace the sample code with `worker.js` from this folder, Deploy.
3. Worker > Settings > Variables and secrets > Add > Secret:
   - `TELEGRAM_BOT_TOKEN` = token from BotFather
   - `TELEGRAM_CHAT_ID` = numeric chat id from step 2
   Save and deploy again if prompted.
4. Recommended: add a Cloudflare rate-limiting rule for the Worker
   (for example 10 requests/minute per IP) to blunt fake-lead spam.
   The Worker already only accepts the site's origin and validates
   name and Egyptian mobile format, but a public endpoint can still
   be called directly with a forged Origin header.

## 4. Switch the site on

Put the Worker URL (public, not a secret), for example
`https://shari-aqar-telegram.<account>.workers.dev`, into
`NOTIFY_URL` in `../telegram-notify.js` and commit. GitHub Pages
publishes automatically.

## 5. Test

Submit a test lead on https://kareememad01.github.io/shari-aqar/
(Google sign-in, then the lead form). Kareem should receive a
"New lead - Shari Aqar" Telegram message, and the lead should also
appear in Firestore/admin as before. Notification failure never
blocks a lead: the form still saves to Firestore.

## If the token ever leaks

Send `/revoke` to @BotFather for this bot, then update the
`TELEGRAM_BOT_TOKEN` secret in Cloudflare. No site change needed.
