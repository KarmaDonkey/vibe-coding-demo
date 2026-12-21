/*
 * kit/pdf.js: turns a Markdown document into a real A4 PDF and shows it in a built-in viewer.
 *
 * Only the content has to be written: a Markdown file. This file does the rest.
 *   KitPdf.fromMarkdown(markdown, { title, subtitle, footer, accent }) -> Promise<Blob>
 *   KitPdf.view(blob, fileName)     full-screen viewer: zoom, share, download, print, close
 *   KitPdf.open(url, options)       fetch a .md file, build the PDF and show it
 *
 * Markdown supported: # ## ### headings, paragraphs, - and 1. lists, > notes, --- rules,
 * | tables |, **bold** and `code` inside text (shown as plain text in the PDF).
 * Diagrams: boxes in rows joined by arrows, written as a fenced block (``` diagram ... ```):
 *   row: *The app | one web page ; GitHub | the code    (Title | short line; boxes split by ;
 *                                                         a * in front fills the box orange)
 *   arrow: The app -> GitHub : label                     (-> one way, <-> both ways)
 *   caption: A line under the drawing
 * Colours: always the Warm palette (orange accent, soft sand and peach, charcoal text; no deep
 * brown), whatever theme the app uses. The accent option is kept for old calls but not used.
 * Libraries (jsPDF to draw, pdf.js to show) load from a CDN the first time they are needed.
 */
