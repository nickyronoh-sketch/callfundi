/* CallFundi — businesses and consultants: sign-up (business-join.html) and dashboard (business.html) */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function api(body) {
    return fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }

  // Read a file as a data URL; photos are made smaller, PDFs must be under 3 MB.
  function readDoc(input) {
    var f = input.files && input.files[0];
    if (!f) return Promise.resolve('');
    if (f.type === 'application/pdf') {
      if (f.size > 3000000) return Promise.reject('The PDF "' + f.name + '" is larger than 3 MB. Please send a smaller file or a photo.');
      return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { no('Could not read ' + f.name); }; r.readAsDataURL(f); });
    }
    if (!/^image\//.test(f.type)) return Promise.reject('Please upload a photo or a PDF.');
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(f);
      img.onload = function () {
        var s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = function () { no('Could not read ' + f.name); };
      img.src = url;
    });
  }
  // ================= Sign-up =================
  var form = $('bizForm');
  if (form) {
    var box = $('countyBox'), all = $('allKenya');
    (window.COUNTIES || []).forEach(function (c) {
      var l = document.createElement('label'); l.innerHTML = '<input type="checkbox" name="areas" value="' + esc(c) + '"> ' + esc(c); box.appendChild(l);
    });
    var home = form.querySelector('[name=county]');
    home.addEventListener('change', function () {                // tick the home county by default
      var cb = box.querySelector('input[value="' + home.value.replace(/"/g, '') + '"]'); if (cb) cb.checked = true;
    });
    all.addEventListener('change', function () { box.style.opacity = all.checked ? .4 : 1; box.querySelectorAll('input').forEach(function (i) { i.disabled = all.checked; }); });

    var wantCat = new URLSearchParams(location.search).get('cat');
    if (wantCat === 'equip') setTimeout(function () {                // equipment owners: open the Equipment hire group
      var fold = [].slice.call(form.querySelectorAll('details.tfold')).filter(function (x) { return /Equipment hire/.test(x.querySelector('summary').textContent); })[0];
      if (fold) fold.open = true;
      var en = form.querySelector('input[name="btype"][value="Enterprise / specialist service"]'); if (en && !form.querySelector('input[name="btype"]:checked')) en.checked = true;
      var bn = document.createElement('div'); bn.className = 'msg info'; bn.style.display = 'block';
      bn.innerHTML = '<b>🚜 Equipment owners:</b> tick the <b>Equipment hire</b> types you supply (open the 🚜 Equipment hire group below). Working on your own? Choose <b>Consultant (individual)</b>. You will get alerts and send offers on equipment requests using bid credits.';
      form.insertBefore(bn, form.firstChild);
    }, 0);
    if (wantCat) setTimeout(function () {                          // e.g. business-join.html?cat=Biomedical equipment
      var cb = form.querySelector('input[name="categories"][value="' + wantCat.replace(/"/g, '') + '"]'); if (!cb) return;
      cb.checked = true; var fb = form.querySelector('[data-pcats="folds"]'); if (fb && fb._countF) fb._countF();
      if (wantCat === 'Biomedical equipment') {                    // biomedical: a simpler form with only what applies
        var q1 = function (sel) { return document.querySelector(sel); };
        var h1 = q1('.page-head h1'), hp = q1('.page-head p');
        if (h1) h1.textContent = 'Register as a biomedical technician or company';
        if (hp) hp.textContent = 'For biomedical engineers, technologists and technicians, and companies that install and repair hospital, clinic, lab and dental equipment. Hospitals and clinics post jobs, and you send quotations.';
        document.title = 'Register as a biomedical technician — CallFundi';
        var bn = form.querySelector('[name="bname"]'), bl = bn && bn.closest('label');
        if (bl) { bl.querySelector('span').innerHTML = 'Your business name, or your full name if you work alone <span class="req">*</span>'; bn.placeholder = 'e.g. Kip Biomedical Services, or Kiprono Langat'; }
        var labels = { 'Consultant (individual)': ['👤', 'Individual technician / engineer'], 'Company / contractor': ['🏢', 'Biomedical company'], 'Enterprise / specialist service': ['🛠️', 'Specialist enterprise'] };
        form.querySelectorAll('input[name="btype"]').forEach(function (r) {
          var lab = r.closest('label'), L = labels[r.value];
          if (!L) { lab.style.display = 'none'; r.disabled = true; return; }
          lab.querySelector('.scat-ico').textContent = L[0]; lab.querySelector('b').textContent = L[1];
          if (r.value === 'Consultant (individual)') { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
        });
        var fb2 = form.querySelector('[data-pcats="folds"]'), wrap = fb2 && fb2.parentNode;
        if (wrap) {
          wrap.querySelector('b').textContent = 'Your work';
          var hint = wrap.querySelector('.hint'); if (hint) hint.textContent = 'You will see biomedical equipment projects from hospitals, clinics and labs.';
          fb2.style.display = 'none';
          var tag = document.createElement('div'); tag.className = 'scats'; tag.style.marginTop = '8px';
          tag.innerHTML = '<span class="scat pick on" style="cursor:default"><span class="scat-ico">🩺</span><b>Biomedical equipment</b></span>';
          wrap.appendChild(tag);
        }
        var role = form.querySelector('[name="role"]'); if (role) role.placeholder = 'e.g. Biomedical engineer, Director';
        var vh = q1('#verifyHint');
        if (vh) vh.innerHTML = '✅ After we approve you, upload your <b>professional certificate</b> (e.g. diploma or degree in biomedical engineering) from your dashboard to get verified. A <b>KETRB or PPB licence</b> adds an extra badge. <b>Only verified technicians and companies can send offers.</b>';
        var sb = form.querySelector('button[type=submit]'); if (sb) sb.textContent = 'Register';
        var other = document.createElement('p'); other.className = 'hint';
        other.innerHTML = 'Not biomedical? <a href="business-join.html">Register for other types of work</a>.';
        form.parentNode.insertBefore(other, form);
      }
    }, 0);
    if (new URLSearchParams(location.search).get('from') === 'fundi' && window.cfTakePrefill) {
      var pf = cfTakePrefill();
      if (pf && pf.from === 'fundi') {
        var set = function (n, v) { var el = form.querySelector('[name="' + n + '"]'); if (el && v) el.value = v; };
        set('contact', pf.name); set('phone', pf.phone); set('email', pf.email); set('bname', pf.business);
        var cs = form.querySelector('select[name="county"]'); if (cs && pf.county) cs.value = pf.county;
        var want = []; (pf.trades || []).forEach(function (t) { (TRADE_TO_CATS[t] || []).forEach(function (c) { if (want.indexOf(c) < 0) want.push(c); }); });
        want = want.slice(0, 4);
        setTimeout(function () { form.querySelectorAll('input[name="categories"]').forEach(function (c) { if (want.indexOf(c.value) >= 0) c.checked = true; }); var fb = form.querySelector('[data-pcats="folds"]'); if (fb && fb._countF) fb._countF(); }, 0);
        var nb = document.createElement('div'); nb.className = 'msg info'; nb.style.display = 'block';
        nb.innerHTML = 'We filled in your details from your fundi account. Add your business name, registration and the counties you work in.';
        form.insertBefore(nb, form.firstChild);
      }
    }
    form.addEventListener('change', function (e) {
      if (e.target.name !== 'categories' || !e.target.checked) return;
      if (form.querySelectorAll('input[name="categories"]:checked').length > 4) { e.target.checked = false; alert('You can choose up to 4 categories: the work you do best.'); }
    });
    var msg = $('bizMsg');
    function show(type, html) { msg.className = 'msg ' + type; msg.innerHTML = html; msg.style.display = 'block'; msg.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(form), d = {};
      fd.forEach(function (v, k) { if (k === 'categories' || k === 'areas') (d[k] = d[k] || []).push(v); else d[k] = v; });
      if (d.website) return;
      if (!String(d.bname || '').trim() || !String(d.contact || '').trim()) return show('err', 'Please enter the business name and the contact person.');
      if (!d.btype) return show('err', 'Please choose the type of business.');
      if (!(d.categories || []).length) return show('err', 'Please choose at least one category of work.');
      if ((d.categories || []).length > 4) return show('err', 'Please choose up to 4 categories: the work you do best. Large firms that do more can WhatsApp us on 0702 468 500.');
      if (!d.county) return show('err', 'Please choose your home county.');
      if (d.allkenya !== 'yes' && !(d.areas || []).length) return show('err', 'Please choose the counties you work in, or tick "All of Kenya".');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(d.email || '').trim())) return show('err', 'Please enter a valid email address.');
      if (String(d.password || '').length < 8) return show('err', 'Password must be at least 8 characters.');
      if (d.password !== d.password2) return show('err', 'The two passwords do not match.');
      if (d.consent !== 'yes') return show('err', 'Please tick the box to accept the terms.');
      delete d.password2; d.kind = 'bjoin';
      var btn = form.querySelector('button[type=submit]'); btn.disabled = true; show('info', 'Sending… please wait.');
      api(d).then(function (res) {
        btn.disabled = false;
        if (!res.ok) return show('err', esc(res.error || 'Something went wrong. Please try again.'));
        form.hidden = true;
        show('ok', '<b>✔ ' + esc(d.bname) + ' is registered! Reference ' + esc(res.id) + '.</b><br>We will check your details and email <b>' + esc(d.email) + '</b> once you are approved.' +
          '<p style="margin:10px 0 4px"><b>What to do next:</b> log in to:</p><ul style="margin:0 0 8px;padding-left:20px">' +
          '<li>add your <b>registration number</b>, <b>licence</b> and <b>documents</b> to get verified;</li><li>see your approval status and your credit wallet.</li></ul>' +
          'Only verified businesses can send offers on projects.<br><a class="btn" href="business.html" style="margin-top:10px">Log in to my dashboard</a>' +
          '<div class="cross-invite">👷 <b>Do you also do repairs and small jobs yourself?</b> Create a fundi / technician account too, and clients near you can request you for quick jobs. We will fill in your details for you.' +
          '<br><a class="btn" href="join.html?from=business">Create my fundi / technician account</a></div>');
        if (window.cfSavePrefill) cfSavePrefill({ from: 'business', name: d.contact, phone: d.phone, email: d.email, county: d.county, business: d.bname, categories: d.categories || [] });
      }).catch(function (err) { btn.disabled = false; show('err', typeof err === 'string' ? esc(err) : 'Could not connect. Please check your internet and try again.'); });
    });
  }

  // ================= Dashboard =================
  if (!$('bLogin')) return;
  var KEY = 'callfundi-business-session', data = null;
  function getS() { try { return sessionStorage.getItem(KEY) || localStorage.getItem(KEY); } catch (e) { return null; } }
  function setS(s, remember) { try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); if (s) (remember ? localStorage : sessionStorage).setItem(KEY, s); } catch (e) {} }
  function lmsg(type, html) { var m = $('loginMsg'); m.className = 'msg ' + type; m.innerHTML = html; m.style.display = type ? 'block' : 'none'; }
  function showForm(w) { $('bLogin').hidden = w !== 'login'; $('bForgot').hidden = w !== 'forgot'; $('bReset').hidden = w !== 'reset'; $('login').hidden = false; $('board').hidden = true; }
  window.cfReloadDash = function () { if (data && data._s) load(data._s); };
  function load(s) {
    lmsg('info', 'Loading…');
    fetch(ITAFUNDI.ENDPOINT + '?action=business&session=' + encodeURIComponent(s)).then(function (r) { return r.json(); }).then(function (res) {
      if (!res.ok) { if (res.expired) setS(null); showForm('login'); lmsg('err', esc(res.error || 'Could not open your dashboard.')); return; }
      data = res; data._s = s; lmsg(''); render();
      var nx = new URLSearchParams(location.search).get('next'); if (nx && /^project\.html\?id=/.test(nx) && !window._went) { window._went = 1; location.href = nx; }
    }).catch(function () { lmsg('err', 'Could not connect. Please check your internet and try again.'); });
  }
  function render() {
    var b = data.business;
    $('login').hidden = true; $('board').hidden = false;
    if (window.cfEquipCard && b.status === 'APPROVED') cfEquipCard($('equipCard'), data, 'b', data._s, api);
    if (window.cfHireCard && data.hire) cfHireCard($('hireCard'), data.hire, 'b', data._s, api, { county: b.county, phone: b.phone });
    $('bName').textContent = b.name;
    $('bBadges').innerHTML = (b.regok ? '<span class="badge id">✔ Registered business</span>' : '') + (b.certok ? '<span class="badge cert">🎓 Certified professional</span>' : '') + (b.licok ? '<span class="badge sk">★ ' + esc(String(b.licbody).split(' (')[0]) + ' licence verified</span>' : '') +
      (!b.regok && !b.licok && !b.certok ? '<span class="badge reg">Not yet verified</span>' : '');
    $('bMeta').textContent = b.type + ' · ' + b.categories;
    $('bStatus').innerHTML = b.status === 'APPROVED'
      ? '<div class="msg ok" style="display:block;margin:0"><b>You are approved.</b> ' + (b.regok || b.licok ? 'You can send offers on open projects in your categories and counties.' : 'One more step: get verified below to start sending offers.') + '</div>'
      : b.status === 'PENDING' ? '<div class="msg info" style="display:block;margin:0"><b>Waiting for approval.</b> We are checking your details, usually within a day.</div>'
      : '<div class="msg err" style="display:block;margin:0">This account is not active. Please contact CallFundi on 0702 468 500.</div>';
    $('bCredits').textContent = b.credits;
    var pr = data.projects || [], SZ = { SMALL: 'Small · 2 credits', MEDIUM: 'Medium · 5 credits', LARGE: 'Large · 10 credits' };
    $('bProjects').innerHTML = b.status !== 'APPROVED' ? '<p class="note" style="margin:0">Once you are approved, open projects in your categories and counties will show here.</p>'
      : pr.length ? pr.map(function (p) {
        return '<a class="lead-row" href="project.html?id=' + encodeURIComponent(p.ref) + '"><b>' + esc(p.title) + '</b><span>' + esc(p.category) + ' · ' + esc([p.town, p.county].filter(Boolean).join(', ')) +
          ' · ' + esc(p.level ? p.level + ' · ' + p.credits + ' credits' : SZ[p.size] || '') + ' · offers until ' + esc(p.deadline) + '</span></a>';
      }).join('') : '<p class="note" style="margin:0">No open projects in your categories and counties right now. We will show new ones here.</p>';
    $('bPrice').textContent = '';
    if (b.status === 'APPROVED' && window.cfTopup) window.cfTopup($('bTopup'), data._s, data.packs, b.phone, function () { setTimeout(function () { load(data._s); }, 1500); });
    var al = data.alerts, ac = $('alertCard');
    if (ac) {
      ac.hidden = b.status !== 'APPROVED' || !al;
      if (al) {
        $('alertOn').checked = al.on;
        $('alertText').innerHTML = 'We email you when a project in your categories (<b>' + esc(b.categories) + '</b>) is posted in ' + (b.area === 'All of Kenya' ? '<b>any county</b>' : 'the counties you work in (<b>' + esc(b.area) + '</b>)') + '.';
      }
    }
    var rt = data.rating || { count: 0, recent: [] };
    if ($('revCard')) {
      $('revCard').hidden = b.status !== 'APPROVED';
      $('bReviews').innerHTML = rt.count ? '<p style="margin:0 0 8px"><span class="credit-big" style="font-size:2rem">★ ' + rt.avg + '</span> from ' + rt.count + ' review' + (rt.count > 1 ? 's' : '') + '</p>' +
        rt.recent.map(function (r) {
          return (window.cfRevHtml ? cfRevHtml(r) : '') + (r.reply ? '' : '<div class="reply-box" data-ref="' + esc(r.ref) + '"><button type="button" class="link-btn rp-open">Reply once to this review</button>' +
            '<div hidden><textarea rows="2" maxlength="400" style="width:100%;padding:8px;border:1.5px solid #d6d0c9;border-radius:10px;font:inherit" placeholder="Thank the client, or explain politely"></textarea><button type="button" class="btn sm rp-send">Send reply</button><div class="msg"></div></div></div>');
        }).join('')
        : '<p class="note" style="margin:0">No reviews yet. When a client chooses you, they can rate your work here. Good reviews help you win more projects.</p>';
    }
    if ($('verifyCard')) {
      var vc = $('verifyCard'), done = b.regok && (b.licok || b.licbody === 'None' || !b.licno);
      vc.hidden = b.status === 'REJECTED';
      $('vStatus').innerHTML = '<div class="vlist"><span class="' + (b.regok ? 'ok' : 'no') + '">' + (b.regok ? '✔' : '○') + ' Registered business</span><span class="' + (b.certok ? 'ok' : 'no') + '">' + (b.certok ? '🎓' : '○') + ' Professional certificate</span><span class="' + (b.licok ? 'ok' : 'no') + '">' + (b.licok ? '★' : '○') + ' Licence verified</span></div>' +
        (b.verifyPending ? '<div class="msg info" style="display:block">⏳ <b>We are checking your documents.</b> Usually within a day.</div>'
          : (b.regok || b.licok || b.certok) ? '<p class="hint" style="margin:0">✔ You can send offers. Clients see your badges on your offers and profile.</p>' : '<div class="msg err" style="display:block;margin:0"><b>Get verified to send offers.</b> Only verified businesses can bid. Send any one of these below: your registration certificate, a professional certificate (diploma, degree or trade test), or your professional licence.</div>');
      var f = $('vForm');
      f.regno.value = b.regno || ''; f.regno.disabled = b.regok; f.regno.closest('label').hidden = b.regok;
      f.licbody.value = b.licbody || 'None'; f.licno.value = b.licno || ''; f.licbody.disabled = f.licno.disabled = b.licok; f.licbody.closest('.row2').hidden = b.licok;
      f.services.value = b.services || ''; f.about.value = b.about || ''; f.web.value = b.web || '';
      if (b.years && [].some.call(f.years.options, function (o) { return o.value === b.years; })) f.years.value = b.years;
      $('vDocs').hidden = b.regok && b.licok && b.certok; $('vOpen').textContent = done ? '✏️ Edit business profile' : (b.regok ? '★ Add licence / edit profile' : '✅ Get verified / complete profile');
    }
    var sj = data.smallJobs, sc = $('smallCard');
    if (sc && sj) {
      sc.hidden = !sj.eligible || b.status !== 'APPROVED';
      $('smallBody').innerHTML = sj.linked
        ? (sj.linked.approved ? '<div class="msg ok" style="display:block;margin:0"><b>✔ Your small-jobs profile is live.</b> Clients near you looking for <b>' + esc(sj.linked.trades) + '</b> can choose you. ' +
            ((b.regok || b.licok) ? 'They see <b>' + esc(b.name) + '</b> with a 🏢 Verified business badge. The fee per job is KES ' + sj.fee + '.' : 'Get verified to show your business name and the Verified business badge.') + '</div>'
          : '<div class="msg info" style="display:block;margin:0">⏳ Your small-jobs profile is waiting for approval.</div>') +
          '<p style="margin:10px 0 0"><a href="fundi.html">Open your small-jobs dashboard (log in with your phone number) →</a></p>'
        : '<p style="margin:0 0 10px">Clients also search for quick repairs and installations near them. Create a small-jobs profile, and they can choose <b>' + esc(b.name) + '</b> directly. ' +
          'You pay KES ' + sj.fee + ' only when you accept a job and get the client\'s number.</p>' +
          '<p class="hint" style="margin:0 0 10px">You choose your trades and the wards you cover. We fill in your details for you.</p><button type="button" class="btn" id="smallGo">Create my small-jobs profile</button>';
      var sg = $('smallGo');
      if (sg) sg.onclick = function () { if (window.cfSavePrefill) cfSavePrefill({ from: 'business', name: b.contact, phone: b.phone, email: b.email, county: b.county, business: b.name, categories: String(b.categories || '').split(/,\s*/) }); location.href = 'join.html?from=business'; };
    }
    var bd = data.bids || [];
    $('bBids').innerHTML = bd.length ? bd.map(function (x) {
      return '<a class="lead-row" href="project.html?id=' + encodeURIComponent(x.project) + '"><b>' + esc(x.title) + '</b><span>KES ' + Number(x.price).toLocaleString('en-KE') + ' · ' + esc(x.duration) +
        ' · ' + (x.status === 'CHOSEN' ? '<b style="color:#2e7d32">🎉 Chosen! Client: ' + esc(x.client.name) + ', ' + esc(x.client.phone) + '</b>' : x.status === 'NOT CHOSEN' ? 'client chose another offer (most credits returned)' : x.status === 'REFUNDED' ? 'credits refunded' : x.status === 'WITHDRAWN' ? 'you withdrew this offer' :
          x.projectStatus === 'OPEN' ? 'open until ' + esc(x.deadline) + ' (you can edit)' : 'waiting for the client to choose') + '</span></a>';
    }).join('') : '<p class="note" style="margin:0">You have not sent any offers yet. Open a project below to send one.</p>';
    var pu = data.purchases || [];
    $('bLedger').innerHTML = (pu.length ? '<details style="margin-top:10px"><summary>🧾 Receipts for credits bought</summary><table class="credit-table">' + pu.map(function (x) {
      return '<tr><td>' + esc(x.date) + '</td><td>' + x.credits + ' credits · KES ' + Number(x.amount).toLocaleString('en-KE') + '</td><td><a href="receipt.html?ref=' + encodeURIComponent(x.ref) + '">Receipt</a></td></tr>';
    }).join('') + '</table></details>' : '') + ((data.ledger || []).length ? '<details style="margin-top:10px"><summary>Wallet history</summary><table class="credit-table">' + data.ledger.map(function (x) {
      return '<tr><td>' + esc(x.date) + '</td><td>' + esc(x.reason) + '</td><td><b>' + (x.change > 0 ? '+' : '') + x.change + '</b></td></tr>';
    }).join('') + '</table></details>' : '');
    $('bProfile').innerHTML = [['Reference', b.ref], ['Contact', b.contact + (b.role ? ' (' + b.role + ')' : '')], ['Phone', b.phone], ['Email', b.email], ['Type', b.type],
      ['Categories', b.categories], ['Services', b.services], ['Based in', [b.town, b.county].filter(Boolean).join(', ')], ['Works in', b.area],
      ['Registration no.', b.regno], ['Licence', b.licbody !== 'None' && b.licno ? b.licbody + ' · ' + b.licno : ''], ['Years in operation', b.years], ['Website', b.web], ['About', b.about]]
      .filter(function (r) { return r[1]; }).map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('');
  }
  $('bLogin').addEventListener('submit', function (e) {
    e.preventDefault(); var btn = this.querySelector('button'); btn.disabled = true; lmsg('info', 'Logging in…');
    api({ kind: 'blogin', email: $('bEmail').value.trim(), password: $('bPass').value }).then(function (res) {
      btn.disabled = false;
      if (!res.ok) return lmsg('err', esc(res.error));
      setS(res.session, $('bRemember').checked); $('bPass').value = ''; load(res.session);
    }).catch(function () { btn.disabled = false; lmsg('err', 'Could not connect. Please try again.'); });
  });
  $('toForgot').addEventListener('click', function (e) { e.preventDefault(); $('fEmail').value = $('bEmail').value; showForm('forgot'); lmsg(''); });
  document.querySelectorAll('.toLogin').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); showForm('login'); lmsg(''); }); });
  $('bForgot').addEventListener('submit', function (e) {
    e.preventDefault(); lmsg('info', 'Sending…');
    api({ kind: 'bforgot', email: $('fEmail').value.trim() }).then(function (res) { lmsg('ok', esc(res.message || 'Done.')); }).catch(function () { lmsg('err', 'Could not connect. Please try again.'); });
  });
  var token = new URLSearchParams(location.search).get('reset');
  $('bReset').addEventListener('submit', function (e) {
    e.preventDefault();
    if ($('rPass').value.length < 8) return lmsg('err', 'Password must be at least 8 characters.');
    if ($('rPass').value !== $('rPass2').value) return lmsg('err', 'The two passwords do not match.');
    lmsg('info', 'Saving…');
    api({ kind: 'reset', token: token, password: $('rPass').value }).then(function (res) {
      if (!res.ok) return lmsg('err', esc(res.error));
      history.replaceState(null, '', location.pathname); token = null; showForm('login'); lmsg('ok', esc(res.message));
    }).catch(function () { lmsg('err', 'Could not connect. Please try again.'); });
  });
  $('refresh').addEventListener('click', function () { if (data) load(data._s); });
  $('logout').addEventListener('click', function () { if (data) api({ kind: 'blogout', session: data._s }).catch(function () {}); setS(null); data = null; showForm('login'); lmsg(''); });
  if (token) showForm('reset'); else { var s = getS(); if (s) load(s); else showForm('login'); }

  // ---------- New-project alert setting (on / off) ----------
  var aon = $('alertOn');
  if (aon) aon.addEventListener('change', function () {
    var m = $('alertMsg');
    function say(t, h) { m.className = 'msg ' + t; m.innerHTML = h; m.style.display = 'block'; }
    aon.disabled = true; say('info', 'Saving…');
    api({ kind: 'balerts', session: data._s, on: aon.checked ? 'yes' : 'no' }).then(function (r) {
      aon.disabled = false; if (!r.ok) { aon.checked = !aon.checked; return say('err', esc(r.error)); }
      data.alerts = r.alerts; say('ok', r.alerts.on ? '✔ Alerts are on.' : '✔ Alerts are off. You can still see projects on your dashboard and the Projects board.');
    }).catch(function () { aon.disabled = false; aon.checked = !aon.checked; say('err', 'Could not connect. Please try again.'); });
  });

  // ---------- Reply once to a review ----------
  var rvb = $('bReviews');
  if (rvb) rvb.addEventListener('click', function (e) {
    var box = e.target.closest('.reply-box'); if (!box) return;
    if (e.target.classList.contains('rp-open')) { box.querySelector('div').hidden = false; e.target.hidden = true; return; }
    if (!e.target.classList.contains('rp-send')) return;
    var m = box.querySelector('.msg'), btn = e.target;
    function say(c, h) { m.className = 'msg ' + c; m.innerHTML = h; m.style.display = 'block'; }
    btn.disabled = true; say('info', 'Sending…');
    api({ kind: 'breply', session: data._s, ref: box.getAttribute('data-ref'), reply: box.querySelector('textarea').value }).then(function (r) {
      btn.disabled = false; if (!r.ok) return say('err', esc(r.error));
      data.rating = r.rating; render();
    }).catch(function () { btn.disabled = false; say('err', 'Could not connect. Please try again.'); });
  });

  // ---------- Get verified / complete profile ----------
  var vf = $('vForm');
  if (vf) {
    $('vOpen').addEventListener('click', function () { vf.hidden = !vf.hidden; });
    vf.addEventListener('submit', function (e) {
      e.preventDefault();
      var m = $('vMsg'), btn = vf.querySelector('button[type=submit]');
      function say(t, h) { m.className = 'msg ' + t; m.innerHTML = h; m.style.display = 'block'; }
      var d = { kind: 'bverify', session: data._s, services: vf.services.value, about: vf.about.value, web: vf.web.value, years: vf.years.value };
      if (!vf.regno.disabled) d.regno = vf.regno.value; if (!vf.licbody.disabled) { d.licbody = vf.licbody.value; d.licno = vf.licno.value; }
      btn.disabled = true; say('info', 'Sending…');
      d.certname = vf.certname ? vf.certname.value : '';
      Promise.all([readDoc($('vRegdoc')), readDoc($('vLicdoc')), readDoc($('vCertdoc'))]).then(function (docs) { d.regdoc = docs[0]; d.licdoc = docs[1]; d.certdoc = docs[2]; return api(d); }).then(function (r) {
        btn.disabled = false; if (!r.ok) return say('err', esc(r.error));
        data = Object.assign(r, { _s: data._s }); render(); vf.hidden = true; $('vRegdoc').value = ''; $('vLicdoc').value = ''; $('vCertdoc').value = ''; if (vf.certname) vf.certname.value = '';
        say('ok', '✔ Saved.' + (r.business.verifyPending ? ' We will check your documents and give you the badges.' : ''));
      }).catch(function (err) { btn.disabled = false; say('err', typeof err === 'string' ? esc(err) : 'Could not connect. Please try again.'); });
    });
  }

  // ---------- Delete my account ----------
  var del = $('deleteAcct');
  if (del) del.addEventListener('click', function () {
    cfDeleteDialog('<p>Your business will no longer be shown to clients, offers on projects that are still open will be withdrawn, and your documents, credits, reviews and contact details will be removed. Unused credits are not refunded.</p>').then(function (yes) {
      if (!yes) return;
      del.disabled = true; del.textContent = 'Deleting…';
      api({ kind: 'bdelete', session: data._s, confirm: 'DELETE' }).then(function (r) {
        if (!r.ok) { del.disabled = false; del.textContent = '🗑 Delete my account'; alert(r.error); return; }
        setS(null); cfDeletedPage('business');
      }).catch(function () { del.disabled = false; del.textContent = '🗑 Delete my account'; alert('Could not connect. Please try again.'); });
    });
  });
})();
