/* CallFundi — partner organisation dashboard */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var data = null, KEY_STORE = 'itafundi-partner-key';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }

  var SESSION = 'itafundi-partner-session';
  function api(body) {
    return fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
  function getSession() { try { return sessionStorage.getItem(SESSION) || localStorage.getItem(SESSION); } catch (e) { return null; } }
  function setSession(s, remember) {
    try { sessionStorage.removeItem(SESSION); localStorage.removeItem(SESSION); if (s) (remember ? localStorage : sessionStorage).setItem(SESSION, s); } catch (e) {}
  }
  function load(session) {
    if (!ITAFUNDI.ENDPOINT) { msg('err', 'The dashboard is not connected yet.'); return; }
    msg('info', 'Loading your dashboard…');
    fetch(ITAFUNDI.ENDPOINT + '?action=partner&session=' + encodeURIComponent(session))
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res.ok) { if (res.expired) setSession(null); showForm('login'); msg('err', esc(res.error || 'Could not open the dashboard.')); return; }
        data = res; data._session = session; window.ITAFUNDI_PARTNER = data; msg('', ''); $('loginMsg').className = 'msg'; render();
      })
      .catch(function () { msg('err', 'Could not connect. Please check your internet and try again.'); });
  }
  window.ITAFUNDI_RELOAD = function () { if (data) load(data._session); };
  function showForm(which) {
    $('loginForm').hidden = which !== 'login'; $('forgotForm').hidden = which !== 'forgot'; $('resetForm').hidden = which !== 'reset';
    $('login').hidden = false; $('board').hidden = true;
  }
  function msg(type, html) { var m = $('loginMsg'); m.className = 'msg ' + type; m.innerHTML = html; }

  function count(list, field) {
    var c = {}; list.forEach(function (x) { var k = x[field] || '—'; c[k] = (c[k] || 0) + 1; }); return c;
  }
  function bars(el, counts, order) {
    var keys = order ? order.filter(function (k) { return counts[k]; }) : Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    Object.keys(counts).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
    var max = Math.max.apply(null, keys.map(function (k) { return counts[k]; }).concat([1]));
    el.innerHTML = keys.length ? keys.map(function (k) {
      return '<div class="bar' + (k === 'DONE' ? ' done' : '') + '"><span>' + esc(k) + '</span><div class="t"><div class="f" style="width:' +
        Math.round(counts[k] / max * 100) + '%"></div></div><b>' + counts[k] + '</b></div>';
    }).join('') : '<p class="note">No jobs yet.</p>';
  }
  function table(el, cols, rows, q) {
    q = (q || '').toLowerCase();
    var list = rows.filter(function (r) { return !q || cols.some(function (c) { return String(r[c[0]] || '').toLowerCase().indexOf(q) >= 0; }); });
    el.innerHTML = '<thead><tr>' + cols.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (list.length ? list.map(function (r) {
        return '<tr>' + cols.map(function (c) {
          var v = r[c[0]];
          if (c[2] === 'pill' && v) return '<td><span class="pill ' + esc(String(v).toUpperCase()) + '">' + esc(v) + '</span></td>';
          return '<td>' + esc(v) + '</td>';
        }).join('') + '</tr>';
      }).join('') : '<tr><td colspan="' + cols.length + '" style="color:var(--grey)">Nothing to show yet.</td></tr>') + '</tbody>';
  }
  function csv(name, cols, rows) {
    var lines = [cols.map(function (c) { return c[1]; }).join(',')].concat(rows.map(function (r) {
      return cols.map(function (c) { var v = String(r[c[0]] == null ? '' : r[c[0]]); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',');
    }));
    var blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }

  var FCOLS = [['ref', 'Ref'], ['name', 'Name'], ['phone', 'Phone'], ['trades', 'Trades'], ['county', 'County'], ['subcounty', 'Sub-county'], ['ward', 'Main ward'], ['otherWards', 'Other wards'], ['areas', 'Areas'],
    ['experience', 'Experience'], ['verified', 'Verified', 'pill'], ['active', 'Active', 'pill'], ['jobs', 'Jobs'], ['done', 'Completed'],
    ['rating', 'Avg rating'], ['joined', 'Joined']];
  var JCOLS = [['ref', 'Job ref'], ['date', 'Requested'], ['trade', 'Trade'], ['county', 'County'], ['subcounty', 'Sub-county'], ['fundi', 'Artisan'],
    ['status', 'Status', 'pill'], ['completed', 'Completed'], ['rating', 'Rating']];

  var ADMIN_COLS = [['ref', 'Ref'], ['name', 'Name'], ['phone', 'Phone'], ['trades', 'Trades'], ['county', 'County'], ['subcounty', 'Sub-county'],
    ['ward', 'Main ward'], ['otherWards', 'Other wards'], ['org', 'Organisation'], ['joinedVia', 'Joined via'], ['idChecked', 'ID checked', 'pill'], ['skills', 'Skills verified', 'pill'],
    ['verified', 'Verified', 'pill'], ['active', 'Active', 'pill'], ['jobs', 'Jobs'], ['done', 'Completed'], ['rating', 'Avg rating'], ['joined', 'Joined']];
  function cols() { return data && data.admin ? ADMIN_COLS : FCOLS; }
  function yes(v) { return String(v).trim().toUpperCase() === 'YES'; }
  function filtered() {
    var t = $('fTrade').value, c = $('fCounty').value, s = $('fStatus').value;
    return data.fundis.filter(function (x) {
      if (t && String(x.trades).indexOf(t) < 0) return false;
      if (c && x.county !== c) return false;
      if (s === 'wait' && yes(x.verified)) return false;
      if (s === 'ready' && !(yes(x.verified) && yes(x.active))) return false;
      if (s === 'off' && !(yes(x.verified) && !yes(x.active))) return false;
      return true;
    });
  }
  function fillFilters() {
    var keep = function (sel, items, first) {
      var v = sel.value; sel.innerHTML = '<option value="">' + first + '</option>' + items.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join(''); sel.value = items.indexOf(v) >= 0 ? v : '';
    };
    keep($('fTrade'), (window.TRADES || []).map(function (t) { return t[1]; }), 'All trades');
    keep($('fCounty'), data.fundis.map(function (x) { return x.county; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).sort(), 'All counties');
  }
  function drawFundis() {
    var list = filtered();
    table($('ftable'), cols(), list, $('fq').value);
    $('fcount').textContent = 'Showing ' + $('ftable').querySelectorAll('tbody tr').length + ' of ' + data.fundis.length;
    if (!list.length) $('fcount').textContent = 'Showing 0 of ' + data.fundis.length;
  }
  function render() {
    $('login').hidden = true; $('board').hidden = false;
    var p = data.partner, f = data.fundis, j = data.jobs;
    $('orgName').textContent = p.name;
    $('updated').textContent = 'Updated ' + data.updated;
    var base = location.origin + location.pathname.replace(/partner\.html$/, '');
    $('links').innerHTML = '<b>Your partner code: ' + esc(p.code) + '</b><br>Your bulk-upload template already includes this code, so you don’t need to type it.<br><br><b>Your links</b><br>Artisan sign-up: <code>' + esc(base + 'join.html?org=' + p.code) + '</code><br>' +
      'Programme requests (optional): <code>' + esc(base + 'request.html?org=' + p.code) + '</code>' +
      (data.admin ? '' : '<br><br><a class="btn sm" href="poster.html?org=' + encodeURIComponent(p.code) + '" target="_blank" rel="noopener">🖨 Get your shop poster (with your QR code)</a>');
    var done = j.filter(function (x) { return String(x.status).toUpperCase() === 'DONE'; }).length;
    var ratings = j.map(function (x) { return Number(x.rating); }).filter(function (n) { return n > 0; });
    var avg = ratings.length ? (ratings.reduce(function (a, b) { return a + b; }, 0) / ratings.length).toFixed(1) : '–';
    var ver = f.filter(function (x) { return String(x.verified).toUpperCase() === 'YES'; }).length;
    var kp = [[f.length, 'Artisans registered'], [ver, 'Verified artisans'], [j.length, 'Jobs'], [done, 'Jobs completed'], [avg, 'Average rating']];
    if (p.shopCard) kp.push([p.shopShown, 'Clients shown your shop']);
    $('kpis').innerHTML = kp
      .map(function (k) { return '<div class="kpi"><b>' + k[0] + '</b><span>' + k[1] + '</span></div>'; }).join('');
    bars($('byStatus'), count(j, 'status'), ['NEW', 'FUNDI ASSIGNED', 'CONTACTED', 'DONE', 'CANCELLED']);
    bars($('byTrade'), count(j, 'trade'));
    fillFilters(); drawFundis();
    if (data.admin) {
      $('links').innerHTML = '<b>CallFundi admin</b><br>You can see every registered fundi. Verify and activate fundis in the Google Sheet.';
      $('ftitle').textContent = 'All fundis';
      var wait = f.filter(function (x) { return !yes(x.verified); }).length, ready = f.filter(function (x) { return yes(x.verified) && yes(x.active); }).length;
      $('kpis').innerHTML = [[f.length, 'Fundis registered'], [wait, 'Waiting for verification'], [ready, 'Verified and active'], [j.length, 'Jobs'], [done, 'Jobs completed']]
        .map(function (k) { return '<div class="kpi"><b>' + k[0] + '</b><span>' + k[1] + '</span></div>'; }).join('');
    }
    table($('jtable'), JCOLS, j, $('jq').value);
    var L = data.leads || [];
    $('leadsCard').hidden = !data.admin;
    if (data.admin) $('leads').innerHTML = L.length ? L.map(function (x) {
      return '<div class="lead-item"><div><b>' + esc(x.fundi) + '</b> · ' + esc(x.trade) + ' · ' + esc(x.area) +
        '<div class="note" style="margin:2px 0 0">Ref ' + esc(x.ref) + ' · client ' + esc(x.client) + ' · ' + esc(x.date) +
        (x.sent ? ' · already sent by ' + esc(x.sent) : '') + '</div></div>' +
        '<div class="lead-btns">' + (x.basic ? '<span class="badge reg">Basic phone</span>' : '') +
        (x.whatsapp ? '<a class="btn sm wa" href="' + esc(x.whatsapp) + '" target="_blank" rel="noopener">Send on WhatsApp</a>' : '') +
        (x.sms ? '<a class="btn sm dark" href="' + esc(x.sms) + '" target="_blank" rel="noopener">Send by SMS</a>' : '') +
        (x.basic && x.job ? '<a class="btn sm ghost" href="' + esc(x.job) + '" target="_blank" rel="noopener">Accept for fundi</a>' : '') + '</div></div>';
    }).join('') : '<p class="note" style="margin:0">No jobs waiting. New ones appear here when a client chooses a fundi.</p>';
  }

  $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = this.querySelector('button'); btn.disabled = true; msg('info', 'Logging in…');
    api({ kind: 'login', email: $('lemail').value.trim(), password: $('lpass').value })
      .then(function (res) {
        btn.disabled = false;
        if (!res.ok) { msg('err', esc(res.error)); return; }
        setSession(res.session, $('remember').checked); $('lpass').value = ''; load(res.session);
      })
      .catch(function () { btn.disabled = false; msg('err', 'Could not connect. Please try again.'); });
  });
  $('toForgot').addEventListener('click', function (e) { e.preventDefault(); $('femail').value = $('lemail').value; showForm('forgot'); msg('', ''); $('loginMsg').className = 'msg'; });
  document.querySelectorAll('.toLogin').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); showForm('login'); $('loginMsg').className = 'msg'; }); });
  $('forgotForm').addEventListener('submit', function (e) {
    e.preventDefault(); msg('info', 'Sending…');
    api({ kind: 'forgot', email: $('femail').value.trim() }).then(function (res) { msg('ok', esc(res.message || 'Check your email.')); })
      .catch(function () { msg('err', 'Could not connect. Please try again.'); });
  });
  var resetToken = new URLSearchParams(location.search).get('reset');
  $('resetForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if ($('rpass').value.length < 8) { msg('err', 'Password must be at least 8 characters.'); return; }
    if ($('rpass').value !== $('rpass2').value) { msg('err', 'The two passwords do not match.'); return; }
    msg('info', 'Saving…');
    api({ kind: 'reset', token: resetToken, password: $('rpass').value }).then(function (res) {
      if (!res.ok) { msg('err', esc(res.error)); return; }
      history.replaceState(null, '', location.pathname); resetToken = null; showForm('login'); msg('ok', esc(res.message));
    }).catch(function () { msg('err', 'Could not connect. Please try again.'); });
  });
  $('fq').addEventListener('input', function () { if (data) drawFundis(); });
  ['fTrade', 'fCounty', 'fStatus'].forEach(function (id) { $(id).addEventListener('change', function () { if (data) drawFundis(); }); });
  $('jq').addEventListener('input', function () { if (data) table($('jtable'), JCOLS, data.jobs, this.value); });
  $('fcsv').addEventListener('click', function () {
    if (!data) return;
    var q = ($('fq').value || '').toLowerCase(), cs = cols();
    var rows = filtered().filter(function (r) { return !q || cs.some(function (c) { return String(r[c[0]] || '').toLowerCase().indexOf(q) >= 0; }); });
    csv('itafundi-' + (data.admin ? 'all-fundis' : 'artisans-' + data.partner.code) + '.csv', cs, rows);
  });
  $('jcsv').addEventListener('click', function () { if (data) csv('itafundi-jobs-' + data.partner.code + '.csv', JCOLS, data.jobs); });
  $('refresh').addEventListener('click', function () { if (data) load(data._session); });
  $('logout').addEventListener('click', function () { if (data) api({ kind: 'logout', session: data._session }).catch(function () {}); setSession(null); store(KEY_STORE, null); data = null; showForm('login'); $('loginMsg').className = 'msg'; });

  store(KEY_STORE, null);                                   // old access-key logins no longer used
  if (resetToken) showForm('reset');
  else { var s = getSession(); if (s) load(s); }
})();
