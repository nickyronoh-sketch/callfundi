/* CallFundi — clients see verified fundis in their area and pick ONE for free.
 * The fundi is sent the job and pays a small fee to accept it; the client then gets a call.
 * The client follows progress on track.html. */
(function () {
  var form = document.querySelector('form[data-kind="request"]');
  if (!form || !window.ITAFUNDI || !ITAFUNDI.ENDPOINT) return;
  var box = document.getElementById('matchBox'), list = document.getElementById('matches');
  var modal = document.getElementById('payModal'), body = document.getElementById('payBody');
  var q = function (n) { return form.querySelector('[name="' + n + '"]'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var normPhone = function (raw) {
    var d = String(raw || '').replace(/\D/g, '');
    if (/^0[17]\d{8}$/.test(d)) d = '254' + d.slice(1); else if (/^[17]\d{8}$/.test(d)) d = '254' + d;
    return /^254[17]\d{8}$/.test(d) ? d : '';
  };
  var PAGE = 5, last = '', current = null, page = 0, picked = '';
  var freeBtn = document.getElementById('freeBtn'), freeHint = document.getElementById('freeHint');
  function freeMode(on) { freeBtn.hidden = !on; if (freeHint) freeHint.hidden = !on; }

  // ---- 1. Look up fundis when trade + location change ----
  function lookup() {
    var trade = q('trade').value, county = q('county').value, sub = q('subcounty').value, ward = q('ward').value;
    if (!trade || !county || !sub || trade === window.PLAN_TRADE) { box.hidden = true; last = ''; freeMode(true); return; }
    var key = [trade, county, sub, ward].join('|');
    if (key === last) return; last = key;
    box.hidden = false; list.innerHTML = '<p class="match-note">Looking for fundis near you…</p>';
    fetch(ITAFUNDI.ENDPOINT + '?action=fundis&trade=' + encodeURIComponent(trade) + '&county=' + encodeURIComponent(county) +
      '&subcounty=' + encodeURIComponent(sub) + '&ward=' + encodeURIComponent(ward))
      .then(function (r) { return r.json(); })
      .then(function (res) { if (key === last) { current = res; page = 0; picked = ''; showFar = false; render(); } })
      .catch(function () { freeMode(true); list.innerHTML = '<p class="match-note">We could not load fundis right now. You can still send your request below.</p>'; });
  }
  ['trade', 'county', 'subcounty', 'ward'].forEach(function (n) { q(n).addEventListener('change', function () { setTimeout(lookup, 0); }); });

  function badgeHtml(x) {
    var tv = (x.tradeVerified ? '<span class="badge sk">✔ ' + esc(q('trade').value) + ' verified</span>' : '') + (x.tradeCertified ? '<span class="badge cert">🎓 Certified</span>' : '');
    var b = (x.verifiedBiz ? '<span class="badge id">🏢 Verified business</span>' : '') + (x.idVerified ? '<span class="badge id">✔ ID verified</span>' : '') + (tv || (x.skillsVerified && !(x.verifiedTrades || []).length ? '<span class="badge sk">★ Skills verified</span>' : ''));
    return '<div class="badges">' + (b || '<span class="badge reg">Registered</span>') + '</div>';
  }
  function card(x) {
    var on = picked === x.id;
    var stars = x.rating ? '<span class="stars">★ ' + x.rating + '</span> (' + x.reviews + ' review' + (x.reviews === 1 ? '' : 's') + ')' : 'New on CallFundi';
    return '<label class="fcard pick' + (on ? ' on' : '') + '"><input type="radio" name="pickfundi" value="' + esc(x.id) + '"' + (on ? ' checked' : '') + '>' +
      '<div class="av">' + (x.photo ? '<img src="' + x.photo + '" alt="">' : esc(x.name.charAt(0))) + '</div><div>' +
      '<b>' + esc(x.name) + '</b>' + (x.business ? '<div class="biz">' + esc(x.business) + '</div>' : '') + badgeHtml(x) + '<div class="meta">' + stars + ' · ' + x.jobs + ' job' + (x.jobs === 1 ? '' : 's') + ' done' +
      (x.experience ? ' · ' + esc(x.experience) : '') + '<br>' + esc(x.trades) + '<br>' + (x.reach === 'ward' ? '<b class="reach">📍 Works in your ward</b>' : x.reach === 'subcounty' ? '<b class="reach">🗺️ Covers your sub-county</b>' : '<b class="reach far">🚌 Covers all of ' + esc(q('county').value) + ' · may charge transport</b>') + (x.base ? '<br>Based in ' + esc(x.base) : '') + (x.wards.length > 1 ? '<br>Also works in: ' + esc(x.wards.slice(1).join(', ')) : '') +
      (x.partner ? '<br>' + esc(x.partner) : '') + '</div></div></label>';
  }
  var showFar = false;
  function render() {
    var res = current, all = res.fundis || [];
    var local = all.filter(function (x) { return x.reach !== 'county'; }), far = all.filter(function (x) { return x.reach === 'county'; });
    if (!local.length) showFar = true;                            // no fundi nearby: show those who cover the whole county
    var f = showFar ? local.concat(far) : local;
    if (!res.ok || !f.length) {
      freeMode(true);
      list.innerHTML = '<p class="match-head">No verified fundi is listed for this yet</p><p class="match-note">Send your request below and we will find one for you.</p>';
      return;
    }
    var n = f.length, ward = q('ward').value, pages = Math.ceil(n / PAGE);
    var nw = f.filter(function (x) { return x.reach === 'ward'; }).length;
    var where = nw && ward && ward !== 'Not sure' ? 'for ' + esc(ward) + ' ward and nearby' : 'nearby in ' + esc(q('subcounty').value) + ' and ' + esc(q('county').value);
    var html = '<p class="match-head">' + n + ' approved fundi' + (n > 1 ? 's' : '') + ' ' + where + '</p>' +
      '<p class="match-note">Choose <b>one</b> fundi. It is <b>free</b>: we send them your job and they call you. Fundis in your own ward are listed first, then those who cover your sub-county and county.' +
      (!nw ? ' None is listed in your exact ward yet, so these are the closest.' : '') + '</p>';
    if (pages > 1) {
      html += '<div class="batches">' + Array.apply(null, Array(pages)).map(function (_, b) {
        var from = b * PAGE + 1, to = Math.min(n, from + PAGE - 1);
        return '<button type="button" class="batch' + (b === page ? ' on' : '') + '" data-page="' + b + '">' + from + '–' + to + '</button>';
      }).join('') + '</div>';
    }
    html += f.slice(page * PAGE, page * PAGE + PAGE).map(card).join('');
    if (far.length && !showFar) html += '<button type="button" class="btn ghost" id="showFar" style="width:100%;margin-top:8px">Show ' + far.length + ' more fundi' + (far.length > 1 ? 's' : '') + ' from further away (they may charge transport)</button>';
    else if (far.length && local.length) html += '<p class="hint" style="margin:8px 0 0">🚌 Fundis marked "may charge transport" are based further away. Agree the transport cost with them before they come.</p>';
    html += '<div class="paybar" id="paybar"' + (picked ? '' : ' hidden') + '><span id="paytxt"></span><button type="button" class="btn" id="sendPicked">Send my request</button></div>';
    list.innerHTML = html;
    updateBar();
    freeMode(false);
  }
  function chosen() { return (current.fundis || []).filter(function (x) { return x.id === picked; })[0]; }
  function updateBar() {
    var bar = document.getElementById('paybar'); if (!bar) return;
    bar.hidden = !picked;
    if (picked) document.getElementById('paytxt').innerHTML = '<b>' + esc(chosen().name) + '</b><br>Free for you' + (chosen().reach === 'county' ? '<br><small>🚌 Based further away: agree the transport cost before they come.</small>' : '');
  }

  // ---- 2. Pages, choosing, sending ----
  list.addEventListener('click', function (e) {
    var b = e.target.closest('[data-page]');
    if (b) { page = Number(b.getAttribute('data-page')); render(); return; }
    if (e.target.closest('#showFar')) { showFar = true; render(); return; }
    if (e.target.closest('#sendPicked')) send(e.target.closest('#sendPicked'));
  });
  list.addEventListener('change', function (e) {
    var r = e.target.closest('input[name="pickfundi"]'); if (!r) return;
    picked = r.value;
    list.querySelectorAll('.fcard.pick').forEach(function (c) { c.classList.toggle('on', c.querySelector('input').checked); });
    updateBar();
  });
  function problem() {
    if (!String(q('details').value).trim()) return 'Please describe the problem first.';
    if (!String(q('name').value).trim()) return 'Please enter your name first.';
    if (!normPhone(q('phone').value)) return 'Please enter a valid phone number first (10 digits starting with 07 or 01).';
    if (!String(q('town').value).trim()) return 'Please enter your village, estate or a landmark first.';
    if (!q('consent').checked) return 'Please tick the box agreeing to share your details with the fundi.';
    return '';
  }
  function openModal(html) { body.innerHTML = html; modal.hidden = false; }
  function closeModal() { modal.hidden = true; }
  document.getElementById('payClose').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

  function send(btn) {
    var p = problem();
    var m = document.querySelector('.msg');
    if (p) { m.className = 'msg err'; m.textContent = p; m.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    m.className = 'msg';
    var f = chosen();
    cfSafetyDialog().then(function (ok) { if (ok) go(btn, m, f); });
  }
  function go(btn, m, f) {
    btn.disabled = true; btn.textContent = 'Sending…';
    var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
    delete data.pickfundi;
    data.kind = 'pick'; data.fundis = [picked]; data.phone = normPhone(data.phone);
    var reset = function () { btn.disabled = false; btn.textContent = 'Send my request'; };
    fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        reset();
        if (!res.ok) { m.className = 'msg err'; m.textContent = res.error || 'Something went wrong. Please try again.'; return; }
        var link = 'track.html?c=' + encodeURIComponent(res.client);
        try {                                                     // remember it on this phone so the client can come back
          var saved = JSON.parse(localStorage.getItem('itafundi-requests') || '[]');
          saved.unshift({ c: res.client, ref: res.id, trade: data.trade, date: new Date().toISOString().slice(0, 10) });
          localStorage.setItem('itafundi-requests', JSON.stringify(saved.slice(0, 10)));
        } catch (e) {}
        var local = String(data.phone).replace(/^254/, '0');
        openModal('<h2>Request sent to ' + esc(res.fundi || f.name) + '</h2>' +
          '<p>We have sent ' + esc(res.fundi || f.name) + ' your job. When they accept it, <b>' + esc(res.fundi || f.name) + ' will call you on your number ' + esc(local) + '</b>.</p>' +
          '<p class="hint" style="margin:0 0 8px">For your safety, the fundi’s number is shared through their call, not on this page.</p>' +
          '<p class="hint" style="margin:0 0 12px">If they cannot take it, you can choose another fundi on your request page.</p>' +
          '<a class="btn" href="' + link + '">Follow my request</a>' +
          '<p class="hint" style="margin:10px 0 0">Your reference: <b>' + esc(res.id) + '</b>. Keep the request page link to check progress.</p>');
        form.reset(); box.hidden = true; last = ''; picked = ''; freeMode(true);
      })
      .catch(function () { reset(); m.className = 'msg err'; m.textContent = 'Could not connect. Please check your internet and try again.'; });
  }
})();
