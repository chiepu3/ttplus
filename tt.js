// TizenTube+ : 開発元の TizenTube を読み込んでから、手元の修正（overlay）を重ねる
(function () {
  var UPSTREAM = 'https://cdn.jsdelivr.net/npm/@foxreis/tizentube/dist/userScript.js?v=' + Date.now();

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

  // 調査用: 結果は localStorage に残し、adb の run-as で読み出す（テレビの console と外部への接続は使えない）
  function diag(kind, data) {
    try {
      var a = JSON.parse(localStorage['ttplus-diag'] || '[]');
      a.push({ t: new Date().toISOString(), kind: kind, data: data });
      localStorage['ttplus-diag'] = JSON.stringify(a.slice(-40));
    } catch (e) {}
  }
  window.__ttplusDiag = diag;
  window.addEventListener('error', function (e) { diag('error', { msg: String(e.message).slice(0, 300), src: String(e.filename || '').slice(0, 120), line: e.lineno }); });

  function runOverlay() {
    // 開発中の overlay がLANにあればそれを使う
    builtinOverlay();
  }

  function builtinOverlay() {
  function probe(tag) {
    var y = window._yttv || {};
    var keys = Object.keys(y);
    var pac = document.querySelector('ytlr-player-actions-container');
    diag('probe', {
      tag: tag, yttvKeys: keys.length,
      featured: keys.filter(function (k) { try { return typeof y[k] === 'function' && y[k].toString().indexOf('TRANSPORT_CONTROLS_BUTTON_TYPE_FEATURED_ACTION') >= 0; } catch (e) { return false; } }),
      wrapped: keys.filter(function (k) { try { return typeof y[k] === 'function' && y[k].toString().indexOf('TT_SPEED_SETTINGS_SHOW') >= 0; } catch (e) { return false; } }),
      engagement: keys.filter(function (k) { try { return typeof y[k] === 'function' && y[k].toString().indexOf('props.data.engagementActions') >= 0; } catch (e) { return false; } }).map(function (k) { return k + ':' + y[k].name + ':' + y[k].toString().length; }),
      video: !!document.querySelector('video'),
      inst: (function () {
        var i = pac && pac.__instance; if (!i) return null;
        return { isWrap: i instanceof (window._yttv || {}).kW, ctorLen: i.constructor.toString().length, faOwn: Object.prototype.hasOwnProperty.call(i, 'fa'), fa: String(i.fa).slice(0, 100), ownFns: Object.keys(i).filter(function (k) { return typeof i[k] === 'function'; }).join(',') };
      })(),
      pac: !!pac,
      groups: pac ? Array.prototype.map.call(pac.querySelectorAll('.clJQEe'), function (g) { return Array.prototype.map.call(g.querySelectorAll('[aria-label]'), function (x) { return x.getAttribute('aria-label').slice(0, 30); }); }) : null,
      cfg: (function () { try { var c = JSON.parse(localStorage['ytaf-configuration']); return [c.enableSpeedControlsButton, c.enableAIAskButton, c.enablePatchingVideoPlayer]; } catch (e) { return String(e); } })()
    });
  }
  // 元のクラス（ラッパーの prototype.constructor）のソースを1回だけ控える
  var kwTimer = setInterval(function () {
    var y = window._yttv || {};
    var k = Object.keys(y).find(function (k) { try { return typeof y[k] === 'function' && y[k].toString().indexOf('TT_SPEED_SETTINGS_SHOW') >= 0; } catch (e) { return false; } });
    if (!k) return;
    clearInterval(kwTimer);
    try { localStorage['ttplus-kw'] = String(y[k].prototype.constructor === y[k] ? 'same' : y[k].prototype.constructor.toString()); } catch (e) { localStorage['ttplus-kw'] = 'err ' + e; }
  }, 1000);
  probe('start');
  setInterval(function () { probe('tick'); }, 10000);
  }


  if (location.protocol !== 'https:') return; // スプラッシュ画面などでは何もしない
  var s = document.createElement('script');
  s.src = trusted('url', UPSTREAM);
  s.onload = function () { diag('upstream-loaded', { ua: navigator.userAgent.slice(0, 160) }); runOverlay(); };
  s.onerror = function () { diag('upstream-error', {}); runOverlay(); };
  (document.head || document.documentElement).appendChild(s);
})();
