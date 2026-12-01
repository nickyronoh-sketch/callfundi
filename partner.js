/* ItaFundi — partner organisation dashboard */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var data = null, KEY_STORE = 'itafundi-partner-key';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }

  function load(key, remember) {
    if (!ITAFUNDI.ENDPOINT) { msg('err', 'The dashboard is not connected yet.'); return; }
    msg('info', 'Loading…');
    fetch(ITAFUNDI.ENDPOINT + '?action=partner&key=' + encodeURIComponent(key))
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res.ok) { msg('err', esc(res.error || 'Could not open the dashboard.')); store(KEY_STORE, null); return; }
        if (remember) store(KEY_STORE, key);
        data = res; data._key = key; render();
      })
      .catch(function () { msg('err', 'Could not connect. Please check your internet and try again.'); });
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

  var FCOLS = [['ref', 'Ref'], ['name', 'Name'], ['phone', 'Phone'], ['trades', 'Trades'], ['county', 'County'], ['areas', 'Work area'],
    ['experience', 'Experience'], ['verified', 'Verified', 'pill'], ['active', 'Active', 'pill'], ['jobs', 'Jobs'], ['done', 'Completed'],
    ['rating', 'Avg rating'], ['joined', 'Joined']];
  var JCOLS = [['ref', 'Job ref'], ['date', 'Requested'], ['trade', 'Trade'], ['county', 'County'], ['fundi', 'Artisan'],
    ['status', 'Status', 'pill'], ['completed', 'Completed'], ['rating', 'Rating']];

  function render() {
    $('login').hidden = true; $('board').hidden = false;
    var p = data.partner, f = data.fundis, j = data.jobs;
    $('orgName').textContent = p.name;
    $('updated').textContent = 'Updated ' + data.updated;
    var base = location.origin + location.pathname.replace(/partner\.html$/, '');
    $('links').innerHTML = '<b>Your links</b><br>Artisan sign-up: <code>' + esc(base + 'join.html?org=' + p.code) + '</code><br>' +
      'Programme requests (optional): <code>' + esc(base + 'request.html?org=' + p.code) + '</code>';
    var done = j.filter(function (x) { return String(x.status).toUpperCase() === 'DONE'; }).length;
    var ratings = j.map(function (x) { return Number(x.rating); }).filter(function (n) { return n > 0; });
    var avg = ratings.length ? (ratings.reduce(function (a, b) { return a + b; }, 0) / ratings.length).toFixed(1) : '–';
    var ver = f.filter(function (x) { return String(x.verified).toUpperCase() === 'YES'; }).length;
    $('kpis').innerHTML = [[f.length, 'Artisans registered'], [ver, 'Verified artisans'], [j.length, 'Jobs'], [done, 'Jobs completed'], [avg, 'Average rating']]
      .map(function (k) { return '<div class="kpi"><b>' + k[0] + '</b><span>' + k[1] + '</span></div>'; }).join('');
    bars($('byStatus'), count(j, 'status'), ['NEW', 'CONTACTED', 'FUNDI ASSIGNED', 'DONE', 'CANCELLED']);
    bars($('byTrade'), count(j, 'trade'));
    table($('ftable'), FCOLS, f, $('fq').value);
    table($('jtable'), JCOLS, j, $('jq').value);
  }

  $('keyForm').addEventListener('submit', function (e) { e.preventDefault(); load($('key').value.trim(), $('remember').checked); });
  $('fq').addEventListener('input', function () { if (data) table($('ftable'), FCOLS, data.fundis, this.value); });
  $('jq').addEventListener('input', function () { if (data) table($('jtable'), JCOLS, data.jobs, this.value); });
  $('fcsv').addEventListener('click', function () { if (data) csv('itafundi-artisans-' + data.partner.code + '.csv', FCOLS, data.fundis); });
  $('jcsv').addEventListener('click', function () { if (data) csv('itafundi-jobs-' + data.partner.code + '.csv', JCOLS, data.jobs); });
  $('refresh').addEventListener('click', function () { if (data) load(data._key, false); });
  $('logout').addEventListener('click', function () { store(KEY_STORE, null); data = null; $('board').hidden = true; $('login').hidden = false; $('key').value = ''; msg('', ''); $('loginMsg').className = 'msg'; });

  var saved = store(KEY_STORE);
  if (saved) load(saved, false);
})();
