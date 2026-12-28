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
    var k = function (n, label, sub) { return '<div class="kpi2"><b>' + n + '</b><span>' + label + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; };
    $('kpis').innerHTML =
      '<h3>Fundis and fix jobs</h3>' + k(o.fundis.approved, 'Fundis approved', o.fundis.pending + ' waiting · ' + o.fundis.week + ' joined this week') +
      k(o.requests.total, 'Fundi requests', o.requests.week + ' this week') + k(o.requests.accepted, 'Jobs accepted', o.requests.done + ' completed') +
      '<h3>Projects</h3>' + k(o.projects.open, 'Open projects', o.projects.pending + ' waiting · ' + o.projects.week + ' posted this week') + k(o.offers, 'Offers sent', '') +
      k(o.projects.awarded, 'Projects awarded', '') + k(o.businesses.approved, 'Businesses approved', o.businesses.pending + ' waiting') +
      k(o.reviews.count ? '★ ' + o.reviews.avg : '–', 'Business rating', o.reviews.count + ' review' + (o.reviews.count === 1 ? '' : 's')) +
      '<h3>Money (real M-Pesa payments)</h3>' + k(money(o.money.leadMonth), 'Lead fees this month', money(o.money.leadTotal) + ' all time') +
      k(money(o.money.creditsMonth), 'Credits bought this month', money(o.money.creditsTotal) + ' all time') +
      k(money(o.money.leadMonth + o.money.creditsMonth), 'Total this month', money(o.money.leadTotal + o.money.creditsTotal) + ' all time');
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
})();
