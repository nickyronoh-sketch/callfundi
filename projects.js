/* CallFundi Projects — post a project, the public board, one project, and the client's private page */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var SIZE = { SMALL: 'Small project', MEDIUM: 'Medium project', LARGE: 'Large project' };
  var GROUP_ICON = {}; (window.PROJECT_CATS || []).forEach(function (g) { GROUP_ICON[g[0]] = g[1]; });
  function api(body) {
    return fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); });
  }
  function get(q) { return fetch(ITAFUNDI.ENDPOINT + '?' + q).then(function (r) { return r.json(); }); }
  function catOptions(sel, first) {
    sel.innerHTML = '<option value="">' + first + '</option>';
    (window.PROJECT_CATS || []).forEach(function (g) {
      var og = document.createElement('optgroup'); og.label = g[1] + ' ' + g[0];
      g[2].forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = c; og.appendChild(o); });
      sel.appendChild(og);
    });
  }
  var BKEY = 'callfundi-business-session';
  function bizS() { try { return sessionStorage.getItem(BKEY) || localStorage.getItem(BKEY); } catch (e) { return null; } }
  function money(n) { return 'KES ' + Number(n || 0).toLocaleString('en-KE'); }
  function readFile(input) {
    var f = input && input.files && input.files[0];
    if (!f) return Promise.resolve('');
    if (f.type === 'application/pdf') {
      if (f.size > 3000000) return Promise.reject('"' + f.name + '" is larger than 3 MB. Please send a smaller file or a photo.');
      return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { no('Could not read ' + f.name); }; r.readAsDataURL(f); });
    }
    if (!/^image\//.test(f.type)) return Promise.reject('Please attach a photo or a PDF.');
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(f);
      img.onload = function () {
        var s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = function () { no('Could not read ' + f.name); }; img.src = url;
    });
  }
  /** Opens a private file (served by the backend) in a new tab. */
  function openFile(query, btn) {
    var w = window.open('', '_blank'); if (btn) btn.disabled = true;
    get('action=pfile&' + query).then(function (r) {
      if (btn) btn.disabled = false;
      if (!r.ok) { if (w) w.close(); alert(r.error || 'Could not open the file.'); return; }
      var bin = atob(r.data), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([u8], { type: r.mime }));
      if (w) w.location = url; else location.href = url;
    }).catch(function () { if (btn) btn.disabled = false; if (w) w.close(); alert('Could not connect. Please try again.'); });
  }
  /** Buy-credits box (used on project.html and business.html). onDone(newCredits) runs once credits arrive. */
  function revHtml(r) {
    return '<div class="rev"><span class="rev-stars">' + '★★★★★'.slice(0, r.stars) + '<i>' + '★★★★★'.slice(r.stars) + '</i></span> <small>' + esc(r.client) + ' · ' + esc(r.date) + '</small>' +
      (r.comment ? '<p>' + esc(r.comment) + '</p>' : '') + (r.reply ? '<p class="rev-reply"><b>Reply:</b> ' + esc(r.reply) + '</p>' : '') + '</div>';
  }
  window.cfRevHtml = revHtml;
  function where(p) { return [p.town, p.subcounty, p.county].filter(Boolean).join(', '); }
  function meta(p) {
    return '<div class="pmeta"><span class="psize ' + esc(String(p.size).toLowerCase()) + '">' + esc(p.level || SIZE[p.size] || 'Project') + (p.credits ? ' · ' + p.credits + ' credits' : '') + '</span>' +
      '<span>📍 ' + esc(where(p)) + '</span><span>👤 ' + esc(p.clientType) + '</span>' + (p.deadline ? '<span>⏳ Offers until ' + esc(p.deadline) + '</span>' : '') + '</div>';
  }

  // ================= Post a project =================
  var form = $('projForm');
  if (form) {
    catOptions($('pCat'), 'Choose…');
    var pq = new URLSearchParams(location.search);
    if (pq.get('cat')) $('pCat').value = pq.get('cat');
    if (pq.get('days') && form.days && form.days.querySelector('option[value="' + Number(pq.get('days')) + '"]')) form.days.value = String(Number(pq.get('days')));
    if (pq.get('cat') === 'Biomedical equipment') {
      if ($('smallJobNote')) $('smallJobNote').style.display = 'none';
      var pc = $('pCat'), pl = pc.closest('label');               // lock the type to Biomedical equipment
      pc.innerHTML = '<option value="Biomedical equipment" selected>Biomedical equipment</option>';
      pl.classList.add('bio-hide');
      var fixed = document.createElement('div'); fixed.innerHTML = '<b>Type of project</b><div class="scats" style="margin-top:8px"><span class="scat pick on" style="cursor:default"><span class="scat-ico">🩺</span><b>Biomedical equipment</b></span></div>';
      pl.parentNode.insertBefore(fixed, pl);
      form.title.placeholder = 'e.g. Autoclave not heating at Silibwet Health Centre';
      form.scope.placeholder = 'Equipment (e.g. autoclave, oxygen concentrator, BP machine, lab analyser), make / model if known, what is wrong, and when you need it fixed.';
      var ph = document.querySelector('.page-head h1'), pp = document.querySelector('.page-head p');
      if (ph) ph.textContent = 'Post a biomedical equipment job';
      if (pp) pp.textContent = 'For hospitals, clinics, labs and pharmacies: describe the equipment and the problem, and qualified biomedical technicians and companies send you quotations. Free for clients.';
      var bn = document.createElement('div'); bn.className = 'msg info'; bn.style.display = 'block';
      bn.innerHTML = '<b>🩺 Biomedical equipment job.</b> Tell us the equipment (e.g. autoclave, oxygen concentrator, BP machine), the make or model if you know it, and what is wrong. ' +
        'Qualified biomedical technicians and companies will send you quotations. For an urgent breakdown, keep offers open for 3 days.';
      form.insertBefore(bn, form.firstChild);
    }
    var msg = $('projMsg');
    function show(type, html) { msg.className = 'msg ' + type; msg.innerHTML = html; msg.style.display = 'block'; msg.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = {}; new FormData(form).forEach(function (v, k) { d[k] = v; });
      if (d.website) return;
      if (!String(d.title || '').trim()) return show('err', 'Please give your project a title.');
      if (!d.category) return show('err', 'Please choose the type of project.');
      if (String(d.scope || '').replace(/\s+/g, ' ').trim().length < 30) return show('err', 'Please describe the work in a little more detail (at least 30 letters).');
      if (!d.budget) return show('err', 'Please choose your estimated budget range.');
      if (!d.county) return show('err', 'Please choose the county where the project is.');
      if (!String(d.name || '').trim() || !String(d.phone || '').trim()) return show('err', 'Please enter your name and phone number.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(d.email || '').trim())) return show('err', 'Please enter a valid email address. We send your project link there.');
      if (d.consent !== 'yes') return show('err', 'Please tick the box to accept the terms.');
      if (d.ward && d.ward !== 'Not sure') d.town = [d.town, d.ward + ' ward'].filter(Boolean).join(', ');
      delete d.ward; d.kind = 'project';
      var btn = form.querySelector('button[type=submit]'); btn.disabled = true; show('info', 'Sending… please wait.');
      Promise.all([readFile($('file1')), readFile($('file2'))]).then(function (f) { d.file1 = f[0]; d.file2 = f[1]; return api(d); }).then(function (res) {
        btn.disabled = false;
        if (!res.ok) return show('err', esc(res.error || 'Something went wrong. Please try again.'));
        form.hidden = true;
        show('ok', '<b>Thank you! Your project has been sent (ref ' + esc(res.id) + ').</b><br>We will check it and put it on the Projects board, usually within a day. ' +
          'We have emailed you, and will email you again when it is live. Companies and consultants will then send you offers.<br><br><b>Save your private link</b> to follow your project:<br><a href="' + esc(res.link) + '">' + esc(res.link) + '</a>' +
          '<br><br><a class="btn" href="https://wa.me/?text=' + encodeURIComponent('My CallFundi project link: ' + res.link) + '" target="_blank" rel="noopener" style="background:#25D366;border-color:#25D366">Save the link on WhatsApp</a>');
      }).catch(function (err) { btn.disabled = false; show('err', typeof err === 'string' ? esc(err) : 'Could not connect. Please check your internet and try again.'); });
    });
  }

  // ================= Public board =================
  var board = $('board');
  if (board && $('fCat')) {
    var fc = $('fCat');
    fc.innerHTML = '<option value="">All categories</option>';
    (window.PROJECT_CATS || []).forEach(function (g) { var o = document.createElement('option'); o.value = g[0]; o.textContent = g[1] + ' ' + g[0]; fc.appendChild(o); });
    (window.COUNTIES || []).forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = c; $('fCounty').appendChild(o); });
    var q = new URLSearchParams(location.search);
    if (q.get('cat')) fc.value = q.get('cat'); if (q.get('county')) $('fCounty').value = q.get('county');
    function loadBoard() {
      board.innerHTML = '<p class="match-note">Loading projects…</p>';
      get('action=projects&cat=' + encodeURIComponent(fc.value) + '&county=' + encodeURIComponent($('fCounty').value) + '&size=' + encodeURIComponent($('fSize').value)).then(function (res) {
        var list = (res && res.projects) || [];
        board.innerHTML = list.length ? list.map(function (p) {
          return '<a class="pcard" href="project.html?id=' + encodeURIComponent(p.ref) + '"><div class="pcard-top"><span class="pcat-ico">' + (GROUP_ICON[p.group] || '🏗️') + '</span>' +
            '<div><b>' + esc(p.title) + '</b><small>' + esc(p.category) + '</small></div></div>' + meta(p) + '<p>' + esc(p.scope) + '</p>' +
            '<span class="pcard-foot">' + (p.bids ? p.bids + ' offer' + (p.bids > 1 ? 's' : '') + ' so far · ' : '') + 'View project →</span></a>';
        }).join('') : '<div class="card"><p style="margin:0">New projects are added often. Change the filters above to see more, <a href="post-project.html">post your own project</a>, or register your business to get an email when a project in your category and county goes live.</p></div>';
      }).catch(function () { board.innerHTML = '<p class="match-note">Could not load projects. Please check your internet.</p>'; });
    }
    [fc, $('fCounty'), $('fSize')].forEach(function (s) { s.addEventListener('change', loadBoard); });
    loadBoard();
  }

  // ================= One project (public) =================
  var pview = $('pview');
  if (pview) {
    var id = new URLSearchParams(location.search).get('id');
    if (!id) { pview.innerHTML = '<p>This link is not complete. <a href="projects.html">See all open projects</a>.</p>'; }
    else get('action=project&id=' + encodeURIComponent(id) + (bizS() ? '&session=' + encodeURIComponent(bizS()) : '')).then(function (res) {
      if (!res.ok) { pview.innerHTML = '<p>' + esc(res.error) + ' <a href="projects.html">See all open projects</a>.</p>'; return; }
      var p = res.project; document.title = p.title + ' — CallFundi';
      pview.innerHTML = '<p class="hint" style="margin:0">' + (GROUP_ICON[p.group] || '🏗️') + ' ' + esc(p.group) + ' → ' + esc(p.category) + ' · Ref ' + esc(p.ref) + '</p>' +
        '<h2 style="margin:6px 0 10px">' + esc(p.title) + '</h2>' + meta(p) +
        '<h3 style="margin:18px 0 6px">What the client needs</h3><p style="white-space:pre-wrap">' + esc(p.scope) + '</p>' +
        '<dl class="jobdl"><dt>Budget</dt><dd>' + esc(p.budget) + '</dd><dt>Posted</dt><dd>' + esc(p.posted) + '</dd><dt>Offers until</dt><dd>' + esc(p.deadline) + '</dd>' +
        (p.hasFiles ? '<dt>Documents</dt><dd>' + (res.me && res.me.approved ? Array.apply(null, Array(res.me.files || 1)).map(function (_, i) { return '<button type="button" class="btn ghost pfile" data-n="' + i + '" style="padding:6px 12px;margin:0 6px 6px 0">📎 Document ' + (i + 1) + '</button>'; }).join('') : 'The client attached drawings or photos. Approved businesses can open them after logging in.') + '</dd>' : '') + '</dl>' +
        '<div id="bidArea"></div>' +
        '<p class="hint" style="margin-top:14px">Offers are sealed: other bidders never see your price. The client\'s name and contacts are shared only with the bidder they choose. CallFundi does not manage or guarantee the work.</p>';
      pview.querySelectorAll('.pfile').forEach(function (b) { b.addEventListener('click', function () { openFile('session=' + encodeURIComponent(bizS()) + '&id=' + encodeURIComponent(p.ref) + '&n=' + b.dataset.n, b); }); });
      bidArea(p, res.me);
    }).catch(function () { pview.innerHTML = '<p>Could not load this project. Please check your internet.</p>'; });
  }

  function bidArea(p, me) {
    var box = $('bidArea');
    if (!me) {
      box.innerHTML = p.status === 'OPEN' ? '<div class="accept-box"><p><b>Want this job?</b> Sending an offer uses <b>' + p.credits + ' credits</b> (' + esc(p.level || SIZE[p.size] || '') + ').</p>' +
        '<p class="hint" style="margin:0 0 10px">Only approved companies and consultants can send offers.</p>' +
        '<a class="btn" href="business.html?next=' + encodeURIComponent('project.html?id=' + p.ref) + '">Business login</a> <a class="btn ghost" href="business-join.html">Register your business</a></div>'
        : '<p class="msg info" style="display:block">This project is closed for offers.</p>';
      return;
    }
    if (!me.approved) { box.innerHTML = '<div class="msg info" style="display:block">Your business is waiting for approval. Once approved, you can send offers.</div>'; return; }
    if (!me.verified && !me.bid) {
      box.innerHTML = '<div class="accept-box"><p><b>Get verified to send offers.</b> Only verified businesses can bid, so clients can trust every offer.</p>' +
        (me.verifyPending ? '<p class="hint" style="margin:0">⏳ We are checking your documents, usually within a day. You will then be able to send your offer here.</p>'
          : '<p class="hint" style="margin:0 0 10px">Send your registration certificate, a professional certificate, or your professional licence from your dashboard. We usually check them within a day.</p><a class="btn" href="business.html">Get verified</a>') + '</div>';
      return;
    }
    var b = me.bid, canEdit = me.open && !(b && b.status !== 'SENT');
    if (b && b.status === 'CHOSEN') { var c = me.client;
      box.innerHTML = '<div class="msg ok" style="display:block"><b>🎉 The client chose your offer</b> (' + money(b.price) + ', ' + esc(b.duration) + ').<br><br><b>' + esc(c.name) + '</b> · <a href="tel:' + esc(c.phone) + '"><b>' + esc(c.phone) + '</b></a>' + (c.email ? ' · ' + esc(c.email) : '') +
        '<br><a class="btn" href="tel:' + esc(c.phone) + '" style="margin:10px 8px 0 0;padding:8px 14px">📞 Call</a><a class="btn" href="' + esc(c.whatsapp) + '" target="_blank" rel="noopener" style="margin:10px 0 0;padding:8px 14px;background:#25D366;border-color:#25D366">WhatsApp</a>' +
        '<p style="margin:10px 0 0">Please call the client within 24 hours. Agree the contract and payment directly with them.</p></div>' + cfSafetyNote('biz'); return; }
    if (b && b.status === 'NOT CHOSEN') { box.innerHTML = '<div class="msg info" style="display:block">The client chose another offer. Thank you for bidding.' + (me.cost > me.keep ? ' We returned ' + (me.cost - me.keep) + ' of your credits: only ' + me.keep + ' used.' : '') + '</div>'; return; }
    if (b && b.status === 'WITHDRAWN') { box.innerHTML = '<div class="msg info" style="display:block">You withdrew your offer on this project.' + (me.cost > me.keep ? ' ' + (me.cost - me.keep) + ' credit' + (me.cost - me.keep === 1 ? '' : 's') + ' went back into your wallet (' + me.keep + ' kept).' : '') + '</div>'; return; }
    if (b && b.status === 'REFUNDED') { box.innerHTML = '<div class="msg info" style="display:block">This project closed without a choice. Your credits were refunded.</div>'; return; }
    if (!me.open && !b) { box.innerHTML = '<p class="msg info" style="display:block">This project is closed for offers.</p>'; return; }
    var head = b ? '<div class="msg ok" style="display:block"><b>✔ You sent an offer</b> on ' + esc(b.sent) + (b.updated !== b.sent ? ' (updated ' + esc(b.updated) + ')' : '') + ': <b>' + money(b.price) + '</b>, ' + esc(b.duration) + '.' +
      (canEdit ? ' You can change it until the deadline, at no extra cost.' : '') + '</div>'
      : '<div class="accept-box" style="margin-bottom:12px"><b>Send your offer</b> · costs <b>' + me.cost + ' credits</b> · your wallet has <b>' + me.credits + '</b>' +
        (me.cost > me.keep ? '<br><small>If the client chooses someone else, ' + (me.cost - me.keep) + ' credits go back into your wallet (only ' + me.keep + ' used). If the client never chooses or withdraws, all ' + me.cost + ' go back into your wallet.</small>' : '<br><small>If the client never chooses or withdraws, your credits go back into your wallet.</small>') + '</div>';
    var canWd = b && b.status === 'SENT' && p.status === 'OPEN';
    var wdHtml = canWd ? '<div class="wd-box"><button type="button" class="btn ghost sm" id="bidWd">Withdraw my offer</button><div class="msg" id="wdMsg"></div></div>' : '';
    var wdBind = function () {
      var w = $('bidWd'); if (!w) return;
      w.addEventListener('click', function () {
        var m = $('wdMsg'), back = Math.max(0, me.cost - me.keep);
        if (!w.dataset.sure) {
          w.dataset.sure = '1'; w.textContent = 'Yes, withdraw my offer';
          m.className = 'msg err'; m.style.display = 'block';
          m.innerHTML = 'Are you sure? The client will no longer see your offer and you cannot send a new one on this project. <b>' + back + ' credit' + (back === 1 ? '</b> goes' : 's</b> go') + ' back into your wallet (' + me.keep + ' kept). Credits cannot be cashed out.';
          return;
        }
        w.disabled = true; m.className = 'msg info'; m.textContent = 'Withdrawing…';
        api({ kind: 'bwithdraw', session: bizS(), pj: p.ref }).then(function (r) {
          if (!r.ok) { w.disabled = false; m.className = 'msg err'; m.textContent = r.error || 'Could not withdraw.'; return; }
          m.className = 'msg ok'; m.textContent = '✔ Offer withdrawn. ' + r.back + (r.back === 1 ? ' credit is' : ' credits are') + ' back in your wallet (' + r.kept + ' kept). Your wallet now has ' + r.credits + ' credits.';
          setTimeout(function () { location.reload(); }, 2200);
        }).catch(function () { w.disabled = false; m.className = 'msg err'; m.textContent = 'Could not connect. Please try again.'; });
      });
    };
    if (!canEdit) { box.innerHTML = head + wdHtml; wdBind(); return; }
    var need = !b && me.credits < me.cost;
    box.innerHTML = head + (need ? '<div class="msg err" style="display:block">You need ' + me.cost + ' credits for this offer. Your wallet has ' + me.credits + '. Add credits below.</div><div id="tuBox" class="card" style="background:var(--soft)"></div>' : '') +
      '<form class="form" id="bidForm"' + (need ? ' style="display:none"' : '') + '>' +
      '<label><b>Your total price (KES)</b><input name="price" inputmode="numeric" required value="' + (b ? b.price : '') + '" placeholder="e.g. 450000"></label>' +
      '<label><b>Time to finish</b><input name="duration" maxlength="60" required value="' + esc(b ? b.duration : '') + '" placeholder="e.g. 3 weeks"></label>' +
      '<label><b>Your proposal</b><span class="hint">How you will do the work, what is included, and similar jobs you have done.</span><textarea name="proposal" rows="6" maxlength="3000" required>' + esc(b ? b.proposal : '') + '</textarea></label>' +
      '<label><b>Attach a quotation or past-work photos</b> (optional, photo or PDF, max 3 MB)' + (b && b.hasFile ? '<span class="hint">You already attached a file. Choose a new one only to replace it.</span>' : '') + '<input type="file" name="file" accept="image/*,application/pdf"></label>' +
      '<button type="submit" class="btn" style="width:100%">' + (b ? 'Save changes' : 'Send offer (' + me.cost + ' credits)') + '</button><div class="msg" id="bidMsg"></div></form>' + wdHtml;
    wdBind();
    if (need) window.cfTopup($('tuBox'), bizS(), me.packs, me.phone, function () { location.reload(); });
    var f = $('bidForm');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var m = $('bidMsg'), d = { kind: 'bid', session: bizS(), pj: p.ref, price: f.price.value, duration: f.duration.value, proposal: f.proposal.value };
      function say(t, h) { m.className = 'msg ' + t; m.innerHTML = h; m.style.display = 'block'; }
      if (b) return go();
      cfSafetyDialog('<p><b>Send this offer?</b> ' + me.cost + ' credits will be used from your wallet' + (me.cost > me.keep ? ' (' + (me.cost - me.keep) + ' go back into your wallet if you are not chosen)' : '') + '. You can edit it until the deadline, or withdraw it until the deadline (' + me.keep + ' credit' + (me.keep === 1 ? '' : 's') + ' kept, the rest go back into your wallet).</p>', 'biz').then(function (ok) { if (ok) go(); });
      function go() {
      var btn = f.querySelector('button'); btn.disabled = true; say('info', 'Sending…');
      readFile(f.file).then(function (x) { d.file = x; return api(d); }).then(function (r) {
        btn.disabled = false;
        if (!r.ok) return say('err', esc(r.error));
        say('ok', r.edited ? '✔ Your offer is updated.' : '✔ Offer sent! ' + me.cost + ' credits used. Your wallet has ' + r.credits + ' credits left. The client has been told.');
        setTimeout(function () { location.reload(); }, 1800);
      }).catch(function (err) { btn.disabled = false; say('err', typeof err === 'string' ? esc(err) : 'Could not connect. Please try again.'); });
      }
    });
  }

  // ================= Client's private page =================
  var my = $('myview');
  if (my) {
    var t = new URLSearchParams(location.search).get('t');
    var STATUS = { PENDING: ['⏳ Being checked', 'We are checking your project. It will appear on the Projects board soon, usually within a day.'],
      OPEN: ['✔ Live on the board', 'Companies and consultants can now see your project and send offers.'],
      CLOSED: ['Closed for offers', 'The offer period has ended.'], WITHDRAWN: ['Withdrawn', 'You withdrew this project.'],
      REJECTED: ['Not published', 'We could not publish this project. Please WhatsApp us on 0702 468 500.'], AWARDED: ['Bidder chosen', 'You chose a bidder. Their contacts are below, and they have your contacts too.'],
      CLOSED: ['Closed for offers', 'The offer period has ended. You can still choose one of the offers below.'], EXPIRED: ['Expired', 'No bidder was chosen in time.'] };
    function renderMy(res) {
      if (!res.ok) { my.innerHTML = '<p>' + esc(res.error) + '</p>'; return; }
      var p = res.project, s = p.noOffers ? ['Closed for offers', 'The offer period ended with no offers. See what you can do below.'] : STATUS[p.status] || [p.status, ''], live = (p.offers || []).filter(function (o) { return o.status !== 'WITHDRAWN'; }), nWd = (p.offers || []).length - live.length, canChoose = (p.status === 'OPEN' || p.status === 'CLOSED') && live.length > 0;
      var noCard = !p.noOffers ? '' : '<div class="card no-offers"><b>No ' + (p.equip ? 'owners' : 'companies or consultants') + ' sent offers before the deadline.</b><p style="margin:6px 0 10px">Here is what you can do:</p>' +
              (p.canExtend ? '<button type="button" class="btn" id="pextend" style="width:100%">⏳ Give it ' + p.extendDays + ' more days</button><p class="hint" style="margin:6px 0 12px">We put it back on the board and alert ' + (p.equip ? 'equipment owners' : 'companies and consultants') + ' again.</p>' : '') +
              (p.browse ? '<a class="btn ghost" href="' + esc(p.browse) + '" style="width:100%;margin-bottom:10px;text-align:center;box-sizing:border-box">🔎 Pick an owner from the equipment listed</a>' : '') +
              '<p style="margin:0">Or call or WhatsApp us on <a href="https://wa.me/254702468500">0702 468 500</a> and we will help you find someone.</p><div class="msg" id="pxmsg"></div></div>';
      my.innerHTML = '<p class="hint" style="margin:0">Hello ' + esc(String(p.myName).split(' ')[0]) + ' · Ref ' + esc(p.ref) + '</p><h2 style="margin:6px 0 10px">' + esc(p.title) + '</h2>' +
        '<div class="msg ' + (p.status === 'OPEN' || p.status === 'AWARDED' ? 'ok' : p.status === 'PENDING' ? 'info' : 'err') + '" style="display:block"><b>' + s[0] + '.</b> ' + s[1] + '</div>' + meta(p) +
        '<h3 style="margin:18px 0 6px">Offers (' + live.length + ')' + (nWd ? ' <small style="font-weight:400;color:#6b6259">+ ' + nWd + ' withdrawn</small>' : '') + '</h3>' + ((p.offers || []).length ? '<p class="hint" style="margin:0 0 10px">Sorted from the lowest price. Compare the price, time, proposal and badges, not only the price.</p>' + p.offers.map(function (o) {
          var bz = o.business;
          var wd = o.status === 'WITHDRAWN';
          return '<div class="offer' + (wd ? ' offer-wd' : '') + '">' + (wd ? '<div class="wd-tag">Withdrawn by the bidder on ' + esc(o.updated) + '. You cannot choose this offer.</div>' : '') + '<div class="offer-top"><div><b>' + esc(bz.name) + '</b><small>' + esc([bz.type, [bz.town, bz.county].filter(Boolean).join(', '), bz.years ? bz.years + ' in operation' : ''].filter(Boolean).join(' · ')) + '</small>' +
            (bz.rating && bz.rating.count ? '<div class="stars-line">★ ' + bz.rating.avg + ' <small>(' + bz.rating.count + ' review' + (bz.rating.count > 1 ? 's' : '') + ')</small></div>' : '<div class="stars-line new">New on CallFundi</div>') +
            '<div class="biz-badges">' + (bz.registered ? '<span class="badge id">✔ Registered business</span>' : '') + (bz.certified ? '<span class="badge cert">🎓 Certified professional</span>' : '') + (bz.licensed ? '<span class="badge sk">★ ' + esc(bz.licbody.split(' (')[0]) + ' licence verified</span>' : '') + '</div></div>' +
            '<div class="offer-price">' + money(o.price) + '<small>' + esc(o.duration) + '</small></div></div>' +
            '<p style="white-space:pre-wrap;margin:10px 0">' + esc(o.proposal) + '</p>' +
            (o.status === 'CHOSEN' ? '<div class="msg ok" style="display:block;margin:0 0 10px"><b>✔ You chose this bidder.</b><br>' + esc(bz.contact || bz.name) + ' · <a href="tel:' + esc(bz.phone) + '"><b>' + esc(bz.phone) + '</b></a>' + (bz.email ? ' · ' + esc(bz.email) : '') +
              '<br><a class="btn" href="tel:' + esc(bz.phone) + '" style="margin:8px 8px 0 0;padding:8px 14px">📞 Call</a><a class="btn" href="' + esc(bz.whatsapp) + '" target="_blank" rel="noopener" style="margin:8px 0 0;padding:8px 14px;background:#25D366;border-color:#25D366">WhatsApp</a></div>' + cfSafetyNote() : '') +
            (o.hasFile ? '<button type="button" class="btn ghost ofile" data-bid="' + esc(o.ref) + '" style="padding:6px 12px">📎 Open their quotation</button> ' : '') +
            (bz.rating && bz.rating.count ? '<details style="margin-top:8px"><summary>What clients say</summary>' + bz.rating.recent.map(revHtml).join('') + '</details>' : '') +
            (bz.about ? '<details style="margin-top:8px"><summary>About ' + esc(bz.name) + '</summary><p>' + esc(bz.about) + '</p>' + (bz.services ? '<p><b>Services:</b> ' + esc(bz.services) + '</p>' : '') + (bz.web ? '<p><b>Website:</b> ' + esc(bz.web) + '</p>' : '') + '</details>' : '') +
            (canChoose && !wd ? '<button type="button" class="btn choose" data-bid="' + esc(o.ref) + '" data-name="' + esc(bz.name) + '" style="width:100%;margin-top:10px">Choose this bidder</button>' : '') +
            '<p class="hint" style="margin:8px 0 0">Sent ' + esc(o.sent) + '</p></div>';
        }).join('') + (canChoose ? '<div class="card" style="background:var(--soft);margin-top:10px"><b>How choosing works:</b> when you choose a bidder, you get their phone and email, and they get yours. The other bidders are told. ' +
            'Agree the contract and payment directly with them. CallFundi connects you but does not manage the work. You can choose until <b>' + esc(p.chooseUntil) + '</b>.</div>' : '')
          : p.noOffers ? noCard
          : '<div class="card" style="background:var(--soft)"><b>No offers yet.</b> We will email you each time a company or consultant sends an offer.</div>') +
        ((p.offers || []).length ? noCard : '') +
        (p.canReview ? '<div class="card review-box" id="review" style="margin-top:14px"><h3 style="margin:0 0 6px">⭐ Rate the business you chose</h3><p class="hint" style="margin:0 0 8px">Your review helps other clients choose well. Your first name and type of client are shown.</p>' +
          '<div class="star-pick">' + [5, 4, 3, 2, 1].map(function (n) { return '<label><input type="radio" name="rstars" value="' + n + '"><span>★</span></label>'; }).join('') + '</div>' +
          '<textarea id="rcomment" rows="3" maxlength="600" placeholder="How was the work, the timing and the communication?" style="width:100%;margin-top:8px;padding:10px;border:1.5px solid #d6d0c9;border-radius:10px;font:inherit"></textarea>' +
          '<button type="button" class="btn" id="rsend" style="margin-top:8px">Send review</button><div class="msg" id="rmsg"></div></div>'
          : p.review ? '<div class="card" style="margin-top:14px"><b>Your review:</b> ' + revHtml(p.review) + '</div>' : '') +
        '<details style="margin-top:14px"><summary>Your project details</summary><p style="white-space:pre-wrap">' + esc(p.scope) + '</p></details>' +
        (p.status === 'OPEN' ? '<p style="margin-top:14px"><a href="' + esc(p.public) + '">See how it looks on the public board</a></p>' : '') +
        (p.status === 'OPEN' || p.status === 'PENDING' || p.status === 'CLOSED' ? '<button type="button" class="btn ghost" id="withdraw" style="margin-top:8px">Withdraw my project</button>' : '');
      var px = $('pextend');
      if (px) px.addEventListener('click', function () {
        px.disabled = true; px.textContent = 'Please wait…';
        api({ kind: 'pextend', t: t }).then(function (r) {
          if (!r.ok) { px.disabled = false; px.textContent = '⏳ Try again'; var m = $('pxmsg'); m.className = 'msg err'; m.textContent = r.error || 'Could not extend.'; m.style.display = 'block'; return; }
          renderMy(r); window.scrollTo(0, 0);
          my.insertAdjacentHTML('afterbegin', '<div class="msg ok" style="display:block">✔ Done. It is back on the board until ' + esc(r.project.deadline) + ', and we have alerted them again.</div>');
        }).catch(function () { px.disabled = false; px.textContent = '⏳ Try again'; });
      });
      my.querySelectorAll('.ofile').forEach(function (b) { b.addEventListener('click', function () { openFile('t=' + encodeURIComponent(t) + '&bid=' + encodeURIComponent(b.dataset.bid), b); }); });
      my.querySelectorAll('.choose').forEach(function (b) { b.addEventListener('click', function () {
        cfSafetyDialog('<p><b>You are choosing ' + esc(b.dataset.name) + '.</b> You will get their phone and email, and they will get yours. This closes your project to other offers.</p>').then(function (ok) { if (ok) choose(b); });
      }); });
      function choose(b) {
        my.querySelectorAll('.choose').forEach(function (x) { x.disabled = true; }); b.textContent = 'Please wait…';
        api({ kind: 'choose', t: t, bid: b.dataset.bid }).then(function (r) { if (!r.ok) { alert(r.error); location.reload(); return; } renderMy(r); window.scrollTo(0, 0); })
          .catch(function () { alert('Could not connect. Please try again.'); location.reload(); });
      }
      var rs = $('rsend');
      if (rs) {
        if (location.hash === '#review') $('review').scrollIntoView({ behavior: 'smooth' });
        rs.addEventListener('click', function () {
          var st = my.querySelector('input[name=rstars]:checked'), m = $('rmsg');
          function say(c, h) { m.className = 'msg ' + c; m.innerHTML = h; m.style.display = 'block'; }
          if (!st) return say('err', 'Please choose 1 to 5 stars.');
          rs.disabled = true; say('info', 'Sending…');
          api({ kind: 'review', t: t, stars: st.value, comment: $('rcomment').value }).then(function (r) {
            if (!r.ok) { rs.disabled = false; return say('err', esc(r.error)); } renderMy(r);
          }).catch(function () { rs.disabled = false; say('err', 'Could not connect. Please try again.'); });
        });
      }
      var w = $('withdraw');
      if (w) w.addEventListener('click', function () {
        if (!confirm('Withdraw this project? It will be removed from the board' + (live.length ? ' and the bidders\' credits go back into their wallets' : '') + '.')) return;
        w.disabled = true; api({ kind: 'pwithdraw', t: t }).then(renderMy).catch(function () { w.disabled = false; alert('Could not connect. Please try again.'); });
      });
    }
    if (!t) my.innerHTML = '<p>This link is not complete. Please open the link we sent you.</p>';
    else get('action=myproject&t=' + encodeURIComponent(t)).then(renderMy).catch(function () { my.innerHTML = '<p>Could not connect. Please check your internet.</p>'; });
  }
})();
