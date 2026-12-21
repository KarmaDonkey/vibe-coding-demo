/*
 * kit/core.js: the shared platform layer for the apps in this repository.
 *
 * What it does, for any app that includes it:
 *   - Detects the device and sets <html data-device="phone|tablet|desktop"> and
 *     data-standalone="yes|no", so the app's CSS can change layout.
 *   - Picks up settings that arrive after # in the address (#key=... for the chat key,
 *     db=... for the shared store), stores them on this device and removes them from the
 *     address bar.
 *   - Shows a short guide on iPhone: how to save the app to the home screen.
 *   - Offers "Use it on your computer": copies or shares a link (with the chat key,
 *     if there is one) that the person can send to themselves and open at home.
 *   - Makes a home-screen icon from the app's emoji and colour.
 *   - Connect: paste the app link, or on a computer a screenshot of the QR code, to join the
 *     shared list. The picture is read in the browser; nothing is sent anywhere.
 *   - Show the QR code (computers): a small 🔳 button at the top right, or the Q key, shows a
 *     big QR code of this app with this computer's connection, for a screen shared in a
 *     meeting. Switches between the main and the test version. Kit.showQr(); hide the button
 *     with Kit.init({ qrButton: false }). The QR maker is kit/qrcode.js (MIT), loaded on demand.
 *   - A small link to the other version (top right on computers, bottom left on phones): "🧪 Test version" in the main version (always; a tap before test/ exists says it is not ready yet),
 *     "↩ Live version" in the test version. Kit.init({ versionLink: false }) hides it.
 *
 *   - Themes (kit/theme.css, loaded by itself): the "Warm" theme is always in the package and the
 *     calm phone basics apply to every app. The default is <html data-theme="…">: "warm", or
 *     "own" for the app's own look (also when the attribute is missing). Kit.init({ themes: [{ id: 'own', name: '…' }] }) names the
 *     app's looks; Kit.themeButtons() gives the buttons for the More page; Kit.setTheme(id).
 *
 * The key is never written into the repository. It only lives on the person's device.
 * Usage: <script src="kit/core.js"></script> then Kit.init({ name, icon, colour }).
 */
