/* kit/docx.js: make a real Word document (.docx) in the browser, with no library and nothing sent anywhere.
 *
 *   KitDocx.build({ title, blocks }) -> Promise<Blob>
 *     blocks: { h1 | h2 | h3 | p | note | small: 'text' }       a paragraph (\n = line break)
 *             { p: [ 'text', { b: 'bold' }, { link: 'label', url } ] }   mixed text in one paragraph
 *             { bullet: 'text' or [...] }                         a bullet line
 *             { img: 'data:image/jpeg;base64,…' }                 a picture, scaled to the page width
 *   KitDocx.save(blob, 'name.docx')   share sheet on a phone (Word, OneNote, Files, Mail), download elsewhere
 */
(function () {
  'use strict';

  // ---------- A small zip writer (stored, no compression) ----------
  var CRC = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xffffffff; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function utf8(s) { return new TextEncoder().encode(s); }
  function zip(files) {
    var parts = [], central = [], offset = 0;
    function u16(v) { return [v & 255, (v >>> 8) & 255]; }
    function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
    files.forEach(function (f) {
      var name = utf8(f.name), data = typeof f.data === 'string' ? utf8(f.data) : f.data, crc = crc32(data);
      var head = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
      parts.push(new Uint8Array(head), name, data);
      central.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length),
        u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset))), name);
      offset += head.length + name.length + data.length;
    });
    var size = central.reduce(function (n, p) { return n + p.length; }, 0);
    var end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(size), u32(offset), u16(0)));
    return new Blob(parts.concat(central, [end]), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  // ---------- Word XML ----------
  function x(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); }
  function textRuns(s, rPr) {
    return String(s).split('\n').map(function (line, i) {
      return '<w:r>' + (rPr || '') + (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + x(line) + '</w:t></w:r>';
    }).join('');
  }
  var STYLE = { h1: 'Heading1', h2: 'Heading2', h3: 'Heading3', p: null, note: 'Note', small: 'Small', bullet: 'Bullet' };

  function picture(i, rid, w, h) {
    var max = 5760720, cx = Math.round(w * 9525), cy = Math.round(h * 9525);   // 9525 EMU per pixel; page width about 16 cm
    if (cx > max) { cy = Math.round(cy * max / cx); cx = max; }
    return '<w:p><w:pPr><w:pStyle w:val="Picture"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/>' +
      '<wp:docPr id="' + i + '" name="Picture ' + i + '"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + i + '" name="picture' + i + '.jpeg"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
  }

  function imageSize(src) {
    return new Promise(function (ok) { var im = new Image(); im.onload = function () { ok([im.naturalWidth, im.naturalHeight]); }; im.onerror = function () { ok([800, 600]); }; im.src = src; });
  }
  function dataUrlBytes(src) {
    var b = atob(String(src).split(',')[1] || ''), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return u;
  }

  function build(opts) {
    var blocks = opts.blocks || [], rels = [], media = [], body = [];
    function rel(type, target, external) { var id = 'rId' + (rels.length + 10); rels.push({ id: id, type: type, target: target, external: external }); return id; }
    var imgs = blocks.filter(function (b) { return b.img; });
    return Promise.all(imgs.map(function (b) { return imageSize(b.img); })).then(function (sizes) {
      var n = 0;
      if (opts.title) body.push('<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr>' + textRuns(opts.title) + '</w:p>');
      blocks.forEach(function (b) {
        if (b.img) {
          if (!/^data:image\/(jpeg|png);base64,/.test(b.img)) return;
          var ext = /png/.test(b.img.slice(0, 20)) ? 'png' : 'jpeg', file = 'media/picture' + (++n) + '.' + ext;
          media.push({ name: 'word/' + file, data: dataUrlBytes(b.img) });
          var rid = rel('http://schemas.openxmlformats.org/officeDocument/2006/relationships/image', file);
          body.push(picture(n, rid, sizes[n - 1][0], sizes[n - 1][1]));
          return;
        }
        var kind = Object.keys(STYLE).filter(function (k) { return b[k] != null; })[0]; if (!kind) return;
        var content = b[kind], runs = (Array.isArray(content) ? content : [content]).map(function (c) {
          if (c && typeof c === 'object' && c.link != null) {
            var rid = rel('http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink', c.url, true);
            return '<w:hyperlink r:id="' + rid + '">' + textRuns(c.link, '<w:rPr><w:rStyle w:val="Hyperlink"/></w:rPr>') + '</w:hyperlink>';
          }
          if (c && typeof c === 'object' && c.b != null) return textRuns(c.b, '<w:rPr><w:b/></w:rPr>');
          return textRuns(c);
        }).join('');
        body.push('<w:p>' + (STYLE[kind] ? '<w:pPr><w:pStyle w:val="' + STYLE[kind] + '"/></w:pPr>' : '') + (kind === 'bullet' ? textRuns('• ') : '') + runs + '</w:p>');
      });

      var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"' +
        ' xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
        '<w:body>' + body.join('') + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
      var accent = String(opts.accent || '2F5BD3').replace('#', '');
      function style(id, name, ppr, rpr, basedOn) {
        return '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + name + '"/>' + (basedOn ? '<w:basedOn w:val="' + basedOn + '"/>' : '') + '<w:qFormat/><w:pPr>' + (ppr || '') + '</w:pPr><w:rPr>' + (rpr || '') + '</w:rPr></w:style>';
      }
      var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
        '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault>' +
        '<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
        '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
        style('Title', 'Title', '<w:spacing w:after="240"/>', '<w:b/><w:color w:val="' + accent + '"/><w:sz w:val="40"/>', 'Normal') +
        style('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="0"/>', '<w:b/><w:color w:val="' + accent + '"/><w:sz w:val="30"/>', 'Normal') +
        style('Heading2', 'heading 2', '<w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="1"/>', '<w:b/><w:sz w:val="26"/>', 'Normal') +
        style('Heading3', 'heading 3', '<w:keepNext/><w:spacing w:before="160" w:after="60"/><w:outlineLvl w:val="2"/>', '<w:b/><w:sz w:val="22"/>', 'Normal') +
        style('Note', 'Note', '<w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="E3B008"/></w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="FFF6D5"/><w:ind w:left="200" w:right="200"/>', '', 'Normal') +
        style('Small', 'Small', '<w:spacing w:after="60"/>', '<w:color w:val="666666"/><w:sz w:val="18"/>', 'Normal') +
        style('Bullet', 'Bullet line', '<w:ind w:left="360" w:hanging="200"/><w:spacing w:after="60"/>', '', 'Normal') +
        style('Picture', 'Picture', '<w:ind w:left="200"/><w:spacing w:after="160"/>', '', 'Normal') +
        '<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style></w:styles>';
      var docRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        rels.map(function (r) { return '<Relationship Id="' + r.id + '" Type="' + r.type + '" Target="' + x(r.target) + '"' + (r.external ? ' TargetMode="External"' : '') + '/>'; }).join('') + '</Relationships>';
      var now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
      var core = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
        '<dc:title>' + x(opts.title || '') + '</dc:title><dc:creator>' + x(opts.author || '') + '</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created></cp:coreProperties>';
      var types = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        '<Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/>' +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
        '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
        '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>';
      var rootRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>';
      return zip([
        { name: '[Content_Types].xml', data: types }, { name: '_rels/.rels', data: rootRels }, { name: 'docProps/core.xml', data: core },
        { name: 'word/document.xml', data: doc }, { name: 'word/styles.xml', data: styles }, { name: 'word/_rels/document.xml.rels', data: docRels }
      ].concat(media));
    });
  }

  // Share on a phone (Word, OneNote, Files, Mail …), download on a computer.
  function save(blob, name) {
    var file = null;
    try { file = new File([blob], name, { type: blob.type }); } catch (e) { file = null; }
    var phone = document.documentElement.getAttribute('data-device') !== 'desktop';
    if (phone && file && navigator.canShare && navigator.canShare({ files: [file] })) {
      return navigator.share({ files: [file], title: name }).catch(function (e) { if (e && e.name !== 'AbortError') download(); });
    }
    download();
    return Promise.resolve();
    function download() {
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    }
  }

  window.KitDocx = { build: build, save: save };
})();
