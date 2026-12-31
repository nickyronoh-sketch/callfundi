/* CallFundi — the client's request page: waiting → fundi accepted → "did they call?" → choose another if needed. */
(function () {
  var view = document.getElementById('view'), msgEl = document.getElementById('msg');
  var c = new URLSearchParams(location.search).get('c'), timer = null, data = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); };
  function msg(type, t) { msgEl.className = 'msg ' + type; msgEl.textContent = t; }
  function api(body) {
    return fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }

  if (!c) {                                                       // no link: list requests saved on this phone
    var saved = [];
    try { saved = JSON.parse(localStorage.getItem('itafundi-requests') || '[]'); } catch (e) {}
    view.innerHTML = saved.length
      ? '<h2>Your requests on this phone</h2>' + saved.map(function (x) {
          return '<a class="lead-row" href="track.html?c=' + encodeURIComponent(x.c) + '"><b>' + esc(x.trade) + '</b><span>' + esc(x.ref) + ' · ' + esc(x.date) + '</span></a>';
        }).join('')
      : '<p>No requests found on this phone. <a href="request.html">Request a fundi / technician</a>.</p>';
    return;
  }

  function load() {
    fetch(ITAFUNDI.ENDPOINT + '?action=myrequest&cl=' + encodeURIComponent(c))
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res.ok) { view.innerHTML = '<p>' + esc(res.error || 'We could not find this request.') + '</p>'; stop(); return; }
        data = res; render();
      })
      .catch(function () { msg('err', 'Could not connect. Please check your internet.'); });
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function steps(n) {
    return '<ol class="steps">' + ['Request sent', 'Fundi accepted', 'Fundi called you'].map(function (t, i) {
      return '<li class="' + (i < n ? 'done' : i === n ? 'now' : '') + '">' + t + '</li>';
    }).join('') + '</ol>';
  }
  function others() {
    var o = data.others || [];
    if (!o.length) return '<p class="hint">No other verified fundi is listed for this area yet. WhatsApp us on <a href="https://wa.me/254702468500">0702 468 500</a> and we will find one for you.</p>';
    return '<p><b>Choose another fundi (free):</b></p>' + o.map(function (x) {
      var stars = x.rating ? '<span class="stars">★ ' + x.rating + '</span> · ' : '';
      var bd = (x.idVerified ? '<span class="badge id">✔ ID verified</span>' : '') + (x.skillsVerified ? '<span class="badge sk">★ Skills verified</span>' : '');
      return '<div class="fcard"><div class="av">' + (x.photo ? '<img src="' + x.photo + '" alt="">' : esc(x.name.charAt(0))) + '</div><div><b>' + esc(x.name) + '</b><div class="badges">' + (bd || '<span class="badge reg">Registered</span>') + '</div><div class="meta">' + stars +
        x.jobs + ' job' + (x.jobs === 1 ? '' : 's') + ' done' + (x.reach === 'county' ? '<br><b class="reach far">🚌 Based further away (' + esc(x.base || '') + ') · may charge transport</b>' : '') + '<br>Works in: ' + esc(x.wards.join(', ')) + '</div>' +
        '<button type="button" class="btn" data-pick="' + esc(x.id) + '">Send my request to ' + esc(x.name.split(' ')[0]) + '</button></div></div>';
    }).join('');
  }
  function render() {
    var d = data, st = d.status, html = '<p class="hint" style="margin:0 0 6px">' + esc(d.trade) + ' · ' + esc(d.area) + ' · Ref ' + esc(d.ref) + '</p>';
    if (st === 'WAITING FUNDI' || st === 'FUNDI PAYING') {
      html += steps(1) + '<h2>Waiting for ' + esc(d.fundi) + '</h2><p>We have sent ' + esc(d.fundi) + ' your job. <b>Please wait for a call.</b> This page updates by itself.</p>' +
        (d.canRepick ? '<p>No reply yet? You can choose another fundi.</p>' + others()
          : '<p class="hint">If ' + esc(d.fundi) + ' does not reply' + (d.repickMins ? ' within about ' + (d.repickMins < 60 ? d.repickMins + ' minute' + (d.repickMins > 1 ? 's' : '') : Math.round(d.repickMins / 60) + ' hour' + (d.repickMins >= 90 ? 's' : '')) : '') + ', you can choose another fundi here.</p>');
    } else if (st === 'FUNDI ASSIGNED' || st === 'CONTACTED' || st === 'DONE') {
      var first = esc(String(d.fundiName).split(' ')[0]);
      html += steps(st === 'FUNDI ASSIGNED' ? 2 : 3) +
        '<div class="acc-head">' + (d.fundiPhoto ? '<img class="acc-photo" src="' + d.fundiPhoto + '" alt="Photo of ' + esc(d.fundiName) + '">' : '') +
        '<div><h2 style="margin:0">' + esc(d.fundiName) + ' accepted your job</h2>' +
        '<div class="badges">' + (d.fundiId ? '<span class="badge id">✔ ID verified</span>' : '') + (d.fundiSkills ? '<span class="badge sk">★ Skills verified</span>' : '') + '</div></div></div>' +
        (st === 'FUNDI ASSIGNED'
          ? '<div class="contact-box"><b>' + first + ' will call you soon on your number</b><div class="ph">' + esc(d.myPhone) + '</div>' +
            '<p style="margin:0">Please keep your phone close and answer calls from new numbers.</p></div>'
          : '<p>Thank you. Agree the price with ' + first + ' before work starts.</p>') + cfSafetyNote();
      if (d.shop) html += '<div class="shop-card"><div class="shop-ico">🛒</div><div><small>Need materials for this job?</small>' +
        '<b>' + esc(d.shop.name) + '</b><span>' + esc(d.shop.location) + (d.shop.county ? ', ' + esc(d.shop.county) : '') + '</span>' +
        '<span class="hint">' + first + ' is registered through this shop.</span>' +
        (d.shop.phone ? '<div class="shop-btns"><a class="btn" href="tel:' + esc(d.shop.phone) + '">📞 Call ' + esc(d.shop.phone) + '</a>' +
          '<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/' + esc(d.shop.wa) + '?text=' + encodeURIComponent('Hello ' + d.shop.name + ', I found you on CallFundi. I need materials for a ' + d.trade + ' job.') + '">WhatsApp</a></div>' : '') +
        '</div></div>';
      if (d.askConfirm) html += '<div class="ask"><p><b>Has ' + esc(d.fundiName.split(' ')[0]) + ' contacted you?</b></p>' +
        '<div class="row2b"><button type="button" class="btn" data-confirm="yes">Yes</button><button type="button" class="btn dark" data-confirm="no">No</button></div></div>';
    } else if (st === 'DECLINED' || st === 'NO CONTACT') {
      html += steps(0) + '<h2>' + (st === 'DECLINED' ? esc(d.fundi) + ' could not take this job' : 'Sorry the fundi did not call') + '</h2>' + others();
    } else {
      html += '<h2>Status: ' + esc(st) + '</h2><p>We are handling your request. WhatsApp us on <a href="https://wa.me/254702468500">0702 468 500</a> if you need help.</p>';
    }
    view.innerHTML = html;
    stop();
    if (st === 'WAITING FUNDI' || st === 'FUNDI PAYING') timer = setInterval(load, 15000);   // keep checking while waiting
  }
  view.addEventListener('click', function (e) {
    var p = e.target.closest('[data-pick]'), cf = e.target.closest('[data-confirm]');
    if (!p && !cf) return;
    var b = p || cf;
    (p ? cfSafetyDialog() : Promise.resolve(true)).then(function (ok) { if (ok) run(p, cf, b); });
  });
  function run(p, cf, b) {
    b.disabled = true;
    api(p ? { kind: 'repick', c: c, fundi: p.getAttribute('data-pick') } : { kind: 'confirm', c: c, answer: cf.getAttribute('data-confirm') })
      .then(function (res) {
        b.disabled = false;
        if (!res.ok) { msg('err', res.error || 'Something went wrong.'); return; }
        msgEl.className = 'msg'; data = res; render();
        if (p) msg('ok', 'Request sent. Please wait for a call.');
      })
      .catch(function () { b.disabled = false; msg('err', 'Could not connect. Please try again.'); });
  }
  load();
})();
