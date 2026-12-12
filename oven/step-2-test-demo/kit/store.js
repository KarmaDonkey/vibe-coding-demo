/*
 * kit/store.js: a list of records that everyone with the app shares, or that stays on this
 * device when no shared store is set up.
 *
 * The shared store is a Firestore database (Google Firebase). Its project id arrives through
 * the QR code (#db=<project id>), like the chat key, and is kept on the device: it is never
 * written into the repository. Without it, the list is saved on this device only.
 *
 * Usage (after kit/core.js):
 *   var list = KitStore.list({
 *     name: 'committee-radar-test',          // one name per app and version
 *     seed: function () { return [...] },    // the sample records, used when the list is empty
 *     onChange: function (items) { ... }     // called when someone (here or elsewhere) changes it
 *   });
 *   list.items()       the records now (each has an id)
 *   list.put(record)   add or replace one record
 *   list.remove(id)    delete one record
 *   list.reset()       start again with the sample records
 *   list.shared        true if the list is shared with everyone
 *   list.status()      'shared', 'offline' (shared, but no connection) or 'device'
 *
 * Records are checked with Kit.isBlocked before they are saved: refused names are never shared.
 */
(function () {
  'use strict';
  var POLL_MS = 4000;

  function list(o) {
    var name = String(o.name || 'app').toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 40);
    var LOCAL = name.replace(/-test$/, '') + (/-test$/.test(name) ? '-test' : '') + '.bookings';
    if (o.localSlot) LOCAL = o.localSlot;
    var project = window.Kit && Kit.getSetting ? Kit.getSetting('db') : null;
    if (project && !/^[a-z0-9-]{4,40}$/.test(project)) project = null;
    var base = project ? 'https://firestore.googleapis.com/v1/projects/' + project + '/databases/(default)/documents/' + name : null;
    var state = project ? 'shared' : 'device', warned = false, last = '';

    function seed() { return (o.seed ? o.seed() : []).map(function (r) { return Object.assign({}, r); }); }
    function readLocal() {
      try { var x = JSON.parse(localStorage.getItem(LOCAL) || 'null'); if (Array.isArray(x)) return x; } catch (e) { /* fall back */ }
      return null;
    }
    function writeLocal() { try { localStorage.setItem(LOCAL, JSON.stringify(items)); } catch (e) { /* full or private */ } }
    var items = readLocal() || seed();

    function changed(fromRemote) {
      var now = JSON.stringify(items);
      if (now === last) return;
      last = now; writeLocal();
      if (o.onChange) o.onChange(items.slice(), fromRemote);
    }
    last = JSON.stringify(items);

    function blocked(r) { return window.Kit && Kit.isBlocked && Kit.isBlocked(JSON.stringify(r)); }
    function warn(text) { if (!warned && window.Kit) { warned = true; Kit.toast(text); } }

    // ---------- Firestore, through its plain web address (no library needed) ----------
    function request(method, path, body) {
      return fetch(base + (path || ''), {
        method: method,
        headers: body ? { 'content-type': 'application/json' } : {},
        body: body ? JSON.stringify(body) : undefined
      }).then(function (res) {
        if (!res.ok) { var err = new Error('Shared store: ' + res.status); err.status = res.status; throw err; }
        return res.status === 204 ? null : res.json();
      });
    }
    function fetchAll(token, acc) {
      return request('GET', '?pageSize=300' + (token ? '&pageToken=' + encodeURIComponent(token) : '')).then(function (r) {
        (r && r.documents || []).forEach(function (d) {
          try { var x = JSON.parse(d.fields.json.stringValue); if (x && x.id && String(x.id).charAt(0) !== '_') acc.push(x); } catch (e) { /* skip a broken record */ }
        });
        return r && r.nextPageToken ? fetchAll(r.nextPageToken, acc) : acc;
      });
    }
    function send(r) {
      return request('PATCH', '/' + encodeURIComponent(r.id), {
        fields: { json: { stringValue: JSON.stringify(r) }, updated: { timestampValue: new Date().toISOString() } }
      });
    }
    function drop(id) { return request('DELETE', '/' + encodeURIComponent(id)); }
    // A tiny record that changes whenever the list changes. Each phone reads only this one
    // every few seconds, and the whole list only when it has changed: this keeps the free
    // quota of the database (reads per day) for many phones.
    var token = null;
    function bump() { return send({ id: '_changed', t: Date.now() + '-' + Math.random().toString(36).slice(2, 8) }).catch(function () { /* next change bumps it */ }); }
    function readToken() {
      return request('GET', '/_changed').then(function (d) { return d.fields.json.stringValue; }, function (e) { if (e.status === 404) return 'none'; throw e; });
    }

    // Local changes still on their way, so a read that crosses them does not undo them.
    var seeded = false, busy = false, gen = 0, pending = {};
    function pull() {
      if (!base || busy || document.hidden) return;
      busy = true;
      var startGen = gen, newToken;
      readToken().then(function (t) {
        if (t === token && seeded) return null;   // nothing new
        newToken = t;
        return fetchAll(null, []);
      }).then(function (remote) {
        if (!remote) return;
        token = newToken;
        if (gen !== startGen) return;      // changed here meanwhile: the next read is fresher
        if (state !== 'shared') { state = 'shared'; if (o.onChange) o.onChange(items.slice(), true); }
        warned = false;
        if (!remote.length && !seeded) {     // an empty shared list: start it with the samples
          seeded = true;
          items = seed(); changed(true);
          return Promise.all(items.map(send)).then(bump);
        }
        seeded = true;
        remote = remote.filter(function (r) { return !(r.id in pending); })
          .concat(Object.keys(pending).map(function (id) { return pending[id]; }).filter(Boolean));
        remote.sort(function (a, b) { return String(a.id) < String(b.id) ? -1 : 1; });
        var order = items.map(function (r) { return r.id; });
        remote.sort(function (a, b) {        // keep this device's order, new ones last
          var i = order.indexOf(a.id), j = order.indexOf(b.id);
          return (i < 0 ? 1e9 : i) - (j < 0 ? 1e9 : j);
        });
        items = remote; changed(true);
      }).catch(function () {
        if (state === 'shared') { state = 'offline'; if (o.onChange) o.onChange(items.slice(), true); }
        warn('No connection to the shared bookings. Showing the copy on this device.');
      }).then(function () { busy = false; });
    }
    if (base) {
      pull();
      setInterval(pull, POLL_MS);
      document.addEventListener('visibilitychange', pull);
      window.addEventListener('focus', pull);
    }

    function failed() { warn('Not shared: no connection. It is saved on this device for now.'); }

    return {
      shared: !!base,
      status: function () { return state; },
      items: function () { return items.slice(); },
      put: function (r) {
        if (blocked(r)) { if (window.Kit) Kit.toast('Real names are not allowed here. Utopia uses made-up data only.'); return false; }
        var found = false;
        items = items.map(function (x) { if (x.id === r.id) { found = true; return r; } return x; });
        if (!found) items.push(r);
        changed(false); gen++;
        if (base) { pending[r.id] = r; send(r).then(function () { delete pending[r.id]; bump(); }, function () { delete pending[r.id]; failed(); }); }
        return true;
      },
      remove: function (id) {
        items = items.filter(function (x) { return x.id !== id; });
        changed(false); gen++;
        if (base) { pending[id] = null; drop(id).then(function () { delete pending[id]; bump(); }, function () { delete pending[id]; failed(); }); }
      },
      reset: function () {
        var old = items.map(function (r) { return r.id; });
        items = seed(); changed(false); gen++;
        if (!base) return;
        var keep = items.map(function (r) { return r.id; });
        Promise.all(old.filter(function (id) { return keep.indexOf(id) < 0; }).map(drop).concat(items.map(send))).then(bump, failed);
      }
    };
  }

  window.KitStore = { list: list };
})();
