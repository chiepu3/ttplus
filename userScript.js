// TizenTube+ : 開発元の TizenTube を読み込んでから、手元の修正を重ねる
(function () {
  var UPSTREAM = 'https://cdn.jsdelivr.net/npm/@foxreis/tizentube/dist/userScript.js?v=' + Date.now();
  var LOG = 'https://ttplus.ep3works.workers.dev/log';
  var sent = {};
  function log(kind, data) {
    var line = 'TT+ ' + kind + ' ' + JSON.stringify(data);
    if (sent[line]) return;
    sent[line] = 1;
    try { console.log(line.slice(0, 3000)); } catch (e) {}
    try { fetch(LOG, { method: 'POST', body: JSON.stringify({ t: new Date().toISOString(), kind: kind, data: data }) }).catch(function () {}); } catch (e) {}
  }
  window.addEventListener('error', function (e) { log('error', { msg: String(e.message).slice(0, 300), src: String(e.filename || '').slice(0, 120), line: e.lineno }); });
  window.addEventListener('unhandledrejection', function (e) { log('rejection', { msg: String(e.reason && (e.reason.stack || e.reason)).slice(0, 500) }); });

  function probe() {
    var y = window._yttv || {};
    var pac = document.querySelector('ytlr-player-actions-container');
    log('probe', {
      yttvKeys: Object.keys(y).length,
      featured: Object.keys(y).filter(function (k) { try { return typeof y[k] === 'function' && y[k].toString().indexOf('TRANSPORT_CONTROLS_BUTTON_TYPE_FEATURED_ACTION') >= 0; } catch (e) { return false; } }),
      wrapped: Object.keys(y).filter(function (k) { try { return typeof y[k] === 'function' && y[k].toString().indexOf('TT_SPEED_SETTINGS_SHOW') >= 0; } catch (e) { return false; } }),
      pac: !!pac,
      groups: pac ? Array.prototype.map.call(pac.querySelectorAll('.clJQEe'), function (g) { return Array.prototype.map.call(g.querySelectorAll('[aria-label]'), function (x) { return x.getAttribute('aria-label').slice(0, 30); }); }) : null
    });
  }

  function afterUpstream() {
    log('loaded', { ua: navigator.userAgent.slice(0, 160) });
    setTimeout(probe, 3000);
    setInterval(probe, 15000);
  }

  var s = document.createElement('script');
  s.src = UPSTREAM;
  s.onload = afterUpstream;
  s.onerror = function () { log('upstream-error', {}); };
  (document.head || document.documentElement).appendChild(s);
})();
