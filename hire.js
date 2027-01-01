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
    if (!f.budget) return show('err', 'Please choose your budget range.');
    if (!f.county || !f.subcounty) return show('err', 'Please choose your county and sub-county.');
    if (!String(f.name || '').trim()) return show('err', 'Please enter your name.');
    if (!/^(?:\+?254|0)?[17]\d{8}$/.test(String(f.phone || '').replace(/\s/g, ''))) return show('err', 'Please enter a valid phone number: 10 digits starting with 07 or 01.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(f.email || '').trim())) return show('err', 'Please enter a valid email address. We send your private link and the offers there.');
    if (f.consent !== 'yes') return show('err', 'Please tick the box to agree.');
    var when = f.start ? new Date(f.start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'as soon as possible';
    var scope = 'Equipment needed: ' + itemName + (String(f.capacity || '').trim() ? ' (' + String(f.capacity).trim() + ')' : '') + '.\nFrom: ' + when + ', for ' + (Number(f.days) || 1) + ' day' + ((Number(f.days) || 1) > 1 ? 's' : '') + '.\nOperator: ' + f.operator + '.' +
      (String(f.details || '').trim() ? '\n\n' + f.details.trim() : '') + (f.town ? '\n\nSite: ' + f.town : '');
    var d = { kind: 'project', title: 'Hire: ' + itemName + (String(f.capacity || '').trim() ? ', ' + String(f.capacity).trim() : ''), category: f.category, equipitem: f.equipitem === 'other' ? '' : f.equipitem, scope: scope, budget: f.budget, days: f.days2 || '3', county: f.county, subcounty: f.subcounty,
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
