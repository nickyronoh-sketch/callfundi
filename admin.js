/* CallFundi — management dashboard (admin login only) */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var KEY = 'callfundi-admin-session', data = null, filter = '';
  function getS() { try { return sessionStorage.getItem(KEY) || localStorage.getItem(KEY); } catch (e) { return null; } }
  function setS(s, remember) { try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); if (s) (remember ? localStorage : sessionStorage).setItem(KEY, s); } catch (e) {} }
  function msg(t, h) { var m = $('aMsg'); m.className = 'msg ' + t; m.innerHTML = h; m.style.display = t ? 'block' : 'none'; }
  function money(n) { return 'KES ' + Number(n || 0).toLocaleString('en-KE'); }
  function load(quiet) {
    var s = getS(); if (!s) return;
    if (!quiet) msg('info', 'Loading…');
    fetch(ITAFUNDI.ENDPOINT + '?action=admin&session=' + encodeURIComponent(s)).then(function (r) { return r.json(); }).then(function (r) {
      if (!r.ok) { setS(null); $('login').hidden = false; $('dash').hidden = true; return msg('err', esc(r.error)); }
      msg(''); data = r; $('login').hidden = true; $('dash').hidden = false; render();
    }).catch(function () { msg('err', 'Could not connect. Please check your internet.'); });
  }
  function render() {
    var o = data.overview, t = data.todo;
    $('aUpdated').textContent = 'Updated ' + data.updated;
    $('todoCount').textContent = t.length;
    var types = {}; t.forEach(function (x) { types[x.type] = (types[x.type] || 0) + 1; });
    if (filter && !types[filter]) filter = '';
    $('todoTabs').innerHTML = t.length ? '<button type="button" class="tag' + (filter ? '' : ' on') + '" data-f="">All (' + t.length + ')</button>' +
      Object.keys(types).map(function (k) { return '<button type="button" class="tag' + (filter === k ? ' on' : '') + '" data-f="' + esc(k) + '">' + esc(k) + ' (' + types[k] + ')</button>'; }).join('') : '';
    var list = t.filter(function (x) { return !filter || x.type === filter; });
    $('todo').innerHTML = list.length ? list.map(function (x) {
      return '<div class="todo-item"><div class="todo-top"><span class="todo-ico">' + x.icon + '</span><div><small>' + esc(x.type) + (x.date ? ' · ' + esc(x.date) : '') + '</small><b>' + esc(x.title) + '</b>' +
        '<p>' + esc(x.detail) + '</p>' + (x.scope ? '<details><summary>Description</summary><p>' + esc(x.scope) + '</p></details>' : '') + '</div></div>' +
        '<div class="todo-links">' + x.links.map(function (l) { return '<a class="btn sm ' + l.color + '" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>'; }).join('') + '</div></div>';
    }).join('') : '<div class="card" style="text-align:center">🎉 <b>All done.</b> Nothing is waiting for you.</div>';
    var k = function (n, label, sub, list, tag, flag) { return '<button type="button" class="kpi2" data-list="' + list + '" data-tag="' + (tag || '') + '" data-flag="' + (flag || '') + '" data-title="' + esc(label) + '"><b>' + n + '</b><span>' + label + ' ›</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</button>'; };
    $('kpis').innerHTML =
      '<h3>Fundis and fix jobs</h3>' + k(o.fundis.approved, 'Fundis approved', o.fundis.pending + ' waiting · ' + o.fundis.week + ' joined this week', 'fundis', 'APPROVED') +
      k(o.requests.total, 'Fundi requests', o.requests.week + ' this week', 'requests') + k(o.requests.accepted, 'Jobs accepted', o.requests.done + ' completed', 'requests', '', 'paid') +
      '<h3>Projects</h3>' + k(o.projects.open, 'Open projects', o.projects.pending + ' waiting · ' + o.projects.week + ' posted this week', 'projects', 'OPEN') + k(o.offers, 'Offers sent', '', 'offers') +
      k(o.projects.awarded, 'Projects awarded', '', 'projects', 'AWARDED') +
      '<h3>Contractors and consultants</h3>' + k(o.businesses.approved, 'All approved', o.businesses.pending + ' waiting · ' + (o.businesses.week || 0) + ' joined this week', 'businesses', 'APPROVED') +
      k(o.businesses.contractor || 0, 'Contractors', 'Companies / contractors', 'businesses', 'APPROVED', 'contractor') +
      k(o.businesses.consultant || 0, 'Consultants', 'Individuals and firms', 'businesses', 'APPROVED', 'consultant') +
      k(o.businesses.enterprise || 0, 'Specialist enterprises', '', 'businesses', 'APPROVED', 'enterprise') +
      k(o.businesses.unverified || 0, 'Not yet verified', 'Approved but cannot send offers', 'businesses', 'APPROVED', 'unverified') +
      k(o.businesses.listings || 0, 'Equipment listed', (o.businesses.equipOwners || 0) + ' owners (fundis and businesses)', 'listings', 'LIVE') +
      k(o.reviews.count ? '★ ' + o.reviews.avg : '–', 'Business reviews', o.reviews.count + ' review' + (o.reviews.count === 1 ? '' : 's'), 'reviews') +
      k((o.left ? o.left.fundis + o.left.businesses : 0), 'Left CallFundi', o.left ? o.left.fundis + ' fundis · ' + o.left.businesses + ' businesses · ' + o.left.month + ' this month' : '', 'left') +
      '<h3>Money (real M-Pesa payments)</h3>' + k(money(o.money.leadMonth), 'Lead fees this month', money(o.money.leadTotal) + ' all time', 'payments', 'LEAD FEE', 'month') +
      k(money(o.money.creditsMonth), 'Credits bought this month', money(o.money.creditsTotal) + ' all time', 'payments', 'CREDITS', 'month') +
      k(money(o.money.leadMonth + o.money.creditsMonth), 'Total this month', money(o.money.leadTotal + o.money.creditsTotal) + ' all time', 'payments', '', 'month');
  }
  $('todoTabs').addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (!b) return; filter = b.getAttribute('data-f'); render(); });
  $('aLogin').addEventListener('submit', function (e) {
    e.preventDefault(); var btn = this.querySelector('button'); btn.disabled = true; msg('info', 'Logging in…');
    fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ kind: 'login', email: $('aEmail').value.trim(), password: $('aPass').value }) })
      .then(function (r) { return r.json(); }).then(function (r) {
        btn.disabled = false; if (!r.ok) return msg('err', esc(r.error));
        setS(r.session, $('aRemember').checked); $('aPass').value = ''; load();
      }).catch(function () { btn.disabled = false; msg('err', 'Could not connect. Please try again.'); });
  });
  $('aRefresh').addEventListener('click', function () { load(true); });
  $('aOut').addEventListener('click', function () {
    var s = getS(); setS(null); data = null; $('dash').hidden = true; $('login').hidden = false;
    if (s) fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ kind: 'logout', session: s }) });
  });
  window.addEventListener('focus', function () { if (data) load(true); });     // after approving in another tab, the list updates
  if (getS()) load();

  // ---------- Lists behind the overview numbers ----------
  var L = { rows: [], tag: '', flag: '', list: '' };
  var FLAG = { paid: 'Accepted (lead paid)', month: 'This month', week: 'This week', contractor: 'Contractors', consultant: 'Consultants', enterprise: 'Specialist enterprises', unverified: 'Not yet verified', equip: 'Has equipment listed' };
  $('kpis').addEventListener('click', function (e) {
    var b = e.target.closest('[data-list]'); if (!b) return;
    L.list = b.getAttribute('data-list'); L.tag = b.getAttribute('data-tag'); L.flag = b.getAttribute('data-flag');
    $('listTitle').textContent = b.getAttribute('data-title'); $('listSearch').value = '';
    $('listPanel').hidden = false; $('listRows').innerHTML = '<p class="hint">Loading…</p>'; $('listTags').innerHTML = '';
    $('listPanel').scrollIntoView({ behavior: 'smooth' });
    fetch(ITAFUNDI.ENDPOINT + '?action=adminlist&list=' + L.list + '&session=' + encodeURIComponent(getS())).then(function (r) { return r.json(); }).then(function (r) {
      if (!r.ok) { $('listRows').innerHTML = '<p class="msg err" style="display:block">' + esc(r.error) + '</p>'; return; }
      L.rows = r.rows; drawList();
    }).catch(function () { $('listRows').innerHTML = '<p class="msg err" style="display:block">Could not connect.</p>'; });
  });
  function drawList() {
    var q = $('listSearch').value.trim().toLowerCase(), tags = {};
    L.rows.forEach(function (x) { tags[x.tag] = (tags[x.tag] || 0) + 1; });
    $('listTags').innerHTML = '<button type="button" class="tag' + (L.tag ? '' : ' on') + '" data-t="">All (' + L.rows.length + ')</button>' +
      Object.keys(tags).map(function (t) { return '<button type="button" class="tag' + (L.tag === t ? ' on' : '') + '" data-t="' + esc(t) + '">' + esc(t.toLowerCase()) + ' (' + tags[t] + ')</button>'; }).join('') +
      (L.flag ? '<button type="button" class="tag on" data-flag-off="1">' + esc(FLAG[L.flag] || L.flag) + ' ✖</button>' : '');
    var rows = L.rows.filter(function (x) {
      if (L.tag && x.tag !== L.tag) return false;
      if (L.flag && !x[L.flag]) return false;
      return !q || JSON.stringify(x).toLowerCase().indexOf(q) >= 0;
    });
    $('listRows').innerHTML = rows.length ? '<p class="hint">' + rows.length + ' shown</p>' + rows.map(function (x) {
      return '<details class="lrow"><summary><span class="ltag t-' + esc(x.tag.replace(/\s+/g, '-').toLowerCase()) + '">' + esc(x.tag.toLowerCase()) + '</span><b>' + esc(x.title) + '</b><small>' + esc(x.sub) + '</small></summary>' +
        '<dl>' + x.cols.filter(function (c) { return c[1] !== '' && c[1] != null; }).map(function (c) { return '<dt>' + esc(c[0]) + '</dt><dd>' + esc(c[1]) + '</dd>'; }).join('') + '</dl>' +
        '<div class="todo-links">' + x.links.map(function (l) { return '<a class="btn sm ghost" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>'; }).join('') +
        (x.review ? '<button type="button" class="btn sm ' + (x.tag === 'HIDDEN' ? '' : 'ghost') + '" data-rev="' + esc(x.ref) + '" data-show="' + (x.tag === 'HIDDEN' ? 'yes' : 'no') + '">' + (x.tag === 'HIDDEN' ? '👁 Show again' : '🙈 Hide this review') + '</button>' : '') +
        '</div></details>';
    }).join('') : '<p class="hint">Nothing here.</p>';
  }
  $('listTags').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-flag-off')) L.flag = ''; else L.tag = b.getAttribute('data-t');
    drawList();
  });
  $('listSearch').addEventListener('input', drawList);
  $('listClose').addEventListener('click', function () { $('listPanel').hidden = true; $('kpis').scrollIntoView({ behavior: 'smooth' }); });
  $('listRows').addEventListener('click', function (e) {
    var b = e.target.closest('[data-rev]'); if (!b) return;
    b.disabled = true;
    fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ kind: 'adminreview', session: getS(), ref: b.getAttribute('data-rev'), show: b.getAttribute('data-show') }) })
      .then(function (r) { return r.json(); }).then(function (r) {
        if (!r.ok) { b.disabled = false; return alert(r.error); }
        L.rows.forEach(function (x) { if (x.ref === b.getAttribute('data-rev')) x.tag = b.getAttribute('data-show') === 'yes' ? 'SHOWN' : 'HIDDEN'; });
        drawList();
      }).catch(function () { b.disabled = false; alert('Could not connect.'); });
  });
})();
