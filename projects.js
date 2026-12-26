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
  function where(p) { return [p.town, p.subcounty, p.county].filter(Boolean).join(', '); }
  function meta(p) {
    return '<div class="pmeta"><span class="psize ' + esc(String(p.size).toLowerCase()) + '">' + esc(SIZE[p.size] || 'Project') + '</span>' +
      '<span>📍 ' + esc(where(p)) + '</span><span>👤 ' + esc(p.clientType) + '</span>' + (p.deadline ? '<span>⏳ Offers until ' + esc(p.deadline) + '</span>' : '') + '</div>';
  }

  // ================= Post a project =================
  var form = $('projForm');
  if (form) {
    catOptions($('pCat'), 'Choose…');
    var msg = $('projMsg');
    function show(type, html) { msg.className = 'msg ' + type; msg.innerHTML = html; msg.style.display = 'block'; msg.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    function readDoc(input) {
      var f = input.files && input.files[0];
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
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = {}; new FormData(form).forEach(function (v, k) { d[k] = v; });
      if (d.website) return;
      if (!String(d.title || '').trim()) return show('err', 'Please give your project a title.');
      if (!d.category) return show('err', 'Please choose the type of project.');
      if (String(d.scope || '').replace(/\s+/g, ' ').trim().length < 30) return show('err', 'Please describe the work in a little more detail (at least 30 letters).');
      if (!d.budget) return show('err', 'Please choose a budget range. "Not sure yet" is fine.');
      if (!d.county) return show('err', 'Please choose the county where the project is.');
      if (!String(d.name || '').trim() || !String(d.phone || '').trim()) return show('err', 'Please enter your name and phone number.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(d.email || '').trim())) return show('err', 'Please enter a valid email address. We send your project link there.');
      if (d.consent !== 'yes') return show('err', 'Please tick the box to accept the terms.');
      if (d.ward && d.ward !== 'Not sure') d.town = [d.town, d.ward + ' ward'].filter(Boolean).join(', ');
      delete d.ward; d.kind = 'project';
      var btn = form.querySelector('button[type=submit]'); btn.disabled = true; show('info', 'Sending… please wait.');
      Promise.all([readDoc($('file1')), readDoc($('file2'))]).then(function (f) { d.file1 = f[0]; d.file2 = f[1]; return api(d); }).then(function (res) {
        btn.disabled = false;
        if (!res.ok) return show('err', esc(res.error || 'Something went wrong. Please try again.'));
        form.hidden = true;
        show('ok', '<b>Thank you! Your project has been sent (ref ' + esc(res.id) + ').</b><br>We will check it and put it on the Projects board, usually within a day. ' +
          'We have emailed you, and will email you again when it is live. Companies and professionals will then send you offers.<br><br><b>Save your private link</b> to follow your project:<br><a href="' + esc(res.link) + '">' + esc(res.link) + '</a>' +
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
        }).join('') : '<div class="card"><p style="margin:0">No open projects match this search yet. <a href="post-project.html">Post a project</a>, or check again soon.</p></div>';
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
    else get('action=project&id=' + encodeURIComponent(id)).then(function (res) {
      if (!res.ok) { pview.innerHTML = '<p>' + esc(res.error) + ' <a href="projects.html">See all open projects</a>.</p>'; return; }
      var p = res.project; document.title = p.title + ' — CallFundi';
      pview.innerHTML = '<p class="hint" style="margin:0">' + (GROUP_ICON[p.group] || '🏗️') + ' ' + esc(p.group) + ' → ' + esc(p.category) + ' · Ref ' + esc(p.ref) + '</p>' +
        '<h2 style="margin:6px 0 10px">' + esc(p.title) + '</h2>' + meta(p) +
        '<h3 style="margin:18px 0 6px">What the client needs</h3><p style="white-space:pre-wrap">' + esc(p.scope) + '</p>' +
        '<dl class="jobdl"><dt>Budget</dt><dd>' + esc(p.budget) + '</dd><dt>Posted</dt><dd>' + esc(p.posted) + '</dd><dt>Offers until</dt><dd>' + esc(p.deadline) + '</dd>' +
        (p.hasFiles ? '<dt>Documents</dt><dd>The client attached drawings or photos. They will be shared with bidders.</dd>' : '') + '</dl>' +
        (p.status === 'OPEN'
          ? '<div class="accept-box"><p><b>Want this job?</b> Sending an offer uses <b>' + p.credits + ' credits</b> (' + esc(SIZE[p.size] || '') + ').</p>' +
            '<p class="hint" style="margin:0 0 10px">Online offers are opening soon. Approved businesses will send their offer right here.</p>' +
            '<a class="btn" href="business.html">Business login</a> <a class="btn ghost" href="business-join.html">Register your business</a></div>'
          : '<p class="msg info" style="display:block">This project is closed for offers.</p>') +
        '<p class="hint" style="margin-top:14px">The client\'s name and contacts are shared only with the bidder they choose. CallFundi does not manage or guarantee the work.</p>';
    }).catch(function () { pview.innerHTML = '<p>Could not load this project. Please check your internet.</p>'; });
  }

  // ================= Client's private page =================
  var my = $('myview');
  if (my) {
    var t = new URLSearchParams(location.search).get('t');
    var STATUS = { PENDING: ['⏳ Being checked', 'We are checking your project. It will appear on the Projects board soon, usually within a day.'],
      OPEN: ['✔ Live on the board', 'Companies and professionals can now see your project and send offers.'],
      CLOSED: ['Closed for offers', 'The offer period has ended.'], WITHDRAWN: ['Withdrawn', 'You withdrew this project.'],
      REJECTED: ['Not published', 'We could not publish this project. Please WhatsApp us on 0702 468 500.'], AWARDED: ['Awarded', 'You chose a bidder.'] };
    function renderMy(res) {
      if (!res.ok) { my.innerHTML = '<p>' + esc(res.error) + '</p>'; return; }
      var p = res.project, s = STATUS[p.status] || [p.status, ''];
      my.innerHTML = '<p class="hint" style="margin:0">Hello ' + esc(String(p.myName).split(' ')[0]) + ' · Ref ' + esc(p.ref) + '</p><h2 style="margin:6px 0 10px">' + esc(p.title) + '</h2>' +
        '<div class="msg ' + (p.status === 'OPEN' ? 'ok' : p.status === 'PENDING' ? 'info' : 'err') + '" style="display:block"><b>' + s[0] + '.</b> ' + s[1] + '</div>' + meta(p) +
        '<h3 style="margin:18px 0 6px">Offers</h3><div class="card" style="background:var(--soft)"><b>' + (p.bids || 0) + ' offer' + (p.bids === 1 ? '' : 's') + ' so far.</b> ' +
        'You will compare offers here, with each bidder\'s badges and profile, and choose the one you like. Online offers are opening soon.</div>' +
        '<details style="margin-top:14px"><summary>Your project details</summary><p style="white-space:pre-wrap">' + esc(p.scope) + '</p></details>' +
        (p.status === 'OPEN' ? '<p style="margin-top:14px"><a href="' + esc(p.public) + '">See how it looks on the public board</a></p>' : '') +
        (p.status === 'OPEN' || p.status === 'PENDING' ? '<button type="button" class="btn ghost" id="withdraw" style="margin-top:8px">Withdraw my project</button>' : '');
      var w = $('withdraw');
      if (w) w.addEventListener('click', function () {
        if (!confirm('Withdraw this project? It will be removed from the board.')) return;
        w.disabled = true; api({ kind: 'pwithdraw', t: t }).then(renderMy).catch(function () { w.disabled = false; alert('Could not connect. Please try again.'); });
      });
    }
    if (!t) my.innerHTML = '<p>This link is not complete. Please open the link we sent you.</p>';
    else get('action=myproject&t=' + encodeURIComponent(t)).then(renderMy).catch(function () { my.innerHTML = '<p>Could not connect. Please check your internet.</p>'; });
  }
})();