(function () {
  'use strict';
  var KIT_SRC = (document.currentScript && document.currentScript.src) || '';

  // ---------- Themes: kit/theme.css, the default from <html data-theme>, the choice on the device ----------
  var THEME_SLOT = 'vibe-coding-demo.theme', HTML_THEME = document.documentElement.getAttribute('data-theme') || 'own';
  try {
    var themeCss = document.createElement('link'); themeCss.rel = 'stylesheet'; themeCss.id = 'kitThemeCss';
    themeCss.href = new URL('theme.css', KIT_SRC || location.href).href; document.head.appendChild(themeCss);
  } catch (e) { /* no theme file: the app's own look */ }
  (function () { var t = null; try { t = localStorage.getItem(THEME_SLOT); } catch (e) { /* none */ } document.documentElement.setAttribute('data-theme', t || HTML_THEME); })();
  function themeList() {
    var l = (opts.themes || []).slice();
    if (!l.some(function (t) { return t.id === 'own'; }) && HTML_THEME === 'own') l.unshift({ id: 'own', name: 'Own' });
    if (!l.some(function (t) { return t.id === 'warm'; })) l.push({ id: 'warm', name: 'Warm' });
    return l;
  }
  function setTheme(id) {
    document.documentElement.setAttribute('data-theme', id);
    try { localStorage.setItem(THEME_SLOT, id); } catch (e) { /* this visit only */ }
    document.querySelectorAll('[data-theme-pick]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-pick') === id)); });
  }
  function themeButtons() {
    var cur = document.documentElement.getAttribute('data-theme');
    return '<div class="kit-themes" role="group" aria-label="Theme">' + themeList().map(function (t) {
      return '<button type="button" data-theme-pick="' + esc(t.id) + '" aria-pressed="' + (t.id === cur) + '">' + esc(t.name) + (t.id === HTML_THEME ? ' (default)' : '') + '</button>';
    }).join('') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-theme-pick]');
    if (b) setTheme(b.getAttribute('data-theme-pick'));
  });

  // One storage slot for the whole demo site, so the test and main versions share the key.
  // Named clearly: every app under the same github.io address shares the browser's storage.
  var KEY_SLOT = 'vibe-coding-demo.chat-key';
  var SEEN_INSTALL = 'vibe-coding-demo.install-guide-closed';
  var BAR_CLOSED = 'vibe-coding-demo.connect-bar-closed';
  // Settings that may arrive after # in the address (from the QR code), and where each is kept.
  var SLOTS = { key: KEY_SLOT, db: 'vibe-coding-demo.shared-store' };

  var ua = navigator.userAgent || '';
  var isIPhone = /iPhone|iPod/.test(ua);
  var isIPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var isAndroidPhone = /Android/.test(ua) && /Mobile/.test(ua);
  var standalone = window.navigator.standalone === true ||
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);

  function deviceType() {
    if (isIPhone || isAndroidPhone) return 'phone';
    if (isIPad) return 'tablet';
    var narrow = window.matchMedia && window.matchMedia('(max-width: 700px)').matches;
    var touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (narrow && touch) return 'phone';
    return 'desktop';
  }

  // ---------- The chat key ----------

  var sessionSettings = {}, installPending = false;
  function readSettingsFromAddress() {
    // Settings can also arrive in the query (?db=...&key=...&install=1): the home-screen guide
    // reloads the page that way, because iOS reliably keeps the query in the icon it saves.
    var q = location.search || '', keepQuery = /(?:^\?|&)install=1(?:&|$)/.test(q) && !standalone, qFound = false;
    Object.keys(SLOTS).forEach(function (name) {
      var m = q.match(new RegExp('(?:^\\?|&)' + name + '=([^&]+)'));
      if (!m) return;
      var value = decodeURIComponent(m[1]).trim();
      sessionSettings[name] = value; qFound = true;
      try { localStorage.setItem(SLOTS[name], value); } catch (e) { /* private mode: keep it for this visit */ }
    });
    if (keepQuery) installPending = true;
    else if (qFound || /(?:^\?|&)install=1/.test(q)) {
      var rest = q.replace(/^\?/, '').split('&').filter(function (kv) { var k = kv.split('=')[0]; return kv && !SLOTS[k] && k !== 'install'; }).join('&');
      history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    }
    var hash = location.hash || '', found = false;
    Object.keys(SLOTS).forEach(function (name) {
      var m = hash.match(new RegExp('(?:^#|&)' + name + '=([^&]+)'));
      if (!m) return;
      var value = decodeURIComponent(m[1]).trim();
      sessionSettings[name] = value; found = true;
      try { localStorage.setItem(SLOTS[name], value); } catch (e) { /* private mode: keep it for this visit */ }
      hash = hash.replace(new RegExp('(^#|&)' + name + '=[^&]+'), '$1').replace(/^#&/, '#').replace(/&&/g, '&').replace(/&$/, '');
    });
    // Remove the settings from the address bar (and from history), keep everything else.
    if (found) history.replaceState(null, '', location.pathname + location.search + (hash === '#' ? '' : hash));
  }

  function getSetting(name) {
    try { return localStorage.getItem(SLOTS[name]) || sessionSettings[name] || null; } catch (e) { return sessionSettings[name] || null; }
  }
  function getKey() { return getSetting('key'); }
  function forgetKey() {
    delete sessionSettings.key;
    try { localStorage.removeItem(KEY_SLOT); } catch (e) { /* nothing */ }
  }

  // The settings this device has, as they go after # in an address ('' if none).
  function settingsHash() {
    var parts = Object.keys(SLOTS).filter(getSetting).map(function (n) { return n + '=' + encodeURIComponent(getSetting(n)); });
    return parts.length ? '#' + parts.join('&') : '';
  }

  // The address of this app, with the chat key and shared store after # if this device has them.
  function linkWithKey() {
    return location.origin + location.pathname + settingsHash();
  }


  // ---------- Guard: names that must never be typed into the sandbox ----------
  // The demo uses made-up data only. Some real names (for example of real organisations) are
  // refused in every text field, in every app on this site, and in the chat. The repository is
  // public, so the names themselves are not written here: only a fingerprint of each (its length
  // and a hash of its letters). To add a name, add { n: length, h: hash } as made by fingerprint().
  /* guard:start */
  var BLOCKED = [{ n: 8, h: 0xf1405058 }];
  var LOOKALIKE = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', '$': 's' };
  function lettersOf(text) {
    return String(text == null ? '' : text).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[0134578@$]/g, function (c) { return LOOKALIKE[c]; }).replace(/[^a-z]/g, '');
  }
  function hashOf(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h;
  }
  function fingerprint(word) { var s = lettersOf(word); return { n: s.length, h: hashOf(s) }; }
  // True if the text contains a refused name anywhere, also with spaces, dots or look-alike digits.
  function isBlocked(text, list) {
    var s = lettersOf(text);
    return (list || BLOCKED).some(function (b) {
      for (var i = 0; i + b.n <= s.length; i++) if (hashOf(s.substr(i, b.n)) === b.h) return true;
      return false;
    });
  }
  /* guard:end */

  // Every text field: if a refused name is typed or pasted, put the field back as it was.
  var lastSafe = new WeakMap();
  function guardField(e) {
    var el = e.target;
    if (!el || !('value' in el) || !/^(INPUT|TEXTAREA)$/.test(el.tagName)) return;
    if (!isBlocked(el.value)) { lastSafe.set(el, el.value); return; }
    el.value = lastSafe.has(el) ? lastSafe.get(el) : '';
    toast('Real names are not allowed here. Utopia uses made-up data only.');
  }
  document.addEventListener('input', guardField, true);

  // ---------- Small helpers ----------

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toast(text) {
    var el = document.createElement('div');
    el.className = 'kit-toast';
    el.setAttribute('role', 'status');
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(function () { el.classList.add('kit-toast-out'); }, 2600);
    setTimeout(function () { el.remove(); }, 3200);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (ok, fail) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? ok() : fail(new Error('copy failed')); }
      catch (e) { fail(e); } finally { ta.remove(); }
    });
  }

  // ---------- Styles for the kit's own pieces ----------

  var CSS = '' +
    '.kit-toast{position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom));transform:translateX(-50%);background:#1f2430;color:#fff;padding:10px 16px;border-radius:999px;font:14px/1.3 system-ui,sans-serif;z-index:5000;box-shadow:0 4px 18px rgba(0,0,0,.25);transition:opacity .5s}' +
    '.kit-toast-out{opacity:0}' +
    '.kit-sheet-back{position:fixed;inset:0;background:rgba(10,14,22,.45);z-index:4000;display:flex;align-items:flex-end;justify-content:center}' +
    '[data-device=desktop] .kit-sheet-back{align-items:center}' +
    '.kit-sheet{background:var(--kit-surface,#fff);color:var(--kit-ink,#1b1f27);width:100%;max-width:460px;border-radius:18px 18px 0 0;padding:20px 20px calc(20px + env(safe-area-inset-bottom));font:15px/1.45 system-ui,-apple-system,sans-serif;box-shadow:0 -6px 30px rgba(0,0,0,.2);max-height:90vh;overflow:auto}' +
    '[data-device=desktop] .kit-sheet{border-radius:18px}' +
    '.kit-sheet h2{margin:0 0 6px;font-size:19px}' +
    '.kit-sheet ol{padding-left:22px;margin:10px 0}.kit-sheet li{margin:6px 0}' +
    '.kit-sheet .kit-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}' +
    '.kit-sheet button{font:inherit;border:0;border-radius:999px;padding:10px 16px;cursor:pointer;background:var(--kit-accent,#2f6df6);color:#fff}' +
    '.kit-sheet button.kit-quiet{background:rgba(127,127,127,.16);color:inherit}' +
    '.kit-sheet .kit-note{font-size:13px;opacity:.75;margin-top:10px}' +
    '.kit-share-icon{display:inline-block;vertical-align:-3px;width:18px;height:18px}' +
    '.kit-link{word-break:break-all;font:12px/1.4 ui-monospace,Menlo,monospace;background:rgba(127,127,127,.12);padding:8px 10px;border-radius:8px;margin-top:8px}';

  function injectCss() {
    if (document.getElementById('kit-css')) return;
    var st = document.createElement('style');
    st.id = 'kit-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  var SHARE_ICON = '<svg class="kit-share-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';

  function sheet(html) {
    closeSheet();
    var back = document.createElement('div');
    back.className = 'kit-sheet-back'; back.id = 'kitSheet';
    back.innerHTML = '<div class="kit-sheet" role="dialog" aria-modal="true">' + html + '</div>';
    back.addEventListener('click', function (e) {
      if (e.target === back || e.target.closest('[data-kit=close]')) closeSheet();
    });
    document.body.appendChild(back);
    return back;
  }
  function closeSheet() { var el = document.getElementById('kitSheet'); if (el) el.remove(); }

  // ---------- iPhone: save to the home screen ----------

  var opts = { name: 'This app', icon: '📡', colour: '#2f6df6' };

  function showInstallGuide(force) {
    if (!force) {
      if (!(isIPhone || isIPad) || standalone) return;
      try { if (localStorage.getItem(SEEN_INSTALL)) return; } catch (e) { /* show it */ }
    }
    // A home-screen app on iPhone has its own storage, separate from Safari. Reload the page with
    // the key and the shared list in the address (?…&install=1), so the icon you save carries them;
    // the app takes them out of the address the first time it opens from the home screen.
    if (settingsHash() && !standalone && !installPending) {
      location.replace(location.pathname + '?' + settingsHash().slice(1) + '&install=1' + location.hash);
      return;
    }
    // Each browser on iPhone has its own way to the same "Add to Home Screen".
    var browser = /EdgiOS/.test(ua) ? 'Edge' : /CriOS/.test(ua) ? 'Chrome' : /FxiOS/.test(ua) ? 'Firefox' : 'Safari';
    var first = browser === 'Safari'
      ? 'Tap the Share button ' + SHARE_ICON + ' at the bottom of Safari (on some iPhones it is at the top, or under <b>⋯</b>).'
      : browser === 'Firefox'
        ? 'Tap the menu <b>☰</b> at the bottom of Firefox, then <b>Share</b>.'
        : 'Tap the Share button ' + SHARE_ICON + ' in ' + browser + ' (at the top or bottom, or under <b>⋯</b>), then <b>More</b> (⋯) to open the iPhone\'s own share menu.';
    var el = sheet(
      '<h2>' + esc(opts.icon) + ' Put ' + esc(opts.name) + ' on your home screen</h2>' +
      '<p>It then opens like an app, full screen, with one tap.</p>' +
      '<ol>' +
      '<li>' + first + '</li>' +
      '<li>Scroll down and tap <b>Add to Home Screen</b>.</li>' +
      '<li>Tap <b>Add</b>. Then open ' + esc(opts.name) + ' from the new icon.</li>' +
      '</ol>' +
      (browser === 'Safari'
        ? '<p class="kit-note">Opened from another app, like the camera or Mail? Tap the compass icon or <b>Open in Safari</b> first.</p>'
        : '<p class="kit-note">Not there? A browser set up by your work may not allow it. Copy the address, paste it into Safari and add it from there. (QR codes open in your default browser: Settings → Apps → Default Apps.)</p>') +
      '<div class="kit-row"><button data-kit="close" id="kitInstallDone">Got it</button></div>'
    );
    el.querySelector('#kitInstallDone').addEventListener('click', function () {
      try { localStorage.setItem(SEEN_INSTALL, '1'); } catch (e) { /* fine */ }
    });
  }

  // ---------- Connect a home-screen icon by pasting the app link ----------
  // iOS does not always keep the address when it saves a home-screen icon. As a fallback, the
  // person copies the link in Safari (About → Use it on your computer → Copy link) and pastes it here.
  function connectFromText(text) {
    var found = [];
    Object.keys(SLOTS).forEach(function (name) {
      var m = String(text || '').match(new RegExp('[#?&]' + name + '=([^&#\\s]+)'));
      if (!m) return;
      var value = decodeURIComponent(m[1]).trim();
      sessionSettings[name] = value; found.push(name);
      try { localStorage.setItem(SLOTS[name], value); } catch (e) { /* private mode */ }
    });
    return found;
  }
  // ---------- Read a QR code from a picture (a screenshot pasted on a computer) ----------
  // Uses the browser's own reader where there is one, otherwise a small open-source reader (jsQR).
  var JSQR_URL = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
  var jsqrLoading = null;
  function loadJsQr() {
    if (window.jsQR) return Promise.resolve(window.jsQR);
    if (!jsqrLoading) jsqrLoading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = JSQR_URL; s.onload = function () { resolve(window.jsQR); };
      s.onerror = function () { jsqrLoading = null; reject(new Error('reader')); };
      document.head.appendChild(s);
    });
    return jsqrLoading;
  }
  function imageFromBlob(blob) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('image')); };
      img.src = url;
    });
  }
  function canvasAt(img, maxSide) {
    var w = img.naturalWidth, h = img.naturalHeight, f = Math.min(1, maxSide / Math.max(w, h));
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * f)); c.height = Math.max(1, Math.round(h * f));
    var g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  function decodeQr(blob) {
    return imageFromBlob(blob).then(function (img) {
      var sizes = [2000, 1000, 600];
      function viaJsQr() {
        return loadJsQr().then(function (jsQR) {
          for (var i = 0; i < sizes.length; i++) {
            var c = canvasAt(img, sizes[i]);
            var d = c.getContext('2d').getImageData(0, 0, c.width, c.height);
            var code = jsQR(d.data, c.width, c.height);
            if (code && code.data) return code.data;
          }
          return '';
        });
      }
      if ('BarcodeDetector' in window) {
        return Promise.resolve().then(function () {
          return new window.BarcodeDetector({ formats: ['qr_code'] }).detect(canvasAt(img, 2000));
        }).then(function (r) { return r && r[0] && r[0].rawValue ? r[0].rawValue : viaJsQr(); }, viaJsQr);
      }
      return viaJsQr();
    });
  }

  function showConnect() {
    var computer = deviceType() !== 'phone';
    var mac = /Mac/.test(navigator.platform || ua);
    var steps = computer
      ? '<p>Take a screenshot of the QR code from the meeting and paste it here. The app reads the code; nothing is sent anywhere.</p>' +
        '<ol><li>Screenshot the QR code: ' + (mac ? '<b>Cmd + Ctrl + Shift + 4</b>' : '<b>Windows + Shift + S</b>') + ', then drag around the code.</li>' +
        '<li>Click the box below and press ' + (mac ? '<b>Cmd + V</b>' : '<b>Ctrl + V</b>') + '. You can also drop a picture of the code on it, or choose a file.</li></ol>'
      : '<p>This home-screen icon keeps its own storage, apart from Safari. Connect it once:</p>' +
        '<ol><li>Point the Camera at the QR code from the meeting. Press and hold the yellow link that appears, then tap <b>Copy Link</b>.</li>' +
        '<li>Come back here and tap <b>Paste</b>, then <b>Connect</b>.</li></ol>' +
        '<p class="kit-note">No QR code at hand? In Safari, open ' + esc(opts.name) + ' where it says <b>Live</b>, tap <b>About → 💻 Use it on your computer → Copy link</b>, and paste that.</p>';
    var el = sheet(
      '<h2>Connect ' + (computer ? 'this computer' : '') + ' to the shared list</h2>' + steps +
      (computer
        ? '<div id="kitQrDrop" tabindex="0" role="button" aria-label="Paste or drop a picture of the QR code here" style="border:2px dashed rgba(127,127,127,.5);border-radius:12px;padding:22px 12px;text-align:center;cursor:pointer;margin:10px 0">' +
          '<b>Paste the QR code here</b><br><span class="kit-note" id="kitQrState">' + (mac ? 'Cmd' : 'Ctrl') + ' + V, drop a picture, or click to choose a file</span></div>' +
          '<input type="file" id="kitQrFile" accept="image/*" hidden>' +
          '<details><summary class="kit-note">Or paste the app link instead</summary>'
        : '') +
      '<label for="kitConnectText" class="kit-note">The app link</label>' +
      '<textarea id="kitConnectText" rows="3" style="width:100%;box-sizing:border-box;font:inherit" placeholder="https://…#db=…"></textarea>' +
      (computer ? '</details>' : '') +
      '<div class="kit-row"><button id="kitPaste" class="kit-quiet">Paste</button><button id="kitConnect">Connect</button><button class="kit-quiet" data-kit="close">Not now</button></div>'
    );
    var ta = el.querySelector('#kitConnectText');
    var drop = el.querySelector('#kitQrDrop'), state = el.querySelector('#kitQrState');

    function done(found) {
      if (found.indexOf('db') < 0) {
        toast(found.length ? 'Chat key saved, but there is no shared list in it. Use the QR code from the meeting.'
          : 'That does not have the shared list in it. Use the QR code from the meeting.');
        if (!found.length) return;
      } else toast('Connected. Loading the shared list…');
      setTimeout(function () { location.reload(); }, 700);
    }
    function fromImage(blob) {
      if (state) state.textContent = 'Reading the QR code…';
      decodeQr(blob).then(function (text) {
        if (!text) { if (state) state.textContent = 'No QR code found. Take the screenshot a little larger and try again.'; return; }
        // The code carries the chat key: connect straight away, never show it on screen.
        done(connectFromText(text));
      }, function () {
        if (state) state.textContent = 'Could not read the picture here. Paste the app link instead.';
      });
    }
    function imageIn(items) {
      for (var i = 0; items && i < items.length; i++) {
        var it = items[i];
        if (it.kind === 'file' && /^image\//.test(it.type)) return it.getAsFile();
        if (it instanceof Blob && /^image\//.test(it.type)) return it;
      }
      return null;
    }
    if (drop) {
      var file = el.querySelector('#kitQrFile');
      drop.addEventListener('click', function () { file.click(); });
      drop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } });
      file.addEventListener('change', function () { if (file.files[0]) fromImage(file.files[0]); });
      ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.style.borderColor = '#2f6df6'; }); });
      drop.addEventListener('dragleave', function () { drop.style.borderColor = ''; });
      drop.addEventListener('drop', function (e) {
        e.preventDefault(); drop.style.borderColor = '';
        var f = imageIn(e.dataTransfer && e.dataTransfer.files);
        if (f) fromImage(f); else if (state) state.textContent = 'That is not a picture. Drop a screenshot of the QR code.';
      });
      // Ctrl/Cmd + V anywhere in the sheet: a picture is read as a QR code; text goes into the link box.
      el.addEventListener('paste', function (e) {
        var img = imageIn(e.clipboardData && e.clipboardData.items);
        if (img) { e.preventDefault(); fromImage(img); }
        else if (e.target !== ta) {
          var t = e.clipboardData && e.clipboardData.getData('text');
          if (t) { e.preventDefault(); done(connectFromText(t)); }
        }
      });
      setTimeout(function () { drop.focus(); }, 50);
    }
    el.querySelector('#kitPaste').addEventListener('click', function () {
      var c = navigator.clipboard;
      if (computer && c && c.read) {
        c.read().then(function (items) {
          var it = items[0]; if (!it) throw new Error('empty');
          var t = it.types.filter(function (x) { return /^image\//.test(x); })[0];
          if (t) return it.getType(t).then(fromImage);
          return it.getType('text/plain').then(function (b) { return b.text(); }).then(function (txt) { done(connectFromText(txt)); });
        }).catch(function () { toast('Click the box and press ' + (mac ? 'Cmd' : 'Ctrl') + ' + V instead.'); });
        return;
      }
      if (c && c.readText) c.readText().then(function (t) { ta.value = t; }, function () { toast('Press and hold in the box, then tap Paste.'); });
      else toast('Press and hold in the box, then tap Paste.');
    });
    el.querySelector('#kitConnect').addEventListener('click', function () {
      done(connectFromText(ta.value));
    });
  }
  function showConnectBar() {
    if (document.getElementById('kitConnectBar')) return;
    var computer = deviceType() !== 'phone';
    var bar = document.createElement('div');
    bar.id = 'kitConnectBar';
    bar.setAttribute('role', 'status');
    bar.style.cssText = (computer ? 'position:fixed;left:50%;transform:translateX(-50%);bottom:16px;width:min(440px,calc(100% - 32px));box-sizing:border-box;' : 'position:fixed;left:10px;right:10px;top:calc(8px + env(safe-area-inset-top));') + 'z-index:3500;background:#fff4c2;color:#3a2e00;border:1px solid #e0b400;border-radius:12px;padding:10px 12px;font:14px/1.35 system-ui,-apple-system,sans-serif;display:flex;gap:10px;align-items:center;box-shadow:0 4px 16px rgba(0,0,0,.15)';
    bar.innerHTML = '<span style="flex:1"><b>Only on this ' + (computer ? 'computer' : 'phone') + '.</b> Not connected to the shared list.</span>' +
      '<button style="font:inherit;font-weight:600;border:0;border-radius:999px;padding:8px 14px;background:#3a2e00;color:#fff">Connect</button>' +
      '<button aria-label="Close" style="font:inherit;border:0;background:none;color:#3a2e00;padding:6px">✕</button>';
    var b = bar.querySelectorAll('button');
    b[0].addEventListener('click', showConnect);
    b[1].addEventListener('click', function () { bar.remove(); try { sessionStorage.setItem(BAR_CLOSED, '1'); } catch (e) { /* fine */ } });
    document.body.appendChild(bar);
  }

  // ---------- Use it on your computer ----------

  function showComputerLink() {
    var link = linkWithKey();
    var hasKey = !!getKey(), hasDb = !!getSetting('db');
    var canShare = !!navigator.share && (isIPhone || isIPad || isAndroidPhone);
    var el = sheet(
      '<h2>💻 Use ' + esc(opts.name) + ' on your computer</h2>' +
      '<p>Send this link to yourself, for example by email to your private address, and open it on your computer at home.</p>' +
      '<div class="kit-link" id="kitLink">' + esc(link.replace(/(key=)[^&]+/, '$1•••••')) + '</div>' +
      (hasKey || hasDb ? '<p class="kit-note">The link includes ' + (hasKey && hasDb ? 'the chat key and the shared bookings' : hasKey ? 'the chat key' : 'the shared bookings') + ', so it works the same on your computer. Keep it to yourself.</p>'
        : '<p class="kit-note">This browser is not on the shared list, so the link opens the app with its own bookings. Scan the QR code from the meeting first to share the list.</p>') +
      '<div class="kit-row">' +
      (canShare ? '<button id="kitShare">Send…</button>' : '') +
      '<button id="kitCopy"' + (canShare ? ' class="kit-quiet"' : '') + '>Copy link</button>' +
      '<button class="kit-quiet" data-kit="close">Close</button></div>'
    );
    el.querySelector('#kitCopy').addEventListener('click', function () {
      copyText(link).then(function () { toast('Link copied. Paste it into an email to yourself.'); closeSheet(); },
        function () { toast('Could not copy. Press and hold the link instead.'); });
    });
    var sh = el.querySelector('#kitShare');
    if (sh) sh.addEventListener('click', function () {
      navigator.share({ title: opts.name, text: opts.name + ': open this on your computer', url: link })
        .then(closeSheet, function () { /* cancelled */ });
    });
  }

  // ---------- Show the QR code (for a shared screen) ----------
  var qrLoading = null;
  function loadQrMaker() {
    if (window.qrcode) return Promise.resolve(window.qrcode);
    if (!qrLoading) qrLoading = new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = new URL('qrcode.js', KIT_SRC || location.href).href;
      s.onload = function () { window.qrcode ? ok(window.qrcode) : fail(new Error('no QR maker')); };
      s.onerror = function () { qrLoading = null; fail(new Error('QR maker did not load')); };
      document.head.appendChild(s);
    });
    return qrLoading;
  }
  function appAddresses() {
    // The app's own folder: the main version, and the test version under test/.
    var path = location.pathname.replace(/[^\/]*$/, '');
    var isTest = /\/test\/$/.test(path), root = isTest ? path.replace(/test\/$/, '') : path;
    return { isTest: isTest, main: location.origin + root, test: location.origin + root + 'test/' };
  }
  var qrWithKey = true;
  function showQr(which) {
    var a = appAddresses(), target = which || (a.isTest ? 'test' : 'main');
    var hasKey = !!getKey(), withKey = hasKey && qrWithKey;
    var hash = settingsHash();
    if (!withKey) hash = getSetting('db') ? '#db=' + encodeURIComponent(getSetting('db')) : '';
    var url = (target === 'test' ? a.test : a.main) + hash;
    var connected = !!getSetting('db');
    var old = document.getElementById('kitQr'); if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'kitQr';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'QR code');
    el.style.cssText = 'position:fixed;inset:0;z-index:6000;background:#fff;color:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font:18px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;padding:16px;box-sizing:border-box';
    var btn = 'font:inherit;font-size:15px;font-weight:600;border-radius:999px;padding:8px 16px;cursor:pointer;';
    el.innerHTML =
      '<div style="font-size:clamp(22px,3.2vw,38px);font-weight:700">Scan to open ' + esc(opts.name) + '</div>' +
      '<div id="kitQrImg" style="width:min(68vh,80vw);height:min(68vh,80vw);display:grid;place-items:center">Making the code…</div>' +
      '<div style="font-size:16px;color:#444">' + (target === 'test' ? '🧪 Test version' : 'Live version') +
        (connected ? ' · shared list' : ' · <b>not connected</b>: the code opens the app without the shared list') +
        (withKey ? ' · chat key included' : hasKey ? ' · without the chat key' : '') + '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">' +
        '<button data-q="main" style="' + btn + (target === 'main' ? 'background:#111;color:#fff;border:0' : 'background:#fff;color:#111;border:1px solid #bbb') + '">Live version</button>' +
        '<button data-q="test" style="' + btn + (target === 'test' ? 'background:#111;color:#fff;border:0' : 'background:#fff;color:#111;border:1px solid #bbb') + '">Test version</button>' +
        (hasKey ? '<button data-q="key" style="' + btn + 'background:#fff;color:#111;border:1px solid #bbb">' + (withKey ? 'Leave out the chat key' : 'Include the chat key') + '</button>' : '') +
        (connected ? '' : '<button data-q="connect" style="' + btn + 'background:#fff4c2;color:#3a2e00;border:1px solid #e0b400">Connect first</button>') +
        '<button data-q="close" style="' + btn + 'background:#fff;color:#111;border:1px solid #bbb">Close (Esc)</button>' +
      '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.q === 'close') return closeQr();
      if (b.dataset.q === 'connect') { closeQr(); return showConnect(); }
      if (b.dataset.q === 'key') { qrWithKey = !qrWithKey; return showQr(target); }
      showQr(b.dataset.q);
    });
    loadQrMaker().then(function (qrcode) {
      var qr = qrcode(0, 'M'); qr.addData(url); qr.make();
      var img = new Image(); img.alt = 'QR code for ' + opts.name;
      img.src = qr.createDataURL(8, 2);
      img.style.cssText = 'width:100%;height:100%;image-rendering:pixelated';
      var box = document.getElementById('kitQrImg'); if (box) { box.innerHTML = ''; box.appendChild(img); }
    }, function () { var box = document.getElementById('kitQrImg'); if (box) box.textContent = 'The QR code could not be made (no network?).'; });
  }
  function closeQr() { var el = document.getElementById('kitQr'); if (el) el.remove(); }
  function addQrButton() {
    if (document.getElementById('kitQrBtn')) return;
    var b = document.createElement('button');
    b.id = 'kitQrBtn'; b.type = 'button'; b.textContent = '🔳';
    b.title = 'Show the QR code (Q)'; b.setAttribute('aria-label', 'Show the QR code');
    b.style.cssText = 'position:fixed;right:14px;top:12px;z-index:2900;width:44px;height:44px;border-radius:50%;border:1px solid rgba(127,127,127,.35);background:rgba(255,255,255,.85);font-size:20px;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.15);opacity:.75';
    b.addEventListener('click', function () { showQr(); });
    document.body.appendChild(b);
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.getElementById('kitQr')) return closeQr();
    if ((e.key === 'q' || e.key === 'Q') && !e.ctrlKey && !e.metaKey && !e.altKey && opts.qrButton !== false && deviceType() !== 'phone') {
      var t = e.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
      if (!typing && !document.querySelector('.kit-sheet-back')) { e.preventDefault(); document.getElementById('kitQr') ? closeQr() : showQr(); }
    }
  });

  // ---------- Switch between the main and the test version ----------
  function addVersionLink() {
    if (document.getElementById('kitVersionLink')) return;
    var a = appAddresses(), phone = deviceType() === 'phone';
    function place(href, text, title) {
      var l = document.createElement('a');
      l.id = 'kitVersionLink'; l.href = href; l.title = title; l.setAttribute('aria-label', title);
      // On a phone only a small round icon (🧪 or ↩), so it never covers the content.
      l.textContent = phone ? text.split(' ')[0] : text;
      l.style.cssText = 'position:fixed;z-index:2900;' + (phone ? 'left:12px;bottom:calc(80px + env(safe-area-inset-bottom));width:40px;height:40px;padding:0;display:grid;place-items:center;font:600 18px/1 system-ui,-apple-system,sans-serif' : 'right:' + (opts.qrButton !== false ? '68px' : '14px') + ';top:18px;font:600 13px/1 system-ui,-apple-system,sans-serif;padding:9px 12px') +
        ';text-decoration:none;border-radius:999px;box-shadow:0 2px 10px rgba(0,0,0,.15);opacity:.85;' +
        (a.isTest ? 'background:#1f2430;color:#fff;border:1px solid #1f2430;opacity:.95' : 'background:#fff4c2;color:#3a2e00;border:1px solid #e0b400');
      document.body.appendChild(l);
    }
    if (a.isTest) return place(a.main, '↩ Live version', 'Go to the live version, the one everyone uses');
    // Always on show in the live version, so people already in the app can go straight to the
    // test version when it is announced. Before it exists, a tap says so instead of an error page.
    place(a.test, '🧪 Test version', 'Go to the test version');
    document.getElementById('kitVersionLink').addEventListener('click', function (e) {
      e.preventDefault();
      var href = this.href;
      fetch(href, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
        if (r.ok) location.href = href;
        else toast('The test version is not ready yet. Try again when it is announced.');
      }, function () { toast('No connection right now. Try again in a moment.'); });
    });
  }

  // ---------- Home-screen icon from the emoji ----------

  function setTouchIcon() {
    try {
      var c = document.createElement('canvas'); c.width = c.height = 180;
      var g = c.getContext('2d');
      g.fillStyle = opts.colour; g.fillRect(0, 0, 180, 180);
      g.font = '112px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(opts.icon, 90, 98);
      var url = c.toDataURL('image/png');
      var link = document.querySelector('link[rel="apple-touch-icon"]');
      if (!link) { link = document.createElement('link'); link.rel = 'apple-touch-icon'; document.head.appendChild(link); }
      link.href = url;
      var fav = document.querySelector('link[rel="icon"]');
      if (!fav) { fav = document.createElement('link'); fav.rel = 'icon'; document.head.appendChild(fav); }
      fav.href = url;
    } catch (e) { /* keep the static icon */ }
  }

  // ---------- Start ----------

  function init(o) {
    Object.keys(o || {}).forEach(function (k) { if (o[k] != null) opts[k] = o[k]; });
    // A theme chosen in another app on this site that this app does not have: back to the default.
    var cur = document.documentElement.getAttribute('data-theme');
    if (!themeList().some(function (t) { return t.id === cur; }) && cur !== HTML_THEME) document.documentElement.setAttribute('data-theme', HTML_THEME);
    injectCss();
    setTouchIcon();
    if (!document.querySelector('meta[name="apple-mobile-web-app-capable"]')) {
      [['apple-mobile-web-app-capable', 'yes'], ['mobile-web-app-capable', 'yes'],
        ['apple-mobile-web-app-title', opts.name], ['apple-mobile-web-app-status-bar-style', 'default']]
        .forEach(function (m) { var el = document.createElement('meta'); el.name = m[0]; el.content = m[1]; document.head.appendChild(el); });
    }
    // The home-screen guide no longer pops up by itself: work phones often open links in a
    // browser that cannot add to the home screen. Apps offer it as a button instead.
    if (opts.installGuide === true) setTimeout(function () { showInstallGuide(false); }, 900);
    // Back from the reload that put the settings in the address: show the steps again.
    if (installPending) setTimeout(function () { showInstallGuide(true); }, 400);
    // A home-screen icon without the shared list: offer to connect it.
    // On a computer, too: paste a screenshot of the QR code to join the shared list.
    var closed = false; try { closed = !!sessionStorage.getItem(BAR_CLOSED); } catch (e) { /* show it */ }
    if (opts.connectBar !== false && !getSetting('db') && !closed && (standalone || deviceType() !== 'phone')) setTimeout(showConnectBar, 800);
    if (opts.qrButton !== false && deviceType() !== 'phone') addQrButton();
    if (opts.versionLink !== false) addVersionLink();
  }

  readSettingsFromAddress();
  document.documentElement.dataset.device = deviceType();
  document.documentElement.dataset.standalone = standalone ? 'yes' : 'no';
  window.addEventListener('resize', function () { document.documentElement.dataset.device = deviceType(); });

  window.Kit = {
    init: init,
    device: function () { return document.documentElement.dataset.device; },
    isStandalone: function () { return standalone; },
    isIOS: function () { return isIPhone || isIPad; },
    getKey: getKey,
    getSetting: getSetting,
    forgetKey: forgetKey,
    linkWithKey: linkWithKey,
    showInstallGuide: function () { showInstallGuide(true); },
    showConnect: showConnect,
    showQr: showQr,
    showComputerLink: showComputerLink,
    setTheme: setTheme,
    theme: function () { return document.documentElement.getAttribute('data-theme'); },
    themeButtons: themeButtons,
    sheet: sheet,
    closeSheet: closeSheet,
    toast: toast,
    copyText: copyText,
    esc: esc,
    isBlocked: function (text) { return isBlocked(text); },
    fingerprint: fingerprint
  };
})();
