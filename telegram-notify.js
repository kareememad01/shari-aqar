/* Shari Aqar - Telegram lead notification (client hook)
   SECURITY: Never put a Telegram bot token in this file. This site is
   public and static (GitHub Pages), so anything here is visible to
   everyone. The token lives only as an encrypted secret in the
   Cloudflare Worker in cloudflare-worker/worker.js.
   To enable: deploy that Worker (see cloudflare-worker/README.md),
   then paste its public https URL below. Empty = notifications off,
   the site and lead form keep working exactly as before. */
(function () {
  'use strict';
  var NOTIFY_URL = ''; // e.g. 'https://shari-aqar-telegram.<account>.workers.dev'
  if (!NOTIFY_URL) return;

  function fieldValue(id) {
    var el = document.getElementById(id);
    if (!el) return '';
    if (el.tagName === 'SELECT' && el.selectedOptions && el.selectedOptions[0]) {
      return el.selectedOptions[0].textContent.trim();
    }
    return String(el.value || '').trim();
  }

  function start() {
    var done = document.getElementById('leadDone');
    if (!done) return;
    var sent = false;
    // The lead form shows #leadDone only after Firestore accepts the lead,
    // so notifying then means Telegram fires for saved leads only.
    new MutationObserver(function () {
      var visible = !done.classList.contains('hidden');
      if (!visible) { sent = false; return; }
      if (sent) return;
      sent = true;
      var payload = {
        name: fieldValue('leadName'),
        phone: fieldValue('leadPhone'),
        area: fieldValue('leadArea'),
        purpose: fieldValue('leadPurpose'),
        budget: fieldValue('leadBudget'),
        notes: fieldValue('leadNotes'),
        page: location.href,
        submittedAt: new Date().toISOString()
      };
      if (!payload.name || !payload.phone) return;
      try {
        fetch(NOTIFY_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          keepalive: true
        }).catch(function () { /* notification must never break the lead flow */ });
      } catch (e) { /* ignore */ }
    }).observe(done, { attributes: true, attributeFilter: ['class'] });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
