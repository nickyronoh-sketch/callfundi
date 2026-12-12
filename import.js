/* CallFundi — partners add many artisans at once from a template (Excel or CSV) */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  if (!$('importCard') || typeof KENYA_LOC === 'undefined') return;
  var XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
  var TRADE_LIST = (window.TRADES || []).map(function (t) { return t[1]; });
  var COLS = [                                                       // [key, heading, how to fill it]  (no example people)
    ['name', 'Full name *', 'First and last name'],
    ['phone', 'Phone *', 'Kenyan mobile number, 10 digits starting with 07 or 01'],
    ['trades', 'Trades * (one or more, separated by ;)', 'For example: Plumbing & water; Tiling (full list in the Help sheet)'],
    ['county', 'County *', 'As spelled in the Locations sheet'],
    ['subcounty', 'Sub-county *', 'As spelled in the Locations sheet'],
    ['ward', 'Main ward *', 'As spelled in the Locations sheet'],
    ['ward2', 'Ward 2 (optional, same county)', 'Another ward in the same county, or leave empty'],
    ['ward3', 'Ward 3 (optional, same county)', 'Another ward in the same county, or leave empty'],
    ['business', 'Business name', 'Optional'],
    ['experience', 'Years of experience', 'Optional, e.g. 3–5 years'],
    ['tools', 'Own tools (Yes / Some / No)', 'Optional'],
    ['email', 'Email (optional)', 'Optional, used only for password reset'],
    ['about', 'About their work', 'Optional, e.g. training or certificates']
  ];
  var ORG_COL = ['org', 'Organisation (name or code)', 'Organisation name or code from the Organisations sheet, or leave empty for no organisation'];
  function who() { var p = window.ITAFUNDI_PARTNER || {}; return { admin: !!p.admin, code: (p.partner || {}).code || '', name: (p.partner || {}).name || '', orgs: p.orgs || [] }; }
  function cols() { return who().admin ? COLS.concat([ORG_COL]) : COLS; }
  function label() {
    var w = who();
    return w.admin ? 'CallFundi artisans template · CallFundi admin (several organisations) · Code: ADMIN'
      : 'CallFundi artisans template · Organisation: ' + w.name + ' · Code: ' + w.code;
  }
  function fileName(ext) { return 'CallFundi-artisans-' + (who().admin ? 'ADMIN' : who().code || 'template') + '.' + ext; }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var norm = function (s) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' ').toLowerCase(); };
  var loadX = null;
  function xlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (!loadX) loadX = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = XLSX_URL; s.onload = function () { ok(window.XLSX); }; s.onerror = no; document.head.appendChild(s);
    });
    return loadX;
  }
  function download(name, blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  function csvTemplate() {
    var q = function (v) { v = String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var text = q(label()) + '\n' + cols().map(function (c) { return q(c[1]); }).join(',');
    download(fileName('csv'), new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }));
  }

  // ---- 1. Template: Excel with a Help sheet and the full list of wards (CSV if Excel can't load) ----
  $('tplBtn').addEventListener('click', function () {
    var btn = this; btn.disabled = true;
    xlsx().then(function (X) {
      var wb = X.utils.book_new();
      var C = cols();
      var main = X.utils.aoa_to_sheet([[label()], C.map(function (c) { return c[1]; })]);   // organisation label, then headings; no example row
      main['!cols'] = C.map(function (c) { return { wch: Math.max(14, c[1].length + 2) }; });
      X.utils.book_append_sheet(wb, main, 'Artisans');
      var help = [['How to fill in this template'], [''],
        [label()], [''],
        ['1. One artisan per row in the "Artisans" sheet, starting on row 3. Keep rows 1 and 2 as they are.'],
        ['2. Columns marked * are required.'],
        ['3. Trades: use one or more of these, separated by a semicolon (;):'],
      ].concat(TRADE_LIST.map(function (t) { return ['   ' + t]; })).concat([
        ['4. County, Sub-county and Ward must be spelled as in the "Locations" sheet.'],
        ['5. Ward 2 and Ward 3 are optional and must be in the same county as the main ward.'],
        ['6. Phone: a Kenyan mobile number, 10 digits starting with 07 or 01. Each phone can only be registered once.'],
        ['7. Only add artisans who have agreed to be listed on CallFundi.'],
        ['8. Save the file, then upload it on your CallFundi partner dashboard.'], [''],
        ['Column', 'How to fill it']].concat(C.map(function (c) { return [c[1], c[2]]; })));
      if (who().admin) help.splice(help.length - C.length - 2, 0, ['9. Organisation: type the organisation name or its code (see the Organisations sheet). Leave empty for artisans with no organisation.']);
      X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(help), 'Help');
      if (who().admin) {
        var os = X.utils.aoa_to_sheet([['Organisation code', 'Organisation']].concat(who().orgs.map(function (o) { return [o.code, o.name]; })));
        os['!cols'] = [{ wch: 20 }, { wch: 40 }];
        X.utils.book_append_sheet(wb, os, 'Organisations');
      }
      var loc = [['County', 'Sub-county', 'Ward']];
      Object.keys(KENYA_LOC).forEach(function (c) { Object.keys(KENYA_LOC[c]).forEach(function (s) { KENYA_LOC[c][s].forEach(function (w) { loc.push([c, s, w]); }); }); });
      var ls = X.utils.aoa_to_sheet(loc); ls['!cols'] = [{ wch: 18 }, { wch: 24 }, { wch: 28 }];
      X.utils.book_append_sheet(wb, ls, 'Locations');
      X.writeFile(wb, fileName('xlsx'));
    }).catch(csvTemplate).then(function () { btn.disabled = false; });
  });

  // ---- 2. Read the uploaded file ----
  function parseCSV(text) {
    var rows = [], row = [], cell = '', inQ = false;
    text = text.replace(/^﻿/, '');
    var sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inQ) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; } else cell += ch; }
      else if (ch === '"') inQ = true;
      else if (ch === sep) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  $('impFile').addEventListener('change', function () {
    var file = this.files[0]; this.value = '';
    if (!file) return;
    $('impName').textContent = file.name;
    $('impResult').innerHTML = '<p class="note">Checking the file…</p>';
    var isX = /\.xlsx?$/i.test(file.name);
    var reader = new FileReader();
    reader.onload = function () {
      (isX ? xlsx().then(function (X) {
        var wb = X.read(new Uint8Array(reader.result), { type: 'array' });
        var ws = wb.Sheets['Artisans'] || wb.Sheets[wb.SheetNames[0]];
        return X.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
      }) : Promise.resolve(parseCSV(reader.result)))
        .then(check)
        .catch(function () { $('impResult').innerHTML = '<p class="msg err" style="display:block">We could not read this file. Please use the template and save it as Excel (.xlsx) or CSV.</p>'; });
    };
    if (isX) reader.readAsArrayBuffer(file); else reader.readAsText(file);
  });

  // ---- 3. Check every row ----
  var ready = [];
  function findKey(obj, val) { var n = norm(val); return Object.keys(obj || {}).filter(function (k) { return norm(k) === n; })[0] || ''; }
  function tradesOf(t) {                                    // also accepts the older trade names
    t = String(t || '');
    return TRADE_LIST.filter(function (x) {
      if (t.toLowerCase().indexOf(x.toLowerCase()) >= 0) return true;
      if (/^Plumbing/.test(x)) return /plumbing/i.test(t);
      if (/^Sanitation/.test(x)) return /sanitation|sato/i.test(t);
      if (/^Electrical/.test(x)) return /electric/i.test(t);
      if (/^Solar/.test(x)) return /solar/i.test(t);
      return false;
    });
  }
  function normPhone(raw) {
    var d = String(raw || '').replace(/\D/g, '');
    if (/^0[17]\d{8}$/.test(d)) d = '254' + d.slice(1); else if (/^[17]\d{8}$/.test(d)) d = '254' + d;
    return /^254[17]\d{8}$/.test(d) ? d : '';
  }
  function check(rows) {
    rows = rows.filter(function (r) { return r.some(function (c) { return String(c).trim(); }); });
    var hi = rows.findIndex(function (r) { return r.some(function (c) { return /^full name/.test(norm(c)); }); });
    var tag = rows.slice(0, Math.max(hi, 0)).map(function (r) { return r.join(' '); }).join(' ').match(/code:\s*([A-Za-z0-9]+)/i);
    var w = who(), fileCode = tag ? tag[1].toUpperCase() : '';
    if (!w.admin && fileCode && fileCode !== String(w.code).toUpperCase()) {
      $('impResult').innerHTML = '<p class="msg err" style="display:block">This template belongs to another organisation (code ' + esc(fileCode) +
        '). Please download your own template with <b>1. Download template</b> and copy your list into it.</p>';
      return;
    }
    if (hi > 0) rows = rows.slice(hi);
    if (rows.length < 2) { $('impResult').innerHTML = '<p class="msg err" style="display:block">The file has no artisans. Fill in one artisan per row under the headings.</p>'; return; }
    var head = rows[0].map(norm), idx = {};
    var C = cols(), orgCodes = {}, orgByName = {};
    w.orgs.forEach(function (o) { orgCodes[o.code] = o.name; orgByName[norm(o.name)] = o.code; });
    C.forEach(function (c) { var h = norm(c[1]); var i = head.indexOf(h); if (i < 0) i = head.findIndex(function (x) { return x.split(' (')[0].replace(' *', '') === h.split(' (')[0].replace(' *', ''); }); idx[c[0]] = i; });
    if (idx.name < 0 || idx.phone < 0) { $('impResult').innerHTML = '<p class="msg err" style="display:block">This doesn’t look like the CallFundi template. Please download the template and copy your list into it.</p>'; return; }
    var seen = {}, bad = []; ready = [];
    rows.slice(1).forEach(function (r, k) {
      var g = function (key) { return idx[key] >= 0 ? String(r[idx[key]] == null ? '' : r[idx[key]]).trim() : ''; };
      var line = k + 2 + Math.max(hi, 0), name = g('name'), phone = normPhone(g('phone')), trades = tradesOf(g('trades'));
      var county = findKey(KENYA_LOC, g('county')), sub = county ? findKey(KENYA_LOC[county], g('subcounty')) : '';
      var wards = county && sub ? KENYA_LOC[county][sub] : [], ward = wards.filter(function (w) { return norm(w) === norm(g('ward')); })[0] || '';
      var extra = function (val) {
        if (!val) return '';
        var hits = []; Object.keys(KENYA_LOC[county] || {}).forEach(function (s) { KENYA_LOC[county][s].forEach(function (w) { if (norm(w) === norm(val)) hits.push(w + ', ' + s + ', ' + county); }); });
        return hits[0] || null;
      };
      var w2 = extra(g('ward2')), w3 = extra(g('ward3')), why = [];
      if (!name) why.push('no name');
      if (!phone) why.push('phone not valid');
      else if (seen[phone]) why.push('same phone as row ' + seen[phone]);
      if (!trades.length) why.push('no trade recognised');
      if (!county) why.push('county not found');
      else if (!sub) why.push('sub-county not found in ' + county);
      else if (!ward) why.push('ward not found in ' + sub);
      if (w2 === null) why.push('ward 2 not found in ' + county);
      if (w3 === null) why.push('ward 3 not found in ' + county);
      var orgIn = w.admin ? g('org') : '', org = '';
      if (orgIn) {                                                // accept the organisation's code or its name
        org = orgCodes[orgIn.toUpperCase()] ? orgIn.toUpperCase() : (orgByName[norm(orgIn)] || '');
        if (!org) why.push('organisation "' + orgIn + '" not found');
      }
      if (why.length) { bad.push({ line: line, name: name, why: why.join(', ') }); return; }
      seen[phone] = line;
      ready.push({ line: line, name: name, phone: phone, trades: trades.join(', '), county: county, subcounty: sub, ward: ward, ward2: w2 || '', ward3: w3 || '',
        org: org, business: g('business'), experience: g('experience'), tools: g('tools'), email: g('email'), about: g('about') });
    });
    $('impResult').innerHTML = '<div class="imp-sum"><div class="imp-ok">' + ready.length + ' ready to import</div>' +
      (bad.length ? '<div class="imp-bad">' + bad.length + ' need fixing</div>' : '') + '</div>' +
      (bad.length ? '<div class="imp-bad-list">' + bad.map(function (b) { return '<p><b>Row ' + b.line + (b.name ? ' · ' + esc(b.name) : '') + ':</b> ' + esc(b.why) + '</p>'; }).join('') +
        '</div><p class="note" style="margin:0 0 10px">Fix these rows in your file and upload it again, or import the ready ones now and add the rest later.</p>' : '') +
      (ready.length ? '<label style="display:flex;gap:8px;align-items:flex-start;font-size:.92rem;margin-bottom:12px"><input type="checkbox" id="impConsent" style="width:auto;margin-top:4px"> ' +
        '<span>We confirm these artisans have agreed to be listed on CallFundi, and to CallFundi sharing their name, phone and work area with customers.</span></label>' +
        '<button class="btn" id="impGo" type="button">Import ' + ready.length + ' artisan' + (ready.length > 1 ? 's' : '') + '</button>' : '');
    if ($('impGo')) $('impGo').addEventListener('click', send);
  }

  // ---- 4. Send to the Sheet in groups of 100 ----
  function send() {
    var p = window.ITAFUNDI_PARTNER;
    if (!$('impConsent').checked) { alert('Please tick the box to confirm the artisans’ consent.'); return; }
    if (!p) return;
    var btn = $('impGo'); btn.disabled = true;
    var chunks = []; for (var i = 0; i < ready.length; i += 100) chunks.push(ready.slice(i, i + 100));
    var added = 0, skipped = [], n = 0;
    (function next() {
      if (n >= chunks.length) return done();
      btn.textContent = 'Importing… ' + Math.min(ready.length, (n + 1) * 100) + ' of ' + ready.length;
      fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ kind: 'import', session: p._session, consent: 'yes', rows: chunks[n] }) })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res.ok) throw new Error(res.error || 'Import failed');
          added += res.added; skipped = skipped.concat(res.skipped || []); n++; next();
        })
        .catch(function (e) { btn.disabled = false; btn.textContent = 'Try again'; $('impResult').insertAdjacentHTML('beforeend', '<p class="msg err" style="display:block">' + esc(e.message) + (added ? ' (' + added + ' were already imported.)' : '') + '</p>'); });
    })();
    function done() {
      $('impResult').innerHTML = '<div class="imp-sum"><div class="imp-ok">' + added + ' artisan' + (added === 1 ? '' : 's') + ' imported</div>' +
        (skipped.length ? '<div class="imp-bad">' + skipped.length + ' skipped</div>' : '') + '</div>' +
        (skipped.length ? '<div class="imp-bad-list">' + skipped.map(function (s) { return '<p><b>Row ' + s.line + ':</b> ' + esc(s.reason) + '</p>'; }).join('') + '</div>' : '') +
        '<p class="note" style="margin:0">They now appear in your list as waiting for verification. CallFundi will check them before customers can see them.</p>';
      if (window.ITAFUNDI_RELOAD) window.ITAFUNDI_RELOAD();
    }
  }
})();
