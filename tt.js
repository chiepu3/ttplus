// TizenTube+ : 開発元の TizenTube を読み込んでから、手元の修正（overlay）を重ねる
(function () {
  var UPSTREAM = 'https://cdn.jsdelivr.net/npm/@foxreis/tizentube/dist/userScript.js?v=' + Date.now();
  // 開発中だけ: 家のLANに置いた overlay と診断の受け口（Cobalt は私設アドレスへの接続を許す）
  var DEV = 'http://192.168.0.109:8814/';

  var policy = null;
  function trusted(kind, v) {
    if (!window.trustedTypes || !trustedTypes.createPolicy) return v;
    if (!policy) {
      var names = ['ttplus', 'default', 'goog#html'];
      for (var i = 0; i < names.length && !policy; i++) {
        try { policy = trustedTypes.createPolicy(names[i], { createScriptURL: function (x) { return x; }, createScript: function (x) { return x; } }); } catch (e) {}
      }
    }
    if (!policy) return v;
    return kind === 'url' ? policy.createScriptURL(v) : policy.createScript(v);
  }
  window.__ttplusTrusted = trusted;

  function diag(kind, data) {
    try { fetch(DEV + 'log', { method: 'POST', body: JSON.stringify({ t: new Date().toISOString(), kind: kind, data: data }) }).catch(function () {}); } catch (e) {}
  }
  window.__ttplusDiag = diag;
  window.addEventListener('error', function (e) { diag('error', { msg: String(e.message).slice(0, 300), src: String(e.filename || '').slice(0, 120), line: e.lineno }); });

  function runOverlay() {
    // 開発中の overlay がLANにあればそれを使う
    fetch(DEV + 'overlay.js', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : Promise.reject(r.status); }).then(function (code) {
      try { (0, eval)(trusted('script', code)); diag('dev-overlay', { ok: true }); } catch (e) { diag('dev-overlay', { err: String(e).slice(0, 300) }); }
    }).catch(function () { builtinOverlay(); });
  }

  function builtinOverlay() {
  }

  if (location.protocol !== 'https:') return; // スプラッシュ画面などでは何もしない
  var s = document.createElement('script');
  s.src = trusted('url', UPSTREAM);
  s.onload = function () { diag('upstream-loaded', { ua: navigator.userAgent.slice(0, 160) }); runOverlay(); };
  s.onerror = function () { diag('upstream-error', {}); runOverlay(); };
  (document.head || document.documentElement).appendChild(s);
})();
