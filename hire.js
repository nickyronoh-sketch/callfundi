/* CallFundi: hire equipment — browse owners' listings and pick one or more (free). Owners accept with credits. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  if (!$('tabBrowse')) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var money = function (n) { return 'KES ' + Number(n || 0).toLocaleString('en-KE'); };
  var EQ = window.CF_EQUIP || [], ICON = {}; EQ.forEach(function (g) { ICON[g[0]] = g[1]; });
  var picked = {}, order = [], cat = '', counts = {}, MAX = 5;
  var get = function (q) { return fetch(ITAFUNDI.ENDPOINT + '?' + q).then(function (r) { return r.json(); }); };
  var m = $('pickMsg');
  function show(t, h) { m.className = 'msg ' + t; m.innerHTML = h; m.style.display = h ? 'block' : 'none'; if (h && t !== 'info') m.scrollIntoView({ behavior: 'smooth', block: 'center' }); }

  // ----- tabs -----
  function tab(name) {
    [].forEach.call(document.querySelectorAll('.hire-tabs button'), function (b) { b.classList.toggle('on', b.dataset.tab === name); });
    $('tabBrowse').hidden = name !== 'browse'; $('tabPost').hidden = name !== 'post';
  }
  document.querySelector('.hire-tabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) tab(b.dataset.tab); });
  window.cfHireTab = tab;
  if (/[?&]tab=post/.test(location.search)) tab('post');
  var qcat = new URLSearchParams(location.search).get('cat');

  // ----- category tiles with how many are listed -----
  function tiles() {
    $('brCats').innerHTML = EQ.map(function (g) {
      var n = counts[g[0]] || 0;
      return '<label class="scat pick"><input type="radio" name="brcat" value="' + esc(g[0]) + '" /><span class="scat-ico">' + g[1] + '</span><b>' + esc(g[0]) + '</b><small>' +
        (n ? '<span class="eq-count">' + n + ' listed</span>' : esc(g[2].slice(0, 3).map(function (x) { return x[0]; }).join(', ')) + (g[2].length > 3 ? '…' : '')) + '</small></label>';
    }).join('');
  }
  tiles();
  get('action=listings').then(function (r) { if (r && r.ok) { counts = r.counts || {}; tiles(); } }).catch(function () {});
  $('brCats').addEventListener('change', function (e) { if (e.target.name === 'brcat') open(e.target.value); });
  if (qcat && ICON[qcat]) setTimeout(function () { var x = document.querySelector('input[name=brcat][value="' + qcat.replace(/"/g, '\\"') + '"]'); if (x) x.checked = true; open(qcat); }, 0);
  $('brBack').addEventListener('click', function () { $('brList').hidden = true; $('brCats').hidden = false; cat = ''; [].forEach.call(document.querySelectorAll('input[name=brcat]'), function (x) { x.checked = false; }); window.scrollTo(0, 0); });
  $('brCounty').addEventListener('change', function () { if (cat) load(); });

  function open(c) {
    cat = c; $('brCats').hidden = true; $('brList').hidden = false; $('pickForm').hidden = true;
    $('brTitle').innerHTML = '<span class="scat-ico">' + (ICON[c] || '🚜') + '</span> ' + esc(c);
    load(); $('brList').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  var cache = {};
  function card(l) {
    var on = !!picked[l.ref];
    return '<div class="eq-card' + (on ? ' on' : '') + '">' + (l.photo ? '<img src="' + esc(l.photo) + '" alt="' + esc(l.item) + '" loading="lazy">' : '<span class="eq-card-ico">' + (ICON[l.cat] || '🚜') + '</span>') +
      '<div class="eq-card-body"><b>' + esc(l.item) + '</b><div class="eq-price">' + money(l.price) + ' <small>per ' + esc(l.per) + '</small></div>' +
      '<div class="eq-meta">📍 ' + esc(l.area) + '</div><div class="eq-meta">👷 ' + esc(l.operator) + '</div>' +
      '<div class="eq-meta">' + esc(l.owner) + (l.verified ? ' <span class="badge id">✔ Verified</span>' : '') + '</div>' +
      (l.details ? '<p>' + esc(l.details) + '</p>' : '') +
      '<button type="button" class="btn sm ' + (on ? '' : 'ghost ') + 'eq-pick" data-ref="' + esc(l.ref) + '">' + (on ? '✔ Picked' : 'Pick') + '</button></div></div>';
  }
  function load() {
    var county = $('brCounty').value;
    $('brItems').innerHTML = '<p class="hint">Loading…</p>';
    get('action=listings&cat=' + encodeURIComponent(cat) + (county ? '&county=' + encodeURIComponent(county) : '')).then(function (r) {
      if (!r || !r.ok) { $('brItems').innerHTML = '<p class="hint">Could not load. Please try again.</p>'; return; }
      r.listings.forEach(function (l) { cache[l.ref] = l; });
      var near = county ? r.listings.filter(function (l) { return l.county === county; }) : r.listings, far = county ? r.listings.filter(function (l) { return l.county !== county; }) : [];
      if (!r.listings.length) {
        $('brItems').innerHTML = '<div class="msg info" style="display:block">No one has listed ' + esc(cat.toLowerCase()) + ' yet. <b>Post a request</b> and owners near you will send you offers.<br><br>' +
          '<button type="button" class="btn sm" id="brPost">Post a request</button></div>';
        $('brPost').onclick = function () {
          tab('post'); var x = document.querySelector('#eqCats input[value="' + cat.replace(/"/g, '\\"') + '"]');
          if (x) { x.checked = true; x.dispatchEvent(new Event('change', { bubbles: true })); }
          window.scrollTo(0, 0);
        };
        return;
      }
      $('brItems').innerHTML = (county && !near.length ? '<p class="hint">No one in ' + esc(county) + ' yet. These owners are in other counties and may charge for transport.</p>' : '') +
        near.map(card).join('') + (county && near.length && far.length ? '<h3 class="br-far">Further away (may charge for transport)</h3>' : '') + (county ? far.map(card).join('') : '') +
        '<p class="hint">Not what you need? <a href="?tab=post" id="brPost2">Post a request</a> instead.</p>';
      $('brPost2').onclick = function (e) { e.preventDefault(); tab('post'); window.scrollTo(0, 0); };
    }).catch(function () { $('brItems').innerHTML = '<p class="hint">Could not connect. Please check your internet and try again.</p>'; });
  }
  function bar() {
    var n = order.length; $('pickBar').hidden = !n || !$('pickForm').hidden;
    $('pickN').textContent = n + ' picked' + (n >= MAX ? ' (most you can pick)' : '');
  }
  $('brItems').addEventListener('click', function (e) {
    var b = e.target.closest('.eq-pick'); if (!b) return;
    var ref = b.dataset.ref;
    if (picked[ref]) { delete picked[ref]; order.splice(order.indexOf(ref), 1); }
    else { if (order.length >= MAX) return show('err', 'You can pick up to ' + MAX + ' owners at a time.'); picked[ref] = cache[ref]; order.push(ref); show('', ''); }
    var on = !!picked[ref]; b.textContent = on ? '✔ Picked' : 'Pick'; b.classList.toggle('ghost', !on); b.closest('.eq-card').classList.toggle('on', on);
    bar();
  });
  function list() {
    $('pickList').innerHTML = order.map(function (r) {
      var l = picked[r]; return '<div class="pk-row"><span><b>' + esc(l.item) + '</b> · ' + money(l.price) + '/' + esc(l.per) + '<br><small>' + esc(l.owner) + ' · 📍 ' + esc(l.area) + '</small></span>' +
        '<button type="button" class="pk-x" data-ref="' + esc(r) + '" aria-label="Remove">✕</button></div>';
    }).join('');
  }
  $('pickGo').addEventListener('click', function () {
    list(); $('brList').hidden = true; $('brCats').hidden = true; $('pickForm').hidden = false; bar();
    var c = $('brCounty').value, f = $('pickForm');
    if (c && !f.county.value) { f.county.value = c; f.county.dispatchEvent(new Event('change', { bubbles: true })); }
    $('pickForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('pickList').addEventListener('click', function (e) {
    var x = e.target.closest('.pk-x'); if (!x) return;
    delete picked[x.dataset.ref]; order.splice(order.indexOf(x.dataset.ref), 1); list();
    if (!order.length) $('pickMore').click();
  });
  $('pickMore').addEventListener('click', function () { $('pickForm').hidden = true; if (cat) { $('brList').hidden = false; load(); } else $('brCats').hidden = false; bar(); window.scrollTo(0, 0); });

  $('pickForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var form = this, f = {}; new FormData(form).forEach(function (v, k) { f[k] = v; });
    if (!order.length) return show('err', 'Please pick at least one owner.');
    if (!f.county || !f.subcounty) return show('err', 'Please choose the county and sub-county where you need the equipment.');
    if (!String(f.name || '').trim()) return show('err', 'Please enter your name.');
    if (!/^(?:\+?254|0)?[17]\d{8}$/.test(String(f.phone || '').replace(/\s/g, ''))) return show('err', 'Please enter a valid phone number: 10 digits starting with 07 or 01.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(f.email || '').trim())) return show('err', 'Please enter a valid email address. We send the owner\'s contacts there.');
    if (f.consent !== 'yes') return show('err', 'Please tick the box to agree.');
    var go = function () {
      var btn = form.querySelector('button[type=submit]'); btn.disabled = true; show('info', 'Sending…');
      f.kind = 'hirepick'; f.listings = order.slice();
      fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(f) }).then(function (r) { return r.json(); }).then(function (r) {
        btn.disabled = false;
        if (!r.ok) return show('err', esc(r.error || 'Something went wrong. Please try again.'));
        form.hidden = true; $('pickBar').hidden = true; picked = {}; order = [];
        show('ok', '<b>✔ Sent to ' + r.count + ' owner' + (r.count > 1 ? 's' : '') + '.</b><br>Owners have 24 hours to answer. When one accepts, we email you their name and phone number so you can agree the price, dates and delivery. We have emailed you a copy.' +
          '<p class="hint" style="margin:10px 0 0">Stay safe: agree the price, deposit, delivery and return in writing, check the equipment together before and after use, and do not pay the full amount before you receive it.</p>');
      }).catch(function () { btn.disabled = false; show('err', 'Could not connect. Please check your internet and try again.'); });
    };
    if (window.cfSafetyDialog) cfSafetyDialog().then(function (ok) { if (ok) go(); }); else go();
  });
})();
/* CallFundi: hire equipment — posted as a project in the "Equipment hire" group; approved owners send offers with credits */
(function () {
  var form = document.getElementById('hireForm'); if (!form) return;
  var m = document.getElementById('hireMsg');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function show(t, h) { m.className = 'msg ' + t; m.innerHTML = h; m.style.display = 'block'; if (t !== 'info') m.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  // Category tiles and the equipment list come from equipment.js
  var cats = document.getElementById('eqCats'), sel = document.getElementById('eqItem'), other = form.querySelector('input[name="item"]');
  cats.innerHTML = (window.CF_EQUIP || []).map(function (g) {
    return '<label class="scat pick"><input type="radio" name="category" value="' + esc(g[0]) + '" required /><span class="scat-ico">' + g[1] + '</span><b>' + esc(g[0]) + '</b><small>' +
      esc(g[2].slice(0, 3).map(function (x) { return x[0]; }).join(', ')) + (g[2].length > 3 ? '…' : '') + '</small></label>';
  }).join('');
  var fill = function () {
    var c = (form.querySelector('input[name="category"]:checked') || {}).value, g = (window.CF_EQUIP || []).filter(function (x) { return x[0] === c; })[0];
    document.getElementById('eqItemWrap').hidden = !g;
    if (g) sel.innerHTML = '<option value="">Choose…</option>' + g[2].map(function (x) { return '<option value="' + esc(x[0]) + '">' + esc(x[0]) + ' · ' + esc(x[2]) + '</option>'; }).join('') + '<option value="other">Something else (describe it)</option>';
    document.getElementById('eqOtherWrap').hidden = true; other.required = false;
  };
  cats.addEventListener('change', fill);
  sel.addEventListener('change', function () { var o = sel.value === 'other'; document.getElementById('eqOtherWrap').hidden = !o; other.required = o; if (o) other.focus(); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = {}; new FormData(form).forEach(function (v, k) { f[k] = v; });
    if (!f.category) return show('err', 'Please choose the type of equipment.');
    if (!f.equipitem) return show('err', 'Please choose which equipment you need.');
    if (f.equipitem === 'other' && String(f.item || '').trim().length < 3) return show('err', 'Please describe the equipment you need.');
    var itemName = f.equipitem === 'other' ? String(f.item).trim() : f.equipitem;
    if (!f.county || !f.subcounty) return show('err', 'Please choose your county and sub-county.');
    if (!String(f.name || '').trim()) return show('err', 'Please enter your name.');
    if (!/^(?:\+?254|0)?[17]\d{8}$/.test(String(f.phone || '').replace(/\s/g, ''))) return show('err', 'Please enter a valid phone number: 10 digits starting with 07 or 01.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(f.email || '').trim())) return show('err', 'Please enter a valid email address. We send your private link and the offers there.');
    if (f.consent !== 'yes') return show('err', 'Please tick the box to agree.');
    var when = f.start ? new Date(f.start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'as soon as possible';
    var scope = 'Equipment needed: ' + itemName + (String(f.capacity || '').trim() ? ' (' + String(f.capacity).trim() + ')' : '') + '.\nFrom: ' + when + ', for ' + (Number(f.days) || 1) + ' day' + ((Number(f.days) || 1) > 1 ? 's' : '') + '.\nOperator: ' + f.operator + '.' +
      (String(f.details || '').trim() ? '\n\n' + f.details.trim() : '') + (f.town ? '\n\nSite: ' + f.town : '');
    var d = { kind: 'project', title: 'Hire: ' + itemName + (String(f.capacity || '').trim() ? ', ' + String(f.capacity).trim() : ''), category: f.category, equipitem: f.equipitem === 'other' ? '' : f.equipitem, scope: scope, days: f.days2 || '3', county: f.county, subcounty: f.subcounty,
      ward: f.ward, town: f.town, ctype: f.ctype, name: f.name, phone: f.phone, email: f.email, consent: f.consent };
    var btn = form.querySelector('button[type=submit]'); btn.disabled = true; show('info', 'Sending…');
    fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) })
      .then(function (r) { return r.json(); }).then(function (r) {
        btn.disabled = false;
        if (!r.ok) return show('err', esc(r.error || 'Something went wrong. Please try again.'));
        form.hidden = true;
        show('ok', '<b>✔ Your request is posted (ref ' + esc(r.id) + ').</b><br>We will check it and publish it, usually within a few hours. Equipment owners near you and across Kenya will then send you offers with their prices. We have emailed you.' +
          (r.link ? '<br><br><b>Save your private link</b> to see the offers and choose an owner:<br><a href="' + esc(r.link) + '">' + esc(r.link) + '</a>' : '') +
          '<p class="hint" style="margin:10px 0 0">Stay safe: agree the price, deposit, delivery and return in writing, check the equipment together before and after use, and do not pay the full amount before you receive it.</p>');
      }).catch(function () { btn.disabled = false; show('err', 'Could not connect. Please check your internet and try again.'); });
  });
})();
