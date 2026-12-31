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
    $('profile').innerHTML = [['Reference', f.ref], ['Phone', f.phone], ['Business', f.business], ['Trades', f.trades], ['County', f.county], ['Sub-county', f.subcounty], ['Main ward', f.ward], ['Other wards', f.otherWards], ['Email', f.email],
      ['Areas (earlier sign-up)', f.otherWards ? '' : f.areas], ['Experience', f.experience], ['Organisation', f.partner || 'On my own'], ['ID verified', f.idChecked === 'YES' ? 'YES ✔' : 'Not yet'], ['Skills verified', f.skills === 'YES' ? 'YES ★' : 'Not yet'],
      ['Verified', f.verified], ['Joined', f.joined]]
      .filter(function (r) { return r[1]; }).map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('');
    $('emailCard').hidden = !!f.email;
    if (f.linkedBiz && $('profile')) $('profile').insertAdjacentHTML('afterbegin', '<dt>Business</dt><dd>🏢 ' + esc(f.linkedBiz) + ' (verified) · fee per job KES ' + esc(f.fee) + '</dd>');
    var tr = $('tradeReq');
    if (tr) {
      tr.hidden = f.verified !== 'YES';
      var have = String(f.trades || ''), sel = $('newTrade');
      sel.innerHTML = '<option value="">Choose a trade…</option>' + TRADES.filter(function (t) { return have.indexOf(t[1]) < 0; })
        .map(function (t) { return '<option value="' + esc(t[1]) + '">' + t[2] + '  ' + esc(t[1]) + '</option>'; }).join('');
    }
    renderVerify();
  }

  // ---------- Photo and badges: uploads straight from the dashboard ----------
  var upMode = '', upTrade = '';
  function vitem(icon, title, status, cls, btn) {
    return '<div class="vitem"><div class="vic">' + icon + '</div><div class="vtx"><b>' + title + '</b><span class="vst ' + cls + '">' + status + '</span></div>' + (btn || '') + '</div>';
  }
  function renderVerify() {
    var f = data.fundi;
    var photo = f.photo
      ? vitem('<img src="' + f.photo + '" alt="">', 'Profile photo', 'Clients can see your photo', 'ok', '<button type="button" class="btn sm ghost" data-up="photo">Change</button>')
      : vitem('📷', 'Profile photo', 'Not yet: add a clear portrait photo of yourself', 'no', '<button type="button" class="btn sm" data-up="photo">Add photo</button>');
    var id = f.idChecked === 'YES' ? vitem('✔', 'ID verified', 'Done. Your ID photo was deleted after checking.', 'ok', '')
      : f.idPending ? vitem('⏳', 'ID verified', 'Received. We are checking it.', 'wait', '<button type="button" class="btn sm ghost" data-up="id">Send again</button>')
      : vitem('🪪', 'ID verified', 'Not yet: upload a photo of your national ID. We only check it, then delete it (<a href="privacy.html#photos" target="_blank" rel="noopener">details</a>).', 'no', '<button type="button" class="btn sm" data-up="id">Upload ID</button>');
    var vt = f.verifiedTrades || [], pt = f.pendingTrades || [], ct = f.certTrades || [], cp = f.certPendingTrades || [];
    var sk = String(f.trades || '').split(/,\s*/).filter(Boolean).map(function (t) {
      var b = ' data-up="work" data-trade="' + esc(t) + '"';
      return vt.indexOf(t) >= 0 ? vitem('✔', esc(t) + ' verified', 'Done. Clients see this badge.', 'ok', '')
        : pt.indexOf(t) >= 0 ? vitem('⏳', esc(t), 'Received. We are checking your photos.', 'wait', '<button type="button" class="btn sm ghost"' + b + '>Add more</button>')
        : vitem('🛠', esc(t), 'Not yet verified: upload 2 to 4 photos of finished ' + esc(t) + ' work.', 'no', '<button type="button" class="btn sm"' + b + '>Send photos</button>');
    }).join('') + String(f.trades || '').split(/,\s*/).filter(Boolean).map(function (t) {
      var b = ' data-up="cert" data-trade="' + esc(t) + '"';
      return ct.indexOf(t) >= 0 ? vitem('🎓', 'Certified: ' + esc(t), 'Done. Clients see the 🎓 Certified badge.', 'ok', '')
        : cp.indexOf(t) >= 0 ? vitem('⏳', 'Certificate: ' + esc(t), 'Received. We are checking your certificate.', 'wait', '<button type="button" class="btn sm ghost"' + b + '>Send again</button>')
        : vitem('🎓', 'Certificate: ' + esc(t) + ' <small>(optional)</small>', 'Upload a photo of your certificate or licence (e.g. NITA, EPRA, KETRB) to get the 🎓 Certified badge.', 'no', '<button type="button" class="btn sm ghost"' + b + '>Upload</button>');
    }).join('') + (f.skills === 'YES' && !vt.length ? vitem('★', 'Skills verified', 'Done (earlier check)', 'ok', '') : '');
    $('verify').innerHTML = photo +
      '<label class="vconsent" id="photoConsentWrap" hidden><input type="checkbox" id="photoConsent"> I agree that CallFundi may show this photo to clients looking for a fundi. I can remove it any time (<a href="privacy.html#photos" target="_blank" rel="noopener">how we use photos</a>).<br><small>Tick the box, then choose your photo.</small></label>' +
      '<div class="msg" id="upMsg"></div>' + id + sk;
  }
  function upMsg(type, t) { var m = $('upMsg'); if (m) { m.className = 'msg ' + type; m.textContent = t; m.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } }
  // Shrink a photo in the phone before sending, so uploads are quick on mobile data.
  function shrink(file, max, quality) {
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(); };
      img.src = url;
    });
  }
  function squareThumb(file) {                                    // small square face photo for client cards
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var side = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 200;
        c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 200, 200);
        URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.75));
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(); };
      img.src = url;
    });
  }
  $('verify').addEventListener('change', function (e) {
    if (e.target.id === 'photoConsent' && e.target.checked) { upMode = 'photo'; $('upFile').click(); }
  });
  $('verify').addEventListener('click', function (e) {
    var b = e.target.closest('[data-up]'); if (!b) return;
    upMode = b.getAttribute('data-up'); upTrade = b.getAttribute('data-trade') || '';
    if (upMode === 'photo' && !$('photoConsent').checked) {
      $('photoConsentWrap').hidden = false; $('photoConsentWrap').scrollIntoView({ behavior: 'smooth', block: 'center' }); return;
    }
    (upMode === 'work' || upMode === 'cert' ? $('upFiles') : $('upFile')).click();
  });
  function sendUpload(body, label) {
    upMsg('info', 'Uploading ' + label + '…');
    body.kind = 'fupload'; body.session = data._session;
    return api(body).then(function (res) {
      if (!res.ok) { if (res.expired) { setSession(null); showForm('login'); } upMsg('err', res.error || 'Upload failed. Please try again.'); return; }
      if (res.photo) data.fundi.photo = res.photo;
      if (res.idPending) data.fundi.idPending = true;
      if (res.workPending) data.fundi.workPending = true;
      if (res.pendingTrades) data.fundi.pendingTrades = res.pendingTrades;
      if (res.certPendingTrades) data.fundi.certPendingTrades = res.certPendingTrades;
      renderVerify();
      upMsg('ok', label.charAt(0).toUpperCase() + label.slice(1) + ' received. Thank you!' + (body.type === 'photo' ? '' : ' We will check it and give you the badge.'));
    }).catch(function () { upMsg('err', 'Could not connect. Please check your internet and try again.'); });
  }
  $('upFile').addEventListener('change', function () {
    var file = this.files[0]; this.value = ''; if (!file) return;
    if (upMode === 'photo') squareThumb(file).then(function (t) { sendUpload({ type: 'photo', thumb: t, consent: 'yes' }, 'your photo'); }, function () { upMsg('err', 'Could not read this photo.'); });
    else shrink(file, 1400, 0.8).then(function (im) { sendUpload({ type: 'id', image: im }, 'your ID photo'); }, function () { upMsg('err', 'Could not read this photo.'); });
  });
  $('upFiles').addEventListener('change', function () {
    var files = [].slice.call(this.files, 0, upMode === 'cert' ? 3 : 4); this.value = ''; if (!files.length) return;
    if (upMode === 'cert') return Promise.all(files.map(function (fl) { return shrink(fl, 1600, 0.82); }))
      .then(function (ims) { sendUpload({ type: 'cert', images: ims, trade: upTrade }, 'your certificate for ' + upTrade); }, function () { upMsg('err', 'Could not read this photo.'); });
    Promise.all(files.map(function (fl) { return shrink(fl, 1200, 0.75); }))
      .then(function (ims) { sendUpload({ type: 'work', images: ims, trade: upTrade }, (files.length > 1 ? 'your photos' : 'your photo') + (upTrade ? ' for ' + upTrade : '')); }, function () { upMsg('err', 'Could not read these photos.'); });
  });

  // ---- Add my email (for "Forgot password?") ----
  $('saveEmail').addEventListener('click', function () {
    var e = $('myEmail').value.trim(), m = $('emailMsg'), btn = this;
    var show = function (t, h) { m.className = 'msg ' + t; m.style.display = 'block'; m.innerHTML = h; };
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { show('err', 'Please check your email address.'); return; }
    btn.disabled = true; show('info', 'Saving…');
    api({ kind: 'femail', session: data._session, email: e }).then(function (res) {
      btn.disabled = false;
      if (!res.ok) { if (res.expired) { setSession(null); showForm('login'); msg('err', esc(res.error)); return; } show('err', esc(res.error)); return; }
      data.fundi.email = res.email; render();
    }).catch(function () { btn.disabled = false; show('err', 'Could not connect. Please try again.'); });
  });

  // ---- Edit my wards (Ward 2 and Ward 3; the main ward stays) ----
  function opts(items, prompt, val) {
    return '<option value="">' + prompt + '</option>' + items.map(function (x) { return '<option' + (x === val ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('');
  }
  function wardGroup(n, val) {
    var p = String(val || '').split(', '), w = p.length === 3 ? p[0] : '', sc = p.length === 3 ? p[1] : '', c = p.length === 3 ? p[2] : '';
    var L = window.KENYA_LOC || {}, subs = c ? Object.keys(L[c] || {}) : [], wards = c && sc ? ((L[c] || {})[sc] || []) : [];
    return '<div class="wg" data-n="' + n + '"><div class="wg-h"><b>Extra ward ' + (n - 1) + '</b> <button type="button" class="link-btn" data-clear>Remove</button></div>' +
      '<label>County<select data-c>' + opts(Object.keys(L), 'Choose county', c) + '</select></label>' +
      '<label>Sub-county<select data-s' + (c ? '' : ' disabled') + '>' + opts(subs, c ? 'Choose sub-county' : 'Choose county first', sc) + '</select></label>' +
      '<label>Ward<select data-w' + (sc ? '' : ' disabled') + '>' + opts(wards, sc ? 'Choose ward' : 'Choose sub-county first', w) + '</select></label></div>';
  }
  function wmsg(type, t) { var m = $('wardsMsg'); m.className = 'msg ' + type; m.style.display = 'block'; m.innerHTML = t; }
  $('editWards').addEventListener('click', function () {
    if (!data) return;
    var box = $('wardsBox'), f = data.fundi;
    if (!box.hidden) { box.hidden = true; return; }
    if (!window.KENYA_LOC) { box.hidden = false; box.innerHTML = '<p class="msg err" style="display:block">Could not load the ward list. Please refresh the page.</p>'; return; }
    box.hidden = false;
    box.innerHTML = '<p class="note">Your main ward: <b>' + esc([f.ward, f.subcounty, f.county].filter(Boolean).join(', ')) + '</b>. ' +
      'Add up to 2 more wards where you work. They can be in another sub-county or a neighbouring county.</p>' +
      wardGroup(2, f.ward2) + wardGroup(3, f.ward3) +
      '<div class="wg-btns"><button type="button" class="btn" id="saveWards">Save my wards</button> <button type="button" class="btn dark" id="cancelWards">Cancel</button></div>' +
      '<div id="wardsMsg" class="msg"></div>';
    var L = window.KENYA_LOC;
    box.querySelectorAll('.wg').forEach(function (g) {
      var c = g.querySelector('[data-c]'), s = g.querySelector('[data-s]'), w = g.querySelector('[data-w]');
      c.addEventListener('change', function () {
        s.innerHTML = opts(Object.keys(L[c.value] || {}), c.value ? 'Choose sub-county' : 'Choose county first', ''); s.disabled = !c.value;
        w.innerHTML = opts([], 'Choose sub-county first', ''); w.disabled = true;
      });
      s.addEventListener('change', function () {
        w.innerHTML = opts(((L[c.value] || {})[s.value]) || [], s.value ? 'Choose ward' : 'Choose sub-county first', ''); w.disabled = !s.value;
      });
      g.querySelector('[data-clear]').addEventListener('click', function () {
        c.value = ''; c.dispatchEvent(new Event('change'));
      });
    });
    $('cancelWards').addEventListener('click', function () { box.hidden = true; });
    $('saveWards').addEventListener('click', function () {
      var vals = [], bad = false;
      box.querySelectorAll('.wg').forEach(function (g) {
        var c = g.querySelector('[data-c]').value, s = g.querySelector('[data-s]').value, w = g.querySelector('[data-w]').value;
        if (!c && !s && !w) { vals.push(''); return; }
        if (!c || !s || !w) bad = true;
        vals.push([w, s, c].join(', '));
      });
      if (bad) { wmsg('err', 'Please finish choosing each ward, or tap Remove.'); return; }
      var btn = this; btn.disabled = true; wmsg('info', 'Saving…');
      api({ kind: 'fwards', session: data._session, ward2: vals[0], ward3: vals[1] }).then(function (res) {
        btn.disabled = false;
        if (!res.ok) { if (res.expired) { setSession(null); showForm('login'); msg('err', esc(res.error)); return; } wmsg('err', esc(res.error)); return; }
        f.ward2 = res.ward2; f.ward3 = res.ward3; f.otherWards = [res.ward2, res.ward3].filter(String).join('; ');
        render(); $('wardsBox').hidden = false;
        $('wardsBox').innerHTML = '<p class="msg ok" style="display:block">✔ Saved. Clients in ' + (f.otherWards ? 'these wards can now find you: ' + esc(f.otherWards) : 'your main ward can find you') + '.</p>';
      }).catch(function () { btn.disabled = false; wmsg('err', 'Could not connect. Please try again.'); });
    });
  });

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

  // ---------- Ask to add a trade (checked by CallFundi) ----------
  var atb = $('addTradeBtn');
  if (atb) {
    atb.addEventListener('click', function () { $('tradeBox').hidden = !$('tradeBox').hidden; });
    $('sendTrade').addEventListener('click', function () {
      var m = $('tradeMsg'), b = this;
      function say(t, h) { m.className = 'msg ' + t; m.innerHTML = h; m.style.display = 'block'; }
      if (!$('newTrade').value) return say('err', 'Please choose a trade.');
      b.disabled = true; say('info', 'Sending…');
      api({ kind: 'ftrade', session: data._session, trade: $('newTrade').value, why: $('tradeWhy').value }).then(function (r) {
        b.disabled = false;
        if (!r.ok) return say('err', esc(r.error));
        say('ok', '✔ Request sent. We will check it and let you know on WhatsApp. We may ask for photos of your work.'); $('tradeWhy').value = '';
      }).catch(function () { b.disabled = false; say('err', 'Could not connect. Please try again.'); });
    });
  }

  // ---------- Delete my account ----------
  var del = $('deleteAcct');
  if (del) del.addEventListener('click', function () {
    cfDeleteDialog('<p>Your fundi profile will no longer be shown to clients, any job offers waiting for you will go back to the clients, and your photos, ID, free job leads and personal details will be removed.</p>').then(function (yes) {
      if (!yes) return;
      del.disabled = true; del.textContent = 'Deleting…';
      api({ kind: 'fdelete', session: data._session, confirm: 'DELETE' }).then(function (r) {
        if (!r.ok) { del.disabled = false; del.textContent = '🗑 Delete my account'; alert(r.error); return; }
        setSession(null); cfDeletedPage('fundi / technician');
      }).catch(function () { del.disabled = false; del.textContent = '🗑 Delete my account'; alert('Could not connect. Please try again.'); });
    });
  });
})();
