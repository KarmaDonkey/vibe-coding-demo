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
 *
 * The key is never written into the repository. It only lives on the person's device.
 * Usage: <script src="kit/core.js"></script> then Kit.init({ name, icon, colour }).
 */
(function () {
  'use strict';

  // One storage slot for the whole demo site, so the test and main versions share the key.
  // Named clearly: every app under the same github.io address shares the browser's storage.
  var KEY_SLOT = 'vibe-coding-demo.chat-key';
  var SEEN_INSTALL = 'vibe-coding-demo.install-guide-closed';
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
  function showConnect() {
    var el = sheet(
      '<h2>Connect to the shared list</h2>' +
      '<p>This home-screen icon keeps its own storage, apart from Safari. Connect it once:</p>' +
      '<ol><li>Point the Camera at the QR code from the meeting. Press and hold the yellow link that appears, then tap <b>Copy Link</b>.</li>' +
      '<li>Come back here and tap <b>Paste</b>, then <b>Connect</b>.</li></ol>' +
      '<p class="kit-note">No QR code at hand? In Safari, open ' + esc(opts.name) + ' where it says <b>Live</b>, tap <b>About → 💻 Use it on your computer → Copy link</b>, and paste that.</p>' +
      '<label for="kitConnectText" class="kit-note">The app link</label>' +
      '<textarea id="kitConnectText" rows="3" style="width:100%;box-sizing:border-box;font:inherit" placeholder="https://…#db=…"></textarea>' +
      '<div class="kit-row"><button id="kitPaste" class="kit-quiet">Paste</button><button id="kitConnect">Connect</button><button class="kit-quiet" data-kit="close">Not now</button></div>'
    );
    var ta = el.querySelector('#kitConnectText');
    el.querySelector('#kitPaste').addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (t) { ta.value = t; }, function () { toast('Press and hold in the box, then tap Paste.'); });
      else toast('Press and hold in the box, then tap Paste.');
    });
    el.querySelector('#kitConnect').addEventListener('click', function () {
      var found = connectFromText(ta.value);
      if (found.indexOf('db') < 0) { toast('That link does not have the shared list in it. Copy the link from the QR code instead.'); return; }
      toast('Connected. Loading the shared list…');
      setTimeout(function () { location.reload(); }, 700);
    });
  }
  function showConnectBar() {
    if (document.getElementById('kitConnectBar')) return;
    var bar = document.createElement('div');
    bar.id = 'kitConnectBar';
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;left:10px;right:10px;top:calc(8px + env(safe-area-inset-top));z-index:3500;background:#fff4c2;color:#3a2e00;border:1px solid #e0b400;border-radius:12px;padding:10px 12px;font:14px/1.35 system-ui,-apple-system,sans-serif;display:flex;gap:10px;align-items:center;box-shadow:0 4px 16px rgba(0,0,0,.15)';
    bar.innerHTML = '<span style="flex:1"><b>Only on this phone.</b> Not connected to the shared list.</span>' +
      '<button style="font:inherit;font-weight:600;border:0;border-radius:999px;padding:8px 14px;background:#3a2e00;color:#fff">Connect</button>' +
      '<button aria-label="Close" style="font:inherit;border:0;background:none;color:#3a2e00;padding:6px">✕</button>';
    var b = bar.querySelectorAll('button');
    b[0].addEventListener('click', showConnect);
    b[1].addEventListener('click', function () { bar.remove(); });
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
    if (standalone && !getSetting('db')) setTimeout(showConnectBar, 800);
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
    showComputerLink: showComputerLink,
    sheet: sheet,
    closeSheet: closeSheet,
    toast: toast,
    copyText: copyText,
    esc: esc,
    isBlocked: function (text) { return isBlocked(text); },
    fingerprint: fingerprint
  };
})();
