/* CallFundi — the fundi's job page: see the job, pay the lead fee by M-Pesa, get the client's number. */
(function () {
  var view = document.getElementById('view'), msgEl = document.getElementById('msg');
  var t = new URLSearchParams(location.search).get('t'), data = null, poll = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); };
  function msg(type, txt) { msgEl.className = 'msg ' + type; msgEl.textContent = txt; }
  function api(body) {
    return fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
  if (!t) { view.innerHTML = '<p>This job link is not complete. Please open the link from your message again.</p>'; return; }

  function load() {
    return fetch(ITAFUNDI.ENDPOINT + '?action=job&t=' + encodeURIComponent(t))
      .then(function (r) { return r.json(); })
      .then(function (res) { data = res; render(); return res; })
      .catch(function () { msg('err', 'Could not connect. Please check your internet.'); });
  }
  function stopPoll() { if (poll) { clearInterval(poll); poll = null; } }
  function details(d) {
    return '<dl class="jobdl"><dt>Work needed</dt><dd>' + esc(d.problem) + '</dd><dt>Fundi needed</dt><dd>' + esc(d.trade) + '</dd>' + (d.work ? '<dt>Type of work</dt><dd>' + esc(d.work) + '</dd>' : '') +
      '<dt>Area</dt><dd>' + esc(d.area) + '</dd><dt>Place</dt><dd>' + esc(d.place || '-') + '</dd><dt>When</dt><dd>' + esc(d.when || '-') + '</dd>' +
      '<dt>Client</dt><dd>' + esc(d.clientName || d.client) + '</dd></dl>';
  }
  function render() {
    var d = data;
    if (!d || !d.ok) { view.innerHTML = '<p>' + esc((d && d.error) || 'This job link is not valid.') + '</p>'; stopPoll(); return; }
    var test = d.mode !== 'live' ? '<span class="test-tag">Test mode · no real money</span>' : '';
    if (d.paid && d.clientPhone) {                                  // accepted: show the client's contact
      stopPoll();
      var intl = String(d.clientPhone), local = intl.replace(/^254/, '0');
      var wa = 'https://wa.me/' + intl + '?text=' + encodeURIComponent('Hello ' + d.client + ', this is ' + d.fundi + ' from CallFundi. I have received your request for: ' + d.problem);
      view.innerHTML = '<h2>You accepted this job</h2><p><b>Please call ' + esc(d.client) + ' now</b> and agree the price before you start.</p>' +
        '<div class="contact-box"><b>' + esc(d.clientName) + '</b><div class="ph">' + esc(local) + '</div>' +
        (d.landmark ? '<p style="margin:-4px 0 10px">' + esc(d.landmark) + '</p>' : '') +
        '<div class="row"><a class="btn" href="tel:+' + esc(intl) + '">Call</a><a class="btn dark" href="' + wa + '" target="_blank" rel="noopener">WhatsApp</a></div></div>' +
        details(d) + '<p class="hint">This job is also saved in your <a href="fundi.html">fundi dashboard</a>.</p>' +
        '<p style="margin-top:14px"><a class="btn ghost" target="_blank" rel="noopener" href="send.html?to=' + encodeURIComponent(String(d.fundiPhone || '').replace(/^0/, '254')) + '&m=' +
          encodeURIComponent('CallFundi: job ' + d.ref + ' accepted. Call the client ' + (d.clientName || d.client) + ' on ' + local + (d.landmark ? ' (' + d.landmark + ', ' : ' (') + d.area + '). Work: ' + String(d.problem || '').slice(0, 80)) +
          '">Send these client details to the fundi by SMS</a></p>' + cfSafetyNote('pro') + reportBox(d);
      bindReport();
      return;
    }
    if (d.report) {                                                 // the fundi reported this client
      stopPoll();
      view.innerHTML = '<h2>Thank you for reporting</h2><p>You reported: <b>' + esc(d.report.split(' · ')[0]) + '</b>.</p>' +
        (/credit returned|credit already returned/.test(d.report) ? '<p class="msg ok" style="display:block">✔ Your lead credit was given back. You can use it on your next job.</p>'
          : '<p class="msg info" style="display:block">We will check this report and give your credit back if it is fair.</p>') +
        '<p class="hint">Clients who are reported by several fundis are blocked from CallFundi.</p>';
      return;
    }
    if (d.status === 'FUNDI PAYING' && d.payment === 'PENDING') {
      view.innerHTML = '<h2>Check your phone</h2><p>Enter your M-Pesa PIN to pay KES ' + d.fee + '.</p><div class="spinner"></div><p class="hint" style="text-align:center">Waiting for payment…</p>';
      if (!poll) { var n = 0; poll = setInterval(function () { if (++n > 40) { stopPoll(); msg('err', 'We have not received the payment yet. If you paid, WhatsApp us on 0702 468 500 with ref ' + d.ref + '.'); return; } load(); }, 3000); }
      return;
    }
    if (d.status !== 'WAITING FUNDI' && d.status !== 'FUNDI PAYING') {
      stopPoll();
      view.innerHTML = '<h2>This job is no longer available</h2><p>' + (d.status === 'DECLINED' ? 'You declined this job.' : 'The client has moved on or the job was closed.') + '</p>';
      return;
    }
    stopPoll();
    var credit = d.credits > 0;
    var sig = d.clientContacted == null ? '' : d.clientContacted > 0 ? '<span class="sig good">✔ Client has used CallFundi before (' + d.clientContacted + ' job' + (d.clientContacted > 1 ? 's' : '') + ' where the fundi called)</span>'
      : '<span class="sig new">New client: first request on CallFundi</span>';
    view.innerHTML = test + '<h2>Hello ' + esc(d.fundi) + ', a client needs you</h2>' + (sig ? '<div class="sigs">' + sig + '</div>' : '') + details(d) +
      (d.payment === 'FAILED' ? '<p class="msg err" style="display:block">The last payment did not go through. You can try again.</p>' : '') +
      (d.manual && window.cfManualPayHtml ? cfManualPayHtml(d.manual) + '<p class="hint">Already paid? We will unlock the client\'s number as soon as we confirm it. You can also try the M-Pesa prompt again below.</p>' : '') +
      '<div class="accept-box">' +
      (credit
        ? '<p>You have <b>' + d.credits + ' free lead credit' + (d.credits > 1 ? 's' : '') + '</b>. Accepting uses one credit, no payment needed.</p>'
        : '<p>To accept and get ' + esc(d.client) + '’s phone number, pay <b>KES ' + d.fee + '</b> by M-Pesa.</p>' +
          '<label for="payPhone"><b>M-Pesa number</b></label><input id="payPhone" type="tel" value="' + esc(d.fundiPhone) + '" placeholder="07........">') +
      '<button type="button" class="btn" id="accept">' + (credit ? 'Accept job (use 1 credit)' : 'Accept job · Pay KES ' + d.fee) + '</button>' +
      '<button type="button" class="btn ghost" id="decline">I can’t take this job</button>' +
      '<p class="hint" style="margin:8px 0 0">Please call the client soon after accepting. If the client is not reachable or not serious, report it on this page and your credit comes back.</p></div>';
    document.getElementById('accept').addEventListener('click', function () { cfSafetyDialog('', 'pro').then(function (ok) { if (ok) accept(); }); });
    document.getElementById('decline').addEventListener('click', decline);
  }
  function reportBox(d) {
    if (!d.canReport) return '';
    return '<details class="report-box"><summary>Client not serious or not reachable?</summary>' +
      '<p class="hint" style="margin:6px 0 10px">Tell us what happened. Your lead credit comes back, and clients reported by several fundis are blocked.</p>' +
      '<label for="rWhy"><b>What happened?</b></label><select id="rWhy"><option value="">Choose…</option>' +
      '<option value="unreachable">Number not reachable after several tries</option><option value="denied">Client says they did not request a fundi</option>' +
      '<option value="testing">Client was just testing / not serious</option><option value="wrong">Wrong number or wrong person</option><option value="other">Other</option></select>' +
      '<label for="rNote" style="margin-top:8px;display:block">More details (optional)</label><input id="rNote" maxlength="200" autocomplete="off">' +
      '<button type="button" class="btn dark" id="rSend" style="margin-top:10px">Report client</button></details>';
  }
  function bindReport() {
    var b = document.getElementById('rSend'); if (!b) return;
    b.addEventListener('click', function () {
      var why = document.getElementById('rWhy').value;
      if (!why) { msg('err', 'Please choose what happened.'); return; }
      if (!confirm('Report this client? Only do this if they were not reachable or not serious.')) return;
      b.disabled = true; b.textContent = 'Please wait…';
      api({ kind: 'report', t: t, reason: why, note: document.getElementById('rNote').value }).then(function (res) {
        if (!res.ok) { b.disabled = false; b.textContent = 'Report client'; msg('err', res.error || 'Something went wrong.'); return; }
        msgEl.className = 'msg'; data = res; render();
      }).catch(function () { b.disabled = false; b.textContent = 'Report client'; msg('err', 'Could not connect. Please try again.'); });
    });
  }
  function accept() {
    var b = document.getElementById('accept'), pp = document.getElementById('payPhone');
    b.disabled = true; b.textContent = 'Please wait…'; msgEl.className = 'msg';
    api({ kind: 'accept', t: t, payphone: pp ? pp.value : '' })
      .then(function (res) {
        if (!res.ok && res.manual) { data.manual = res.manual; render(); return; }
        if (!res.ok) { b.disabled = false; render(); msg('err', res.error || 'Something went wrong. Please try again.'); return; }
        data = res; render();
      })
      .catch(function () { b.disabled = false; b.textContent = 'Accept job'; msg('err', 'Could not connect. Please try again.'); });
  }
  function decline() {
    if (!confirm('Decline this job? The client will be able to choose another fundi.')) return;
    api({ kind: 'decline', t: t }).then(function (res) {
      if (!res.ok) { msg('err', res.error || 'Something went wrong.'); return; }
      view.innerHTML = '<h2>Job declined</h2><p>Thank you for letting us know. The client will choose another fundi.</p>';
    }).catch(function () { msg('err', 'Could not connect. Please try again.'); });
  }
  load();
})();
