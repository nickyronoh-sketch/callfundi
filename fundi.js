/* CallFundi — fundi login and dashboard */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var SESSION = 'itafundi-fundi-session', data = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function msg(type, html) { var m = $('loginMsg'); m.className = 'msg ' + type; m.innerHTML = html; }
  function api(body) {
    return fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
  function getSession() { try { return sessionStorage.getItem(SESSION) || localStorage.getItem(SESSION); } catch (e) { return null; } }
  function setSession(s, remember) {
    try { sessionStorage.removeItem(SESSION); localStorage.removeItem(SESSION); if (s) (remember ? localStorage : sessionStorage).setItem(SESSION, s); } catch (e) {}
  }
  function showForm(which) {
    $('loginForm').hidden = which !== 'login'; $('forgotForm').hidden = which !== 'forgot'; $('resetForm').hidden = which !== 'reset';
    $('login').hidden = false; $('board').hidden = true;
  }
  function load(session) {
    if (!ITAFUNDI.ENDPOINT) { msg('err', 'Login is not available right now.'); return; }
    msg('info', 'Loading…');
    fetch(ITAFUNDI.ENDPOINT + '?action=fundi&session=' + encodeURIComponent(session))
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res.ok) { if (res.expired) setSession(null); showForm('login'); msg('err', esc(res.error || 'Could not open your dashboard.')); return; }
        data = res; data._session = session; $('loginMsg').className = 'msg'; render();
      })
      .catch(function () { msg('err', 'Could not connect. Please check your internet and try again.'); });
  }
  function yes(v) { return String(v).toUpperCase() === 'YES'; }
  function render() {
    $('login').hidden = true; $('board').hidden = false;
    var f = data.fundi, j = data.jobs;
    $('fName').textContent = f.name;
    $('updated').textContent = 'Updated ' + data.updated;
    var ready = yes(f.verified) && yes(f.active);
    $('banner').innerHTML = ready
      ? '<div class="banner go"><b>You are verified and active.</b> When a client near you chooses you, we send you the job on WhatsApp' +
        ' and it appears below as a <b>New job offer</b>. Open it to see the work, then pay KES ' + esc(f.fee) + ' by M-Pesa to accept and get the client’s number.' +
        (f.credits ? '<br>You have <b>' + f.credits + ' free lead credit' + (f.credits > 1 ? 's' : '') + '</b>.' : '') + '</div>'
      : '<div class="banner wait"><b>Waiting for verification.</b> We will contact you to check your ID and your reference. You will start receiving jobs once you are verified.' +
        (f.partner ? '<br>Registered through <b>' + esc(f.partner) + '</b>.' : '') + '</div>';
    $('kpis').innerHTML = [[f.offers || 0, 'New job offers'], [f.jobs, 'Jobs accepted'], [f.done, 'Jobs completed'], [f.rating || '–', 'Average rating']]
      .map(function (k) { return '<div class="kpi"><b>' + esc(k[0]) + '</b><span>' + k[1] + '</span></div>'; }).join('');
    $('jobs').innerHTML = j.length ? j.map(function (x) {
      if (x.status === 'NEW JOB OFFER') {
        return '<div class="job offer"><div class="h"><b>' + esc(x.trade) + ' · ' + esc(x.ref) + '</b><span class="pill NEW">NEW JOB OFFER</span></div>' +
          '<div class="meta">' + esc([x.ward ? x.ward + ' ward' : '', x.subcounty, x.county].filter(Boolean).join(', ')) + (x.place ? ' · ' + esc(x.place) : '') +
          (x.when ? ' · ' + esc(x.when) : '') + ' · ' + esc(x.date) + '</div>' +
          '<div class="cust"><b>Client:</b> ' + esc(x.customer) + '<br><b>Work needed:</b> ' + esc(x.problem) + '</div>' +
          '<a class="btn sm" href="' + esc(x.offer) + '">View and accept · KES ' + esc(x.fee) + '</a></div>';
      }
      var cust = x.phone ? '<div class="cust"><b>Customer:</b> ' + esc(x.customer) + ' · <a href="tel:+' + esc(x.phone) + '">Call</a> · ' +
        '<a href="https://wa.me/' + esc(x.phone) + '" target="_blank" rel="noopener">WhatsApp</a><br>' +
        (x.problem ? '<b>Problem:</b> ' + esc(x.problem) : '') + '</div>' : '';
      return '<div class="job"><div class="h"><b>' + esc(x.trade) + ' · ' + esc(x.ref) + '</b><span class="pill ' + esc(x.status) + '">' + esc(x.status) + '</span></div>' +
        '<div class="meta">' + esc([x.town, x.ward, x.subcounty, x.county].filter(Boolean).join(', ')) + (x.place ? ' · ' + esc(x.place) : '') + (x.when ? ' · ' + esc(x.when) : '') +
        ' · Requested ' + esc(x.date) + (x.completed ? ' · Completed ' + esc(x.completed) : '') + (x.rating ? ' · Rating ' + esc(x.rating) + '/5' : '') + '</div>' + cust + '</div>';
    }).join('') : '<p class="note" style="margin:0">No jobs yet. When we match you with a customer, the job will show here.</p>';
    $('profile').innerHTML = [['Reference', f.ref], ['Phone', f.phone], ['Business', f.business], ['Trades', f.trades], ['County', f.county], ['Sub-county', f.subcounty], ['Main ward', f.ward], ['Other wards', f.otherWards],
      ['Areas (earlier sign-up)', f.otherWards ? '' : f.areas], ['Experience', f.experience], ['Organisation', f.partner || 'On my own'], ['ID verified', f.idChecked === 'YES' ? 'YES ✔' : 'Not yet: send us a photo of your ID on WhatsApp'],
      ['Skills verified', f.skills === 'YES' ? 'YES ★' : 'Not yet: send photos of your work or a certificate on WhatsApp'],
      ['Verified', f.verified], ['Joined', f.joined]]
      .filter(function (r) { return r[1]; }).map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('');
  }

  $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = this.querySelector('button'); btn.disabled = true; msg('info', 'Logging in…');
    api({ kind: 'flogin', phone: $('lphone').value.trim(), password: $('lpass').value })
      .then(function (res) {
        btn.disabled = false;
        if (!res.ok) { msg('err', esc(res.error)); return; }
        setSession(res.session, $('remember').checked); $('lpass').value = ''; load(res.session);
      })
      .catch(function () { btn.disabled = false; msg('err', 'Could not connect. Please try again.'); });
  });
  $('toForgot').addEventListener('click', function (e) { e.preventDefault(); $('fphone').value = $('lphone').value; showForm('forgot'); $('loginMsg').className = 'msg'; });
  document.querySelectorAll('.toLogin').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); showForm('login'); $('loginMsg').className = 'msg'; }); });
  $('forgotForm').addEventListener('submit', function (e) {
    e.preventDefault(); msg('info', 'Sending…');
    api({ kind: 'fforgot', phone: $('fphone').value.trim() }).then(function (res) { msg('ok', esc(res.message || 'Done.')); })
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
  $('refresh').addEventListener('click', function () { if (data) load(data._session); });
  $('logout').addEventListener('click', function () {
    if (data) api({ kind: 'flogout', session: data._session }).catch(function () {});
    setSession(null); data = null; showForm('login'); $('loginMsg').className = 'msg';
  });

  if (resetToken) showForm('reset');
  else { var s = getSession(); if (s) load(s); }
})();