(function () {
  'use strict';

  var JSPDF_URL = 'https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js';
  var PDFJS_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
  var PDFJS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

  var loading = {};
  function loadScript(url, ready) {
    if (ready()) return Promise.resolve(ready());
    if (!loading[url]) {
      loading[url] = new Promise(function (ok, fail) {
        var s = document.createElement('script');
        s.src = url;
        s.onload = function () { ok(ready()); };
        s.onerror = function () { loading[url] = null; fail(new Error('Could not load the PDF tools. Check the internet connection.')); };
        document.head.appendChild(s);
      });
    }
    return loading[url];
  }
  function jsPDF() { return loadScript(JSPDF_URL, function () { return window.jspdf && window.jspdf.jsPDF; }); }
  function pdfjs() {
    return loadScript(PDFJS_URL, function () { return window.pdfjsLib; }).then(function (lib) {
      lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER; return lib;
    });
  }

  // ---------- Markdown to blocks (pure, also used by the tests) ----------

  function plain(s) {
    return String(s)
      .replace(/\*\*(.+?)\*\*/g, '$1').replace(/__(.+?)__/g, '$1')
      .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1$2').replace(/`([^`]+)`/g, '$1')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
      // The standard PDF fonts only have Latin-1: swap common characters for safe ones.
      .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
      .replace(/–/g, '-').replace(/—/g, ' - ').replace(/…/g, '...')
      .replace(/→/g, '->').replace(/←/g, '<-').replace(/≥/g, '>=').replace(/≤/g, '<=')
      .replace(/•/g, '-').replace(/✓|✅/g, 'Yes').replace(/❌/g, 'No')
      .replace(/[^\x00-\xFF]/g, '');
  }

  function parse(md) {
    var lines = String(md).replace(/\r\n?/g, '\n').split('\n');
    var blocks = [], para = [], i = 0;
    function flush() { if (para.length) { blocks.push({ type: 'p', text: plain(para.join(' ')) }); para = []; } }
    while (i < lines.length) {
      var line = lines[i], t = line.trim(), m;
      if (!t) { flush(); i++; continue; }
      if (/^```\s*diagram\s*$/i.test(t)) {
        flush(); i++;
        var dg = { type: 'diagram', rows: [], arrows: [], caption: '' };
        while (i < lines.length && !/^```/.test(lines[i].trim())) {
          var dl = lines[i].trim(), dm;
          if ((dm = dl.match(/^row:\s*(.*)$/i))) {
            dg.rows.push(dm[1].split(';').map(function (bx) {
              var parts = bx.split('|'), ti = parts[0].trim(), hot = ti.charAt(0) === '*';
              if (hot) ti = ti.slice(1).trim();
              return { title: plain(ti), sub: plain((parts[1] || '').trim()), hot: hot };
            }).filter(function (bx) { return bx.title; }));
          } else if ((dm = dl.match(/^arrow:\s*(.+?)\s*(<->|->)\s*(.+?)\s*(?::\s*(.*))?$/i))) {
            dg.arrows.push({ from: plain(dm[1]), to: plain(dm[3]), both: dm[2] === '<->', label: plain(dm[4] || '') });
          } else if ((dm = dl.match(/^caption:\s*(.*)$/i))) dg.caption = plain(dm[1]);
          i++;
        }
        i++;
        blocks.push(dg);
        continue;
      }
      if ((m = t.match(/^(#{1,3})\s+(.*)$/))) { flush(); blocks.push({ type: 'h' + m[1].length, text: plain(m[2]) }); i++; continue; }
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) { flush(); blocks.push({ type: 'hr' }); i++; continue; }
      if (/^\|.*\|$/.test(t)) {
        flush();
        var rows = [];
        while (i < lines.length && /^\|.*\|$/.test(lines[i].trim())) {
          var r = lines[i].trim();
          if (!/^\|[\s:|-]+\|$/.test(r)) rows.push(r.slice(1, -1).split('|').map(function (c) { return plain(c.trim()); }));
          i++;
        }
        blocks.push({ type: 'table', rows: rows });
        continue;
      }
      if ((m = t.match(/^([-*+]|\d+[.)])\s+(.*)$/))) {
        flush();
        var ordered = /\d/.test(m[1]), items = [];
        while (i < lines.length) {
          if ((m = lines[i].trim().match(/^([-*+]|\d+[.)])\s+(.*)$/))) { items.push(m[2]); i++; continue; }
          // An indented line right after an item continues that item.
          if (items.length && /^\s{2,}\S/.test(lines[i])) { items[items.length - 1] += ' ' + lines[i].trim(); i++; continue; }
          break;
        }
        items = items.map(plain);
        blocks.push({ type: ordered ? 'ol' : 'ul', items: items });
        continue;
      }
      if (/^>\s?/.test(t)) {
        flush();
        var q = [];
        while (i < lines.length && /^>\s?/.test(lines[i].trim())) { q.push(lines[i].trim().replace(/^>\s?/, '')); i++; }
        blocks.push({ type: 'note', text: plain(q.join(' ')) });
        continue;
      }
      para.push(t); i++;
    }
    flush();
    return blocks;
  }

  // ---------- Draw the PDF ----------

  function hexToRgb(h) {
    var m = String(h || '').match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [47, 109, 246];
  }

  // The documents' palette: Warm, with charcoal text instead of the theme's deep brown.
  var PAL = {
    band: [212, 82, 15],      // cover band and table headers (white text on it)
    head: [184, 71, 13],      // headings: a deeper orange, easy to read on white
    ink: [38, 38, 38],        // body text: charcoal
    note: [253, 231, 216],    // note boxes: peach
    zebra: [250, 242, 234],   // every other table row: soft sand
    line: [240, 226, 213],    // rules
    muted: [125, 125, 125]    // footer
  };

  function fromMarkdown(md, o) {
    o = o || {};
    return jsPDF().then(function (JsPDF) {
      var doc = new JsPDF({ unit: 'mm', format: 'a4' });
      var W = 210, H = 297, M = 20, CW = W - 2 * M, y = M;
      var accent = PAL.band, head = PAL.head, ink = PAL.ink;
      var blocks = parse(md);
      var title = plain(o.title || (blocks[0] && blocks[0].type === 'h1' ? blocks[0].text : 'Document'));
      if (blocks[0] && blocks[0].type === 'h1') blocks.shift();

      function need(h) { if (y + h > H - 18) { doc.addPage(); y = M; } }
      function text(str, size, style, indent, colour) {
        doc.setFont('helvetica', style || 'normal'); doc.setFontSize(size);
        doc.setTextColor.apply(doc, colour || ink);
        var lh = size * 0.42, x = M + (indent || 0);
        doc.splitTextToSize(str, CW - (indent || 0)).forEach(function (l) { need(lh); doc.text(l, x, y + lh * 0.8); y += lh; });
      }

      // A boxes-and-arrows drawing: rows of boxes, arrows between them, an optional caption.
      function drawDiagram(d) {
        var GAP = 17, ROWGAP = 15, PAD = 3, MAXW = 62, boxes = {};
        doc.setFontSize(8);
        var subLines = 1;
        d.rows.forEach(function (r) {
          var g = r.length > 3 ? 7 : GAP, w = Math.min(MAXW, (CW - (r.length - 1) * g) / r.length); r.gap = g;
          r.forEach(function (bx) { bx.w = w; bx.lines = bx.sub ? doc.splitTextToSize(bx.sub, w - 2 * PAD).slice(0, 3) : []; subLines = Math.max(subLines, bx.lines.length); });
        });
        var BH = 9 + subLines * 3.4 + 2;
        var total = d.rows.length * BH + (d.rows.length - 1) * ROWGAP + (d.caption ? 8 : 2);
        y += 2; need(total);
        var top = y;
        d.rows.forEach(function (r, ri) {
          var rowW = r.length * r[0].w + (r.length - 1) * r.gap, x = M + (CW - rowW) / 2;
          r.forEach(function (bx) {
            bx.x = x; bx.y = top + ri * (BH + ROWGAP); bx.h = BH; bx.row = ri; boxes[bx.title] = bx;
            if (bx.hot) { doc.setFillColor(accent[0], accent[1], accent[2]); doc.setDrawColor(accent[0], accent[1], accent[2]); }
            else { doc.setFillColor(PAL.note[0], PAL.note[1], PAL.note[2]); doc.setDrawColor(232, 180, 146); }
            doc.setLineWidth(0.4); doc.roundedRect(bx.x, bx.y, bx.w, BH, 2.5, 2.5, 'FD');
            doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
            doc.setTextColor.apply(doc, bx.hot ? [255, 255, 255] : head);
            doc.text(bx.title, bx.x + bx.w / 2, bx.y + 6.2, { align: 'center' });
            doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
            doc.setTextColor.apply(doc, bx.hot ? [255, 255, 255] : ink);
            bx.lines.forEach(function (l, n) { doc.text(l, bx.x + bx.w / 2, bx.y + 10.6 + n * 3.4, { align: 'center' }); });
            x += bx.w + r.gap;
          });
        });
        // Spread the ends of several arrows along the same edge of a box.
        var ends = {};
        function slot(bx, edge) { var k = bx.title + edge; ends[k] = ends[k] || { n: 0, i: 0 }; return ends[k]; }
        var plan = d.arrows.map(function (a) {
          var s = boxes[a.from], t = boxes[a.to];
          if (!s || !t) return null;
          var es = s.row === t.row ? (t.x > s.x ? 'r' : 'l') : (t.row > s.row ? 'b' : 't');
          var et = s.row === t.row ? (t.x > s.x ? 'l' : 'r') : (t.row > s.row ? 't' : 'b');
          slot(s, es).n++; slot(t, et).n++;
          return { a: a, s: s, t: t, es: es, et: et };
        }).filter(Boolean);
        function point(bx, edge) {
          var e = slot(bx, edge), f = (++e.i) / (e.n + 1);
          if (edge === 'b') return [bx.x + bx.w * f, bx.y + bx.h];
          if (edge === 't') return [bx.x + bx.w * f, bx.y];
          return [edge === 'r' ? bx.x + bx.w : bx.x, bx.y + bx.h / 2];
        }
        function head2(x1, y1, x2, y2) {
          var a = Math.atan2(y2 - y1, x2 - x1), L = 2.6, s = 0.45;
          doc.triangle(x2, y2, x2 - L * Math.cos(a - s), y2 - L * Math.sin(a - s), x2 - L * Math.cos(a + s), y2 - L * Math.sin(a + s), 'F');
        }
        doc.setDrawColor(110, 110, 110); doc.setFillColor(110, 110, 110); doc.setLineWidth(0.45);
        var labels = [];
        plan.forEach(function (p) {
          var A = point(p.s, p.es), B = point(p.t, p.et);
          // Boxes above each other: a straight arrow through the part they share.
          var lo = Math.max(p.s.x, p.t.x), hi = Math.min(p.s.x + p.s.w, p.t.x + p.t.w);
          if (p.es !== 'l' && p.es !== 'r' && hi - lo > 10) { A[0] = B[0] = (lo + hi) / 2; }
          doc.line(A[0], A[1], B[0], B[1]);
          head2(A[0], A[1], B[0], B[1]);
          if (p.a.both) head2(B[0], B[1], A[0], A[1]);
          if (p.a.label) labels.push([p.a.label, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - (A[1] === B[1] ? 3.2 : 0)]);
        });
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5);
        labels.forEach(function (l) {
          var w = doc.getTextWidth(l[0]) + 2.4;
          doc.setFillColor(255, 255, 255); doc.rect(l[1] - w / 2, l[2] - 2.4, w, 3.8, 'F');
          doc.setTextColor(90, 90, 90); doc.text(l[0], l[1], l[2] + 0.6, { align: 'center' });
        });
        y = top + d.rows.length * BH + (d.rows.length - 1) * ROWGAP;
        if (d.caption) { doc.setFont('helvetica', 'italic'); doc.setFontSize(8.5); doc.setTextColor(PAL.muted[0], PAL.muted[1], PAL.muted[2]); doc.text(d.caption, M + CW / 2, y + 5.5, { align: 'center' }); y += 8; }
        y += 4; doc.setLineWidth(0.2);
      }

      // Cover band
      doc.setFillColor(accent[0], accent[1], accent[2]); doc.rect(0, 0, W, 34, 'F');
      doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(20);
      doc.text(doc.splitTextToSize(title, CW)[0], M, 18);
      if (o.subtitle) { doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.text(plain(o.subtitle), M, 27); }
      y = 46;

      blocks.forEach(function (b) {
        if (b.type === 'h1') { y += 4; need(14); text(b.text, 16, 'bold', 0, head); y += 2; }
        else if (b.type === 'h2') { y += 4; need(12); text(b.text, 13.5, 'bold', 0, head); y += 1.5; }
        else if (b.type === 'h3') { y += 2; need(10); text(b.text, 11.5, 'bold'); y += 1; }
        else if (b.type === 'p') { text(b.text, 10.5); y += 2.5; }
        else if (b.type === 'ul' || b.type === 'ol') {
          b.items.forEach(function (it, n) {
            var mark = b.type === 'ol' ? (n + 1) + '.' : '-';
            need(5); doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(ink[0], ink[1], ink[2]);
            doc.text(mark, M + 1.5, y + 3.6); text(it, 10.5, 'normal', 7); y += 0.8;
          });
          y += 2;
        } else if (b.type === 'note') {
          var lines = doc.splitTextToSize(b.text, CW - 10), h = lines.length * 4.6 + 5;
          need(h); doc.setFillColor(PAL.note[0], PAL.note[1], PAL.note[2]); doc.rect(M, y, CW, h, 'F');
          doc.setFillColor(accent[0], accent[1], accent[2]); doc.rect(M, y, 1.4, h, 'F');
          doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(ink[0], ink[1], ink[2]);
          lines.forEach(function (l, n) { doc.text(l, M + 6, y + 6 + n * 4.6); }); y += h + 3;
        } else if (b.type === 'hr') { need(6); doc.setDrawColor(PAL.line[0], PAL.line[1], PAL.line[2]); doc.line(M, y + 2, M + CW, y + 2); y += 6; }
        else if (b.type === 'diagram' && b.rows.length) drawDiagram(b);
        else if (b.type === 'table' && b.rows.length) {
          var cols = Math.max.apply(null, b.rows.map(function (r) { return r.length; }));
          var cw = CW / cols;
          b.rows.forEach(function (r, ri) {
            doc.setFontSize(9.5); doc.setFont('helvetica', ri === 0 ? 'bold' : 'normal');
            var cells = []; for (var c = 0; c < cols; c++) cells.push(doc.splitTextToSize(r[c] || '', cw - 3));
            var rh = Math.max.apply(null, cells.map(function (l) { return l.length; })) * 4.1 + 3;
            need(rh);
            if (ri === 0) { doc.setFillColor(accent[0], accent[1], accent[2]); doc.rect(M, y, CW, rh, 'F'); doc.setTextColor(255, 255, 255); }
            else { if (ri % 2 === 0) { doc.setFillColor(PAL.zebra[0], PAL.zebra[1], PAL.zebra[2]); doc.rect(M, y, CW, rh, 'F'); } doc.setTextColor(ink[0], ink[1], ink[2]); }
            cells.forEach(function (l, c) { l.forEach(function (s, n) { doc.text(s, M + c * cw + 1.5, y + 4.6 + n * 4.1); }); });
            y += rh;
          });
          y += 4;
        }
      });

      var pages = doc.getNumberOfPages(), foot = plain(o.footer || '');
      for (var p = 1; p <= pages; p++) {
        doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(PAL.muted[0], PAL.muted[1], PAL.muted[2]);
        if (foot) doc.text(foot, M, H - 10);
        doc.text('Page ' + p + ' of ' + pages, W - M, H - 10, { align: 'right' });
      }
      return doc.output('blob');
    });
  }

  // ---------- The viewer ----------

  var CSS = '' +
    '.kpv{position:fixed;inset:0;z-index:4500;display:flex;flex-direction:column;background:#3b3f46;color:#fff;font:15px system-ui,-apple-system,sans-serif}' +
    '.kpv-top{display:flex;align-items:center;gap:6px;padding:calc(8px + env(safe-area-inset-top)) 10px 8px;background:#24262b;flex-wrap:wrap}' +
    '.kpv-title{flex:1 1 140px;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.kpv button{background:#fff;color:#24262b;border:0;border-radius:999px;padding:7px 13px;font:inherit;font-size:14px;cursor:pointer}' +
    '.kpv button.kpv-q{background:rgba(255,255,255,.16);color:#fff}' +
    '.kpv-area{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:12px 8px calc(16px + env(safe-area-inset-bottom))}' +
    '.kpv-page{display:block;margin:0 auto 12px;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.35)}' +
    '.kpv-info{text-align:center;font-size:14px;opacity:.85;padding:16px}';

  var cur = null;
  function close() {
    var el = document.getElementById('kpv'); if (el) el.remove();
    if (cur && cur.doc) try { cur.doc.destroy(); } catch (e) { /* fine */ }
    if (cur && cur.url) URL.revokeObjectURL(cur.url);
    cur = null; document.removeEventListener('keydown', onKey);
  }
  function onKey(e) { if (e.key === 'Escape') close(); }

  function download(blob, name) {
    var a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function render() {
    if (!cur || !cur.doc) return;
    var area = document.getElementById('kpvArea'); if (!area) return;
    var round = ++cur.round, doc = cur.doc, dpr = Math.min(window.devicePixelRatio || 1, 3);
    var width = Math.min(area.clientWidth - 16, 900);
    area.innerHTML = '<p class="kpv-info" style="padding:0 0 8px">' + doc.numPages + (doc.numPages === 1 ? ' page' : ' pages') +
      (cur.zoom !== 1 ? ' · ' + Math.round(cur.zoom * 100) + ' %' : '') + '</p>';
    (function next(n) {
      if (n > doc.numPages || !cur || cur.round !== round) return;
      doc.getPage(n).then(function (page) {
        var v1 = page.getViewport({ scale: 1 }), scale = (width / v1.width) * cur.zoom;
        var v = page.getViewport({ scale: scale * dpr });
        var c = document.createElement('canvas'); c.className = 'kpv-page';
        c.width = Math.floor(v.width); c.height = Math.floor(v.height);
        c.style.width = Math.floor(v.width / dpr) + 'px'; c.style.height = Math.floor(v.height / dpr) + 'px';
        c.setAttribute('aria-label', 'Page ' + n + ' of ' + doc.numPages);
        area.appendChild(c);
        return page.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
      }).then(function () { next(n + 1); });
    })(1);
  }

  function view(blob, name) {
    close();
    if (!document.getElementById('kpv-css')) { var st = document.createElement('style'); st.id = 'kpv-css'; st.textContent = CSS; document.head.appendChild(st); }
    cur = { blob: blob, name: name || 'Document.pdf', zoom: 1, round: 0, doc: null };
    var file = typeof File === 'function' ? new File([blob], cur.name, { type: 'application/pdf' }) : null;
    var canShare = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
    var el = document.createElement('div');
    el.className = 'kpv'; el.id = 'kpv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="kpv-top"><button data-k="close">✕ Close</button><span class="kpv-title"></span>' +
      '<button class="kpv-q" data-k="out" aria-label="Zoom out">−</button><button class="kpv-q" data-k="in" aria-label="Zoom in">+</button>' +
      (canShare ? '<button class="kpv-q" data-k="share">Share</button>' : '') +
      '<button class="kpv-q" data-k="download">Download</button>' +
      (window.navigator.standalone ? '' : '<button class="kpv-q" data-k="print">Print</button>') + '</div>' +
      '<div class="kpv-area" id="kpvArea"><p class="kpv-info">Opening…</p></div>';
    el.querySelector('.kpv-title').textContent = cur.name;
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b || !cur) return;
      var k = b.getAttribute('data-k');
      if (k === 'close') close();
      else if (k === 'in') { cur.zoom = Math.min(cur.zoom * 1.25, 4); render(); }
      else if (k === 'out') { cur.zoom = Math.max(cur.zoom / 1.25, 0.5); render(); }
      else if (k === 'download') download(cur.blob, cur.name);
      else if (k === 'share') navigator.share({ files: [file] }).catch(function () { /* cancelled */ });
      else if (k === 'print') {
        cur.url = cur.url || URL.createObjectURL(cur.blob);
        var w = window.open(cur.url, '_blank'); if (!w) download(cur.blob, cur.name);
      }
    });
    document.body.appendChild(el);
    document.addEventListener('keydown', onKey);
    pdfjs().then(function (lib) { return blob.arrayBuffer().then(function (buf) { return lib.getDocument({ data: buf }).promise; }); })
      .then(function (doc) { if (!cur || cur.blob !== blob) return; cur.doc = doc; render(); })
      .catch(function (err) {
        var a = document.getElementById('kpvArea');
        if (a) a.innerHTML = '<p class="kpv-info">The PDF could not be shown: ' + String(err.message).replace(/</g, '&lt;') + '<br>Use Download instead.</p>';
      });
  }

  function open(url, o) {
    o = o || {};
    return fetch(url, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('Could not find ' + url); return r.text(); })
      .then(function (md) { return fromMarkdown(md, o); })
      .then(function (blob) { view(blob, o.fileName || (o.title || 'Document') + '.pdf'); return blob; });
  }

  window.KitPdf = { parse: parse, plain: plain, fromMarkdown: fromMarkdown, view: view, open: open, close: close };
})();
