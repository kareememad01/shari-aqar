/* Shari Aqar - Telegram lead notification Worker (Cloudflare, free tier)
   Deploy this file as a Cloudflare Worker. Set these as encrypted
   Worker secrets (Settings > Variables and secrets > Add > Secret):
     TELEGRAM_BOT_TOKEN  - from @BotFather, never commit it anywhere
     TELEGRAM_CHAT_ID    - Kareem's numeric Telegram chat id with the bot
   The public site only calls this Worker's URL; it never sees the token.
   See README.md in this folder for the full setup steps. */

const ALLOWED_ORIGINS = new Set([
  'https://kareememad01.github.io'
]);

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin'
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status: status,
    headers: Object.assign({ 'Content-Type': 'application/json' }, corsHeaders(origin))
  });
}

function clean(value, maxLength) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (!ALLOWED_ORIGINS.has(origin)) {
      return json({ ok: false, error: 'forbidden origin' }, 403, origin || 'null');
    }
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== 'POST') {
      return json({ ok: false, error: 'method not allowed' }, 405, origin);
    }
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
      return json({ ok: false, error: 'notifications not configured' }, 503, origin);
    }

    let data;
    try {
      const raw = await request.text();
      if (raw.length > 4096) return json({ ok: false, error: 'payload too large' }, 413, origin);
      data = JSON.parse(raw);
    } catch (e) {
      return json({ ok: false, error: 'invalid json' }, 400, origin);
    }

    const lead = {
      name: clean(data.name, 80),
      phone: clean(data.phone, 20),
      area: clean(data.area, 80),
      purpose: clean(data.purpose, 40),
      budget: clean(data.budget, 40),
      notes: clean(data.notes, 500),
      page: clean(data.page, 200)
    };
    const digits = lead.phone.replace(/[\s-]/g, '');
    if (lead.name.length < 3 || !/^(\+20|0020|0)?1[0125]\d{8}$/.test(digits)) {
      return json({ ok: false, error: 'invalid lead' }, 400, origin);
    }

    const lines = [
      'New lead - Shari Aqar',
      'Name: ' + lead.name,
      'Phone: ' + lead.phone
    ];
    if (lead.area) lines.push('Area: ' + lead.area);
    if (lead.purpose) lines.push('Purpose: ' + lead.purpose);
    if (lead.budget) lines.push('Budget: ' + lead.budget);
    if (lead.notes) lines.push('Notes: ' + lead.notes);
    lines.push('Admin: https://kareememad01.github.io/shari-aqar/admin.html');

    const telegram = await fetch(
      'https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/sendMessage',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text: lines.join('\n'),
          disable_web_page_preview: true
        })
      }
    );
    if (!telegram.ok) {
      return json({ ok: false, error: 'telegram delivery failed' }, 502, origin);
    }
    return json({ ok: true }, 200, origin);
  }
};
