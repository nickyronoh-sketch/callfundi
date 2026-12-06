/* ItaFundi — clients see verified fundis in their area (in batches of 5), tick 1–5 of them
 * and pay one small M-Pesa fee to get their phone numbers. */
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
  var BATCH = 5, last = '', current = null, batch = 0, picked = [], poll = null;
  var price = function (n) { return (current.prices || [20, 30, 40, 45, 50])[n - 1]; };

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
      .then(function (res) { if (key === last) { current = res; batch = 0; picked = []; render(); } })
      .catch(function () { list.innerHTML = '<p class="match-note">We could not load fundis right now. You can still send your request below.</p>'; });
  }
  ['trade', 'county', 'subcounty', 'ward'].forEach(function (n) { q(n).addEventListener('change', function () { setTimeout(lookup, 0); }); });

  function render() {
    var res = current, f = res.fundis || [];
    if (!res.ok || !f.length) {
      list.innerHTML = '<p class="match-head">No verified fundi is listed for this yet</p><p class="match-note">Send your request below and we will find one for you.</p>';
      return;
    }
    var n = f.length, ward = q('ward').value, batches = Math.ceil(n / BATCH);
    var where = res.level === 'ward' && ward && ward !== 'Not sure' ? 'in ' + esc(ward) + ' ward' : 'nearby in ' + esc(q('subcounty').value) + ' sub-county';
    var inBatch = f.slice(batch * BATCH, batch * BATCH + BATCH), maxPick = inBatch.length;
    var tiers = [1, 2, 3, 4, 5].filter(function (k) { return k <= maxPick; })
      .map(function (k) { return k + ' fundi' + (k > 1 ? 's' : '') + ' KES ' + price(k); }).join(' · ');
    var html = '<p class="match-head">' + n + ' verified fundi' + (n > 1 ? 's' : '') + ' ' + where + '</p>' +
      '<p class="match-note">Tick the fundis you want and pay once by M-Pesa to get their phone numbers: ' + tiers + '.' +
      (res.level !== 'ward' ? ' None is listed in your exact ward yet, so these are the closest.' : '') + '</p>';
    if (batches > 1) {
      html += '<div class="batches">' + Array.apply(null, Array(batches)).map(function (_, b) {
        var from = b * BATCH + 1, to = Math.min(n, from + BATCH - 1);
        return '<button type="button" class="batch' + (b === batch ? ' on' : '') + '" data-batch="' + b + '">Batch ' + (b + 1) + '<small>' + from + '–' + to + '</small></button>';
      }).join('') + '</div><p class="match-note" style="margin-top:-4px">You can pick up to 5 fundis from one batch at a time.</p>';
    }
    html += inBatch.map(function (x) {
      var on = picked.indexOf(x.id) >= 0;
      var stars = x.rating ? '<span class="stars">★ ' + x.rating + '</span> (' + x.reviews + ' review' + (x.reviews === 1 ? '' : 's') + ')' : 'New on ItaFundi';
      return '<label class="fcard pick' + (on ? ' on' : '') + '"><input type="checkbox" data-id="' + esc(x.id) + '"' + (on ? ' checked' : '') + '>' +
        '<div class="av">' + esc(x.name.charAt(0)) + '</div><div>' +
        '<b>' + esc(x.name) + '</b><div class="meta">' + stars + ' · ' + x.jobs + ' job' + (x.jobs === 1 ? '' : 's') + ' done' +
        (x.experience ? ' · ' + esc(x.experience) : '') + '<br>' + esc(x.trades) + '<br>Works in: ' + esc(x.wards.join(', ')) +
        (x.partner ? '<br>' + esc(x.partner) : '') + '</div></div></label>';
    }).join('');
    html += '<div class="paybar" id="paybar"' + (picked.length ? '' : ' hidden') + '><span id="paytxt"></span><button type="button" class="btn" id="payPicked">Get contacts</button></div>';
    list.innerHTML = html;
    updateBar();
    document.getElementById('freeBtn').textContent = 'Or send request and let us find a fundi (free)';
  }
  function updateBar() {
    var bar = document.getElementById('paybar'); if (!bar) return;
    bar.hidden = !picked.length;
    if (picked.length) document.getElementById('paytxt').innerHTML = '<b>' + picked.length + ' fundi' + (picked.length > 1 ? 's' : '') + ' selected</b><br>KES ' + price(picked.length);
  }

  // ---- 2. Batches, ticking, paying ----
  list.addEventListener('click', function (e) {
    var b = e.target.closest('[data-batch]');
    if (b) { var nb = Number(b.getAttribute('data-batch')); if (nb !== batch) { batch = nb; picked = []; render(); } return; }
    if (e.target.closest('#payPicked')) { startPay(); }
  });
  list.addEventListener('change', function (e) {
    var cb = e.target.closest('input[data-id]'); if (!cb) return;
    var id = cb.getAttribute('data-id');
    if (cb.checked) { if (picked.length >= 5) { cb.checked = false; return; } picked.push(id); }
    else picked = picked.filter(function (x) { return x !== id; });
    cb.closest('.fcard').classList.toggle('on', cb.checked);
    updateBar();
  });
  function chosen() { return (current.fundis || []).filter(function (x) { return picked.indexOf(x.id) >= 0; }); }
  function startPay() {
    var problem = '';
    if (!String(q('details').value).trim()) problem = 'Please describe the problem first.';
    else if (!String(q('name').value).trim()) problem = 'Please enter your name first.';
    else if (!normPhone(q('phone').value)) problem = 'Please enter a valid phone number first (10 digits starting with 07 or 01).';
    else if (!String(q('town').value).trim()) problem = 'Please enter your village, estate or a landmark first.';
    else if (!q('consent').checked) problem = 'Please tick the box agreeing to share your details with the fundi.';
    if (problem) { var m = document.querySelector('.msg'); m.className = 'msg err'; m.textContent = problem; m.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    openPay();
  }
  function openModal(html) { body.innerHTML = html; modal.hidden = false; }
  function closeModal() { modal.hidden = true; if (poll) { clearInterval(poll); poll = null; } }
  document.getElementById('payClose').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

  function openPay() {
    var c = chosen(), n = c.length, fee = price(n);
    openModal((current.mode !== 'live' ? '<span class="test-tag">Test mode · no real money</span>' : '') +
      '<h2 id="payTitle">Get ' + (n > 1 ? n + ' fundis’ contacts' : esc(c[0].name) + '’s contact') + '</h2>' +
      '<p style="margin:0 0 6px">' + c.map(function (x) { return esc(x.name); }).join(', ') + '</p>' +
      '<p style="margin:0 0 10px">Pay <b>KES ' + fee + '</b> by M-Pesa to get ' + (n > 1 ? 'their phone numbers' : 'their phone number') + '. We also send them your request.</p>' +
      '<label for="payPhone"><b>M-Pesa number</b></label><input id="payPhone" type="tel" value="' + esc(q('phone').value) + '" placeholder="07........">' +
      '<button type="button" class="btn" id="payGo">Pay KES ' + fee + ' with M-Pesa</button>' +
      '<p class="hint" style="margin:10px 0 0">You will get an M-Pesa prompt on this phone. Enter your PIN to pay.</p><div class="msg" id="payMsg"></div>');
    document.getElementById('payGo').addEventListener('click', function () { pay(this, fee); });
  }
  function payMsg(t) { var m = document.getElementById('payMsg'); if (m) { m.className = 'msg err'; m.textContent = t; } }

  function pay(btn, fee) {
    var payphone = normPhone(document.getElementById('payPhone').value);
    if (!payphone) { payMsg('Please enter a valid M-Pesa number.'); return; }
    btn.disabled = true; btn.textContent = 'Sending prompt…';
    var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
    data.kind = 'connect'; data.fundis = picked.slice(); data.payphone = payphone; data.phone = normPhone(data.phone);
    var reset = function () { btn.disabled = false; btn.textContent = 'Pay KES ' + fee + ' with M-Pesa'; };
    fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (res) { if (!res.ok) { reset(); payMsg(res.error || 'Something went wrong. Please try again.'); return; } waitFor(res.id, data.phone, res.fee); })
      .catch(function () { reset(); payMsg('Could not connect. Please check your internet and try again.'); });
  }

  // ---- 3. Wait for payment, then show the contacts ----
  function waitFor(id, phone, fee) {
    openModal('<h2>Check your phone</h2><p>Enter your M-Pesa PIN to pay KES ' + fee + '.</p><div class="spinner"></div><p class="hint" style="text-align:center">Waiting for payment…</p>');
    var tries = 0;
    poll = setInterval(function () {
      if (++tries > 40) { clearInterval(poll); poll = null; openModal('<h2>Still waiting</h2><p>We have not received the payment yet. If you paid, keep your reference <b>' + esc(id) + '</b> and WhatsApp us on 0702 468 500.</p>'); return; }
      fetch(ITAFUNDI.ENDPOINT + '?action=connectstatus&id=' + encodeURIComponent(id) + '&phone=' + encodeURIComponent(phone))
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res.ok || res.status === 'PENDING') return;
          clearInterval(poll); poll = null;
          if (res.status === 'FAILED') { openModal('<h2>Payment not completed</h2><p>' + esc(res.message || 'The payment did not go through.') + '</p><button type="button" class="btn" id="again">Try again</button>'); document.getElementById('again').addEventListener('click', openPay); return; }
          var problem = q('details').value, list2 = res.fundis || (res.fundi ? [res.fundi] : []);
          openModal('<h2>You are connected!</h2><p>Here ' + (list2.length > 1 ? 'are your fundis’' : 'are your fundi’s') + ' details. We have also sent them your request.</p>' +
            list2.map(function (p) {
              var intl = String(p.phone || ''), local = intl.replace(/^254/, '0');
              var wa = 'https://wa.me/' + intl + '?text=' + encodeURIComponent('Hi ' + String(p.name || '').split(' ')[0] + ', I found you on ItaFundi (ref ' + id + '). I need help with: ' + problem);
              return '<div class="contact-box"><b>' + esc(p.name) + '</b><div class="ph">' + esc(local) + '</div>' +
                '<div class="row"><a class="btn" href="tel:+' + esc(intl) + '">Call</a><a class="btn dark" href="' + wa + '" target="_blank" rel="noopener">WhatsApp</a></div></div>';
            }).join('') +
            '<p class="hint" style="margin:0">Your reference: <b>' + esc(id) + '</b>' + (res.receipt ? ' · M-Pesa ' + esc(res.receipt) : '') + '. Please agree the price with the fundi before work starts.</p>');
          form.reset(); box.hidden = true; last = ''; picked = [];
        }).catch(function () {});
    }, 3000);
  }
})();
