// TizenTube+ : 開発元の TizenTube を読み込んでから、手元の修正を重ねる
(function () {
  var UPSTREAM = 'https://cdn.jsdelivr.net/npm/@foxreis/tizentube/dist/userScript.js?v=' + Date.now();
  var sent = {};
  function log(kind, data) {
    var line = 'TT+ ' + kind + ' ' + JSON.stringify(data);
    if (sent[line]) return;
    sent[line] = 1;
    // テレビでは console.error だけが logcat に出る
    try { console.error(line.slice(0, 3000)); } catch (e) {}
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

  // YouTube は Trusted Types を要求するので、許される名前でポリシーを作って URL を渡す
  function trustedUrl(u) {
    if (!window.trustedTypes || !trustedTypes.createPolicy) return u;
    var names = ['ttplus', 'default', 'goog#html', 'youtube-trusted-types', 'ytlr'];
    for (var i = 0; i < names.length; i++) {
      try { return trustedTypes.createPolicy(names[i], { createScriptURL: function (x) { return x; } }).createScriptURL(u); } catch (e) {}
    }
    log('tt-policy-failed', {});
    return u;
  }
  var s = document.createElement('script');
  s.src = trustedUrl(UPSTREAM);
  s.onload = afterUpstream;
  s.onerror = function () { log('upstream-error', {}); };
  (document.head || document.documentElement).appendChild(s);
})();
