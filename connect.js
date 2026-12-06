/* ItaFundi — clients see verified fundis in their area and pay a small M-Pesa fee to get one's phone number */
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
  var last = '', current = null, poll = null;

  // ---- 1. Look up fundis when trade + location change ----
  function lookup() {
    var trade = q('trade').value, county = q('county').value, sub = q('subcounty').value, ward = q('ward').value;
    if (!trade || !county || !sub) { box.hidden = true; return; }
    var key = [trade, county, sub, ward].join('|');
    if (key === last) return; last = key;
    box.hidden = false; list.innerHTML = '<p class="match-note">Looking for fundis near you…</p>';
    fetch(ITAFUNDI.ENDPOINT + '?action=fundis&trade=' + encodeURIComponent(trade) + '&county=' + encodeURIComponent(county) +
      '&subcounty=' + encodeURIComponent(sub) + '&ward=' + encodeURIComponent(ward))
      .then(function (r) { return r.json(); })
      .then(function (res) { if (key === last) show(res, ward && ward !== 'Not sure' ? ward + ' ward' : sub); })
      .catch(function () { list.innerHTML = '<p class="match-note">We could not load fundis right now. You can still send your request below.</p>'; });
  }
  function show(res, place) {
    current = res;
    var f = res.fundis || [];
    if (!res.ok || !f.length) {
      list.innerHTML = '<p class="match-head">No verified fundi is listed for this yet</p><p class="match-note">Send your request below and we will find one for you.</p>';
      return;
    }
    var n = f.length, word = n === 1 ? 'fundi' : 'fundis';
    var where = res.level === 'ward' ? 'in ' + esc(place) : res.level === 'subcounty' ? 'nearby in ' + esc(q('subcounty').value) + ' sub-county' : 'in ' + esc(q('county').value) + ' county';
    list.innerHTML = '<p class="match-head">' + n + ' verified ' + word + ' ' + where + '</p>' +
      '<p class="match-note">Choose one and pay KES ' + res.fee + ' by M-Pesa to get their phone number straight away.' +
      (res.level !== 'ward' ? ' None is listed in your exact ward yet, so these are the closest.' : '') + '</p>' +
      f.map(function (x, i) {
        var stars = x.rating ? '<span class="stars">★ ' + x.rating + '</span> (' + x.reviews + ' review' + (x.reviews === 1 ? '' : 's') + ')' : 'New on ItaFundi';
        return '<div class="fcard"><div class="av">' + esc(x.name.charAt(0)) + '</div><div>' +
          '<b>' + esc(x.name) + '</b><div class="meta">' + stars + ' · ' + x.jobs + ' job' + (x.jobs === 1 ? '' : 's') + ' done' +
          (x.experience ? ' · ' + esc(x.experience) : '') + '<br>' + esc(x.trades) + '<br>Works in: ' + esc(x.wards.join(', ')) +
          (x.partner ? '<br>' + esc(x.partner) : '') + '</div>' +
          '<button type="button" class="btn" data-pick="' + i + '">Get contact · KES ' + res.fee + '</button></div></div>';
      }).join('');
    document.getElementById('freeBtn').textContent = 'Or send request and let us find a fundi (free)';
  }
  ['trade', 'county', 'subcounty', 'ward'].forEach(function (n) { q(n).addEventListener('change', function () { setTimeout(lookup, 0); }); });

  // ---- 2. Pick a fundi → check the form → M-Pesa ----
  list.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pick]'); if (!b) return;
    var f = current.fundis[Number(b.getAttribute('data-pick'))];
    var problem = '';
    if (!String(q('details').value).trim()) problem = 'Please describe the problem first.';
    else if (!String(q('name').value).trim()) problem = 'Please enter your name first.';
    else if (!normPhone(q('phone').value)) problem = 'Please enter a valid phone number first (10 digits starting with 07 or 01).';
    else if (!String(q('town').value).trim()) problem = 'Please enter your village, estate or a landmark first.';
    else if (!q('consent').checked) problem = 'Please tick the box agreeing to share your details with the fundi.';
    if (problem) { alertMsg(problem); return; }
    openPay(f);
  });
  function alertMsg(t) { var m = document.querySelector('.msg'); m.className = 'msg err'; m.textContent = t; m.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  function openModal(html) { body.innerHTML = html; modal.hidden = false; }
  function closeModal() { modal.hidden = true; if (poll) { clearInterval(poll); poll = null; } }
  document.getElementById('payClose').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

  function openPay(f) {
    openModal((current.mode !== 'live' ? '<span class="test-tag">Test mode · no real money</span>' : '') +
      '<h2 id="payTitle">Connect with ' + esc(f.name) + '</h2>' +
      '<p style="margin:0 0 10px">Pay <b>KES ' + current.fee + '</b> by M-Pesa to get ' + esc(f.name) + '’s phone number. We also send them your request.</p>' +
      '<label for="payPhone"><b>M-Pesa number</b></label><input id="payPhone" type="tel" value="' + esc(q('phone').value) + '" placeholder="07........">' +
      '<button type="button" class="btn" id="payGo">Pay KES ' + current.fee + ' with M-Pesa</button>' +
      '<p class="hint" style="margin:10px 0 0">You will get an M-Pesa prompt on this phone. Enter your PIN to pay.</p><div class="msg" id="payMsg"></div>');
    document.getElementById('payGo').addEventListener('click', function () { pay(f, this); });
  }
  function payMsg(t) { var m = document.getElementById('payMsg'); if (m) { m.className = 'msg err'; m.textContent = t; } }

  function pay(f, btn) {
    var payphone = normPhone(document.getElementById('payPhone').value);
    if (!payphone) { payMsg('Please enter a valid M-Pesa number.'); return; }
    btn.disabled = true; btn.textContent = 'Sending prompt…';
    var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
    data.kind = 'connect'; data.fundi = f.id; data.payphone = payphone; data.phone = normPhone(data.phone);
    fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res.ok) { btn.disabled = false; btn.textContent = 'Pay KES ' + current.fee + ' with M-Pesa'; payMsg(res.error || 'Something went wrong. Please try again.'); return; }
        waitFor(res.id, data.phone, f);
      })
      .catch(function () { btn.disabled = false; btn.textContent = 'Pay KES ' + current.fee + ' with M-Pesa'; payMsg('Could not connect. Please check your internet and try again.'); });
  }

  // ---- 3. Wait for payment, then show the contact ----
  function waitFor(id, phone, f) {
    openModal('<h2>Check your phone</h2><p>Enter your M-Pesa PIN to pay KES ' + current.fee + '.</p><div class="spinner"></div><p class="hint" style="text-align:center">Waiting for payment…</p>');
    var tries = 0;
    poll = setInterval(function () {
      if (++tries > 40) { clearInterval(poll); poll = null; openModal('<h2>Still waiting</h2><p>We have not received the payment yet. If you paid, keep your reference <b>' + esc(id) + '</b> and WhatsApp us on 0702 468 500.</p>'); return; }
      fetch(ITAFUNDI.ENDPOINT + '?action=connectstatus&id=' + encodeURIComponent(id) + '&phone=' + encodeURIComponent(phone))
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res.ok || res.status === 'PENDING') return;
          clearInterval(poll); poll = null;
          if (res.status === 'FAILED') { openModal('<h2>Payment not completed</h2><p>' + esc(res.message || 'The payment did not go through.') + '</p><button type="button" class="btn" id="again">Try again</button>'); document.getElementById('again').addEventListener('click', function () { openPay(f); }); return; }
          var p = res.fundi || {}, intl = String(p.phone || '');
          var local = intl.replace(/^254/, '0');
          var wa = 'https://wa.me/' + intl + '?text=' + encodeURIComponent('Hi ' + String(p.name || '').split(' ')[0] + ', I found you on ItaFundi (ref ' + id + '). I need help with: ' + q('details').value);
          openModal('<h2>You are connected!</h2><p>Here are your fundi’s details. We have also sent them your request.</p>' +
            '<div class="contact-box"><b>' + esc(p.name) + '</b><div class="ph">' + esc(local) + '</div>' +
            '<div class="row"><a class="btn" href="tel:+' + esc(intl) + '">Call</a><a class="btn dark" href="' + wa + '" target="_blank" rel="noopener">WhatsApp</a></div></div>' +
            '<p class="hint" style="margin:0">Your reference: <b>' + esc(id) + '</b>' + (res.receipt ? ' · M-Pesa ' + esc(res.receipt) : '') + '. Please agree the price with the fundi before work starts.</p>');
          form.reset(); box.hidden = true; last = '';
        }).catch(function () {});
    }, 3000);
  }
})();
