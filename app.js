/* CallFundi — shared script for every page.
 *
 * SETTINGS (the only part you normally change):
 *   ENDPOINT  -> the Google Apps Script web app link (ends in /exec).
 *                Leave it empty and the forms send the details by WhatsApp instead.
 *   WHATSAPP  -> the CallFundi WhatsApp number, in international format, no "+".
 */
var ITAFUNDI = {
  ENDPOINT: 'https://script.google.com/macros/s/AKfycbzl0mpnK9o1EUJDvHuIpy2ZoocYK6WhyLu6GE9U9Z_oudY1vh2-X3l9JdfOLXiDz7sq/exec',
  WHATSAPP: '254702468500'
};

// Trades: [id, name, icon, short description, group, work types it is NOT shown for]
// Work types: new = New building project, reno = Renovation or major repair, minor = Minor repair / fixing
var TRADE_GROUPS = [
  ['water', 'Plumbing, water & sanitation'], ['power', 'Electrical, energy & networks'], ['structure', 'Structure & masonry'],
  ['roof', 'Roofing & carpentry'], ['equip', 'Electronics & appliances'], ['finish', 'Finishing'], ['metal', 'Metal & fencing'], ['outdoor', 'Outdoor & repairs']
];
// Big icons that group the trades (home page and request form): [id, icon, name, short text, trade groups]
var SUPER_CATS = [
  ['building', '🏠', 'Building & building repairs', 'Plumbing, masonry, roofing, tiling, painting, welding and more', ['water', 'structure', 'roof', 'finish', 'metal', 'outdoor']],
  ['power', '⚡', 'Electrical, solar & networks', 'Wiring, solar, WiFi and CCTV', ['power']],
  ['appliance', '📺', 'Electronics & appliances', 'TVs, fridges, AC, cookers and weighing scales', ['equip']],
  ['bio', '🩺', 'Biomedical equipment', 'Hospital, clinic, lab and dental equipment', [], 'project']];   // 'project': handled as projects (offers with credits), not fundi requests
var BIO_CAT = 'Biomedical equipment';
var TRADES = [
  ['plumbing', 'Plumbing & water', '🚰', 'Leaks, pipes, taps, pumps, water filters and dispensers', 'water', []],
  ['sanitation', 'Sanitation (masons & plumbers)', '🚽', 'SATO pan and stool installation, toilet and latrine upgrades', 'water', []],
  ['tanks', 'Water tanks & towers', '🛢️', 'Tank installation, tank stands and towers, gutters to tanks', 'water', []],
  ['biogas', 'Biodigester & biogas installation', '♻️', 'Biodigester toilets, biogas plants, gas piping and cookers, repairs', 'water', []],
  ['electrical', 'Electrical wiring', '💡', 'House wiring, sockets, lights, faults and power connections', 'power', []],
  ['solar', 'Solar installation', '☀️', 'Solar panels, batteries, inverters, solar lights and pumps', 'power', []],
  ['networking', 'WiFi & CCTV installation', '📶', 'WiFi and internet setup, network cables, CCTV cameras, TV and decoder installation', 'power', []],
  ['electronics', 'Electronics & appliance repair', '📺', 'TVs, radios, cookers, washing machines, microwaves and other home appliances', 'equip', ['new']],
  ['fridge', 'Fridge & AC repair', '❄️', 'Fridges, freezers, display coolers, cold rooms and air conditioners', 'equip', []],
  ['scales', 'Weighing scales repair & calibration', '⚖️', 'Digital and mechanical scales for shops, farms, dairies, factories and hospitals', 'equip', []],
  ['masonry', 'Masonry', '🧱', 'Foundations, walls, blocks and stone work', 'structure', ['minor']],
  ['concrete', 'Concrete & steel fixing', '🏗️', 'Slabs, columns, beams and steel reinforcement', 'structure', ['minor']],
  ['plaster', 'Plastering & screeding', '🪣', 'Plaster on walls, floor screeds and cracks', 'structure', []],
  ['roofing', 'Roofing & gutters', '🏠', 'New roofs, leaking roofs, iron sheets, tiles and gutters', 'roof', []],
  ['carpentry', 'Carpentry & joinery', '🪚', 'Doors, windows, cabinets, furniture and roof timber', 'roof', []],
  ['ceiling', 'Ceiling installation', '🔲', 'Gypsum, PVC and timber ceilings', 'roof', []],
  ['tiling', 'Tiling', '◻️', 'Floor and wall tiles, kitchens and bathrooms', 'finish', []],
  ['painting', 'Painting & decorating', '🎨', 'Inside and outside painting, wall finishes', 'finish', []],
  ['glass', 'Glass & aluminium', '🪟', 'Windows, glass, aluminium doors and partitions', 'finish', []],
  ['welding', 'Welding & metal fabrication', '🔩', 'Gates, grills, burglar-proofing and metal frames', 'metal', []],
  ['fencing', 'Fencing', '🚧', 'Chain-link, barbed wire, electric and wall fences', 'metal', []],
  ['paving', 'Paving & cabro', '🧩', 'Cabro, paving, driveways and walkways', 'outdoor', ['minor']],
  ['handyman', 'General repairs / Handyman', '🧰', 'Small fixes around the home or business', 'outdoor', ['new']]
];
var WORK_TYPES = [
  ['new', 'New building project', 'Building something new'],
  ['reno', 'Renovation or major repair', 'Changing or upgrading what you have'],
  ['minor', 'Minor repair / fixing', 'Something small is broken or leaking']
];
var PLAN_TRADE = 'Several fundis / help to plan';
// Fundi trade → matching project categories (used to pre-fill one account from the other)
var TRADE_TO_CATS = { 'Plumbing & water': ['Pumps & water systems'], 'Sanitation (masons & plumbers)': ['Sanitation works (septic & toilet blocks)'],
  'Water tanks & towers': ['Pumps & water systems'], 'Biodigester & biogas installation': ['Biodigesters & biogas'], 'Electrical wiring': ['Electrical contracting'],
  'Solar installation': ['Solar systems'], 'WiFi & CCTV installation': ['WiFi & networking', 'CCTV & security systems'], 'Masonry': ['Building contractor'],
  'Concrete & steel fixing': ['Building contractor'], 'Plastering & screeding': ['Building contractor'], 'Roofing & gutters': ['Building contractor'],
  'Carpentry & joinery': ['Building contractor'], 'Ceiling installation': ['Building contractor'], 'Tiling': ['Building contractor'], 'Painting & decorating': ['Building contractor'],
  'Glass & aluminium': ['Building contractor'], 'Welding & metal fabrication': ['Fabrication & fencing'], 'Fencing': ['Fabrication & fencing'], 'Paving & cabro': ['Landscaping & paving'], 'Fridge & AC repair': ['Refrigeration & cold rooms'], 'Weighing scales repair & calibration': ['Weighing & calibration'],
  'Biomedical equipment repair': ['Biomedical equipment'] };
var CF_SAFETY_TIPS = ['Check their ID or business details when they arrive, and compare them with their CallFundi profile.',
  'Agree on the price and the work in writing (an SMS or WhatsApp message is fine) before work starts.',
  'Don\'t pay the full amount upfront. Pay in stages or when the work is done.',
  'Keep valuables, cash and documents safely away from the work area.'];
var CF_PRO_TIPS = ['Call the client first to confirm the job, the exact location and the price range before you travel.',
  'Agree on the price and the work in writing (an SMS or WhatsApp message is fine) before work starts.',
  'Ask for a deposit or for money for materials before buying them. Don\'t use your own money unless you have agreed it with the client.',
  'Keep your tools and phone with you, and keep receipts for materials you buy.',
  'If anything feels wrong when you arrive, you can politely leave and report the client to CallFundi.'];
var CF_BIZ_TIP = 'For bigger projects, sign a written contract and agree staged payments linked to the work done.';
function cfTips(kind) { return kind === 'pro' ? CF_PRO_SHORT : kind === 'biz' ? CF_PRO_TIPS.slice(0, 2).concat([CF_BIZ_TIP], CF_PRO_TIPS.slice(2)) : CF_SAFETY_TIPS; }
/** Short safety note shown next to contacts. kind: '' (client), 'pro' (fundi) or 'biz' (company/consultant). */
function cfSafetyNote(kind) {
  return '<details class="cf-safe"><summary>🛡️ Stay safe: CallFundi only connects you</summary><p>' + (kind ? 'The client is not checked or employed by CallFundi. Agree the price, work and payment directly with them.' : 'The person you chose is independent, not employed by CallFundi. Agree the price, work and payment directly with them.') + '</p><ul>' +
    cfTips(kind).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></details>';
}
/** "Before you go ahead" box shown when a client picks a fundi or chooses a bidder. Resolves true only after ticking and tapping Continue. */
function cfSafetyDialog(extra, kind) {
  return new Promise(function (done) {
    var w = document.createElement('div'); w.className = 'cf-modal cf-safety';
    if (kind === 'pro') return cfShortDialog(w, done);
    w.innerHTML = '<div class="cf-modal-box" role="dialog" aria-modal="true"><h2>Before you go ahead</h2>' + (extra || '') +
      (kind ? '<p>CallFundi only connects you with clients. Clients are not checked or employed by CallFundi, and CallFundi does not guarantee that a client will pay or that a job will go ahead.</p>' +
        '<p><b>You and the client agree on everything directly:</b> the price, what work will be done, materials, timelines and how payment is made.</p>'
      : '<p>CallFundi only connects you with service providers. Fundis, technicians, companies and consultants on CallFundi are <b>independent</b>. They are not employed by CallFundi, and CallFundi does not supervise or guarantee their work.</p>' +
        '<p><b>You and the person you choose agree on everything directly:</b> the price, what work will be done, materials, timelines and how payment is made.</p>') +
      '<p style="margin-bottom:4px"><b>Please stay safe:</b></p><ul>' + cfTips(kind).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
      '<p class="hint">' + (kind ? 'CallFundi is not responsible for any unpaid work, loss, theft, damage, injury or dispute that comes from work you arrange with a client.' : 'CallFundi is not responsible for any loss, theft, damage, injury or dispute that comes from work you arrange with a service provider.') + '</p>' +
      '<label class="consent"><input type="checkbox" class="cf-ok"> I understand that CallFundi is a connecting platform only.</label>' +
      '<div class="cf-modal-btns"><button type="button" class="btn cf-yes" disabled>Continue</button><button type="button" class="btn ghost cf-no">Go back</button></div></div>';
    document.body.appendChild(w);
    var yes = w.querySelector('.cf-yes'), end = function (v) { w.remove(); done(v); };
    w.querySelector('.cf-ok').onchange = function () { yes.disabled = !this.checked; };
    yes.onclick = function () { end(true); };
    w.querySelector('.cf-no').onclick = function () { end(false); };
    w.addEventListener('click', function (e) { if (e.target === w) end(false); });
  });
}
var CF_PRO_SHORT = ['Call the client first to confirm the job and location.', 'Agree the price in writing (SMS or WhatsApp) before you start.',
  'Get money for materials before buying them.', 'Keep your tools and phone with you.', 'If anything feels wrong, leave and report the client.'];
/** Short one-screen version of the safety box for fundis / technicians. */
function cfShortDialog(w, done) {
  w.innerHTML = '<div class="cf-modal-box" role="dialog" aria-modal="true"><h2>Before you accept</h2>' +
    '<p>CallFundi only connects you with clients. We don\'t guarantee that a client will pay.</p><ul>' +
    CF_PRO_SHORT.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
    '<label class="consent"><input type="checkbox" class="cf-ok"> I understand CallFundi only connects me with clients.</label>' +
    '<div class="cf-modal-btns"><button type="button" class="btn cf-yes" disabled>Continue</button><button type="button" class="btn ghost cf-no">Go back</button></div></div>';
  document.body.appendChild(w);
  var yes = w.querySelector('.cf-yes'), end = function (v) { w.remove(); done(v); };
  w.querySelector('.cf-ok').onchange = function () { yes.disabled = !this.checked; };
  yes.onclick = function () { end(true); };
  w.querySelector('.cf-no').onclick = function () { end(false); };
  w.addEventListener('click', function (e) { if (e.target === w) end(false); });
}
/** "Delete my account" confirmation box. Resolves true only if the person taps "Yes, delete my account". */
function cfDeleteDialog(html) {
  return new Promise(function (done) {
    var w = document.createElement('div'); w.className = 'cf-modal';
    w.innerHTML = '<div class="cf-modal-box" role="dialog" aria-modal="true"><h2>Delete your account?</h2>' + html +
      '<p><b>This cannot be undone.</b></p><div class="cf-modal-btns"><button type="button" class="btn cf-yes">Yes, delete my account</button>' +
      '<button type="button" class="btn ghost cf-no">No, keep my account</button></div></div>';
    document.body.appendChild(w);
    var end = function (v) { w.remove(); done(v); };
    w.querySelector('.cf-yes').onclick = function () { end(true); };
    w.querySelector('.cf-no').onclick = function () { end(false); };
    w.addEventListener('click', function (e) { if (e.target === w) end(false); });
  });
}
function cfDeletedPage(who) {
  var m = document.querySelector('main');
  if (m) m.innerHTML = '<div class="card" style="max-width:520px;margin:30px auto;text-align:center"><h2>Your account has been deleted</h2>' +
    '<p>Your ' + who + ' profile is no longer shown to clients, and your personal details and documents have been removed. Thank you for using CallFundi.</p>' +
    '<p class="hint">Payment and job records are kept only as the law requires. You are welcome to register again any time.</p><a class="btn" href="index.html">Go to the home page</a></div>';
  window.scrollTo(0, 0);
}
var CF_PREFILL = 'cf-prefill';
function cfSavePrefill(o) { try { sessionStorage.setItem(CF_PREFILL, JSON.stringify(o)); } catch (e) {} }
function cfTakePrefill() { try { var x = JSON.parse(sessionStorage.getItem(CF_PREFILL) || 'null'); return x; } catch (e) { return null; } }
// Project categories for companies and consultants: [group, icon, [categories], examples]
var PROJECT_CATS = [
  ['Design & construction', '🏗️', ['Architecture & design', 'Quantity surveying', 'Structural & civil engineering', 'Building contractor'], 'House and school designs, BQs, construction'],
  ['Water', '💧', ['Borehole drilling', 'Pumps & water systems', 'Water treatment & purification'], 'Boreholes, solar pumping, tanks, piping'],
  ['Sanitation & biogas', '♻️', ['Biodigesters & biogas', 'Sanitation works (septic & toilet blocks)'], 'Biodigesters, septic tanks, school toilet blocks'],
  ['Energy', '☀️', ['Solar systems', 'Electrical contracting'], 'Solar for homes and institutions, wiring'],
  ['ICT & security', '📶', ['WiFi & networking', 'CCTV & security systems'], 'WiFi, cabling, CCTV, computer labs'],
  ['Equipment & maintenance', '🛠️', ['Biomedical equipment', 'Refrigeration & cold rooms', 'Weighing & calibration'], 'Hospital equipment, cold rooms, scale calibration'],
  ['Fabrication & outdoor', '🔩', ['Fabrication & fencing', 'Landscaping & paving', 'Roads & drainage'], 'Steel structures, fences, cabro, drainage'],
  ['Equipment hire', '🚜', ['Heavy construction and earthmoving machinery', 'Road construction equipment', 'Concrete and masonry equipment', 'Lifting and material-handling equipment', 'Scaffolding and access equipment', 'Power tools and general construction equipment', 'Water and drilling equipment', 'Transport and haulage', 'Agricultural machinery', 'Site facilities'], 'Mixers, generators, tractors, trucks, tools for hire']
];

var COUNTIES = ['Baringo','Bomet','Bungoma','Busia','Elgeyo-Marakwet','Embu','Garissa','Homa Bay','Isiolo','Kajiado',
  'Kakamega','Kericho','Kiambu','Kilifi','Kirinyaga','Kisii','Kisumu','Kitui','Kwale','Laikipia','Lamu','Machakos',
  'Makueni','Mandera','Marsabit','Meru','Migori','Mombasa',"Murang'a",'Nairobi','Nakuru','Nandi','Narok','Nyamira',
  'Nyandarua','Nyeri','Samburu','Siaya','Taita-Taveta','Tana River','Tharaka-Nithi','Trans Nzoia','Turkana',
  'Uasin Gishu','Vihiga','Wajir','West Pokot'];

(function () {
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.05 2.1a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.2-1.4a9.9 9.9 0 1 0 4.7-18.6zm5.8 14c-.25.7-1.45 1.33-2 1.4-.52.08-1.17.11-1.88-.12a17 17 0 0 1-1.7-.63c-2.98-1.29-4.93-4.29-5.08-4.49-.14-.2-1.2-1.6-1.2-3.06s.76-2.17 1.03-2.47c.28-.3.6-.37.8-.37h.57c.19 0 .43-.07.67.5.25.6.84 2.05.92 2.2.07.15.12.32.02.52-.1.2-.15.32-.3.5l-.45.52c-.15.15-.3.3-.13.6.17.3.76 1.27 1.64 2.05 1.13 1 2.08 1.32 2.38 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.5.22.57.35.08.12.08.71-.17 1.41z"/></svg>';

  // ---------- Header & footer (same on every page) ----------
  var header = document.getElementById('site-header');
  if (header) {
    header.className = 'site-header';
    header.innerHTML =
      '<div class="container header-inner">' +
        '<a class="brand" href="index.html"><img src="logo.svg" alt=""><b>Call<span>Fundi</span></b></a>' +
        '<nav class="nav"><a href="index.html#how">How it works</a><a href="fundi.html">Fundis</a><a href="projects.html">Projects</a><a href="business.html">Businesses</a><a href="partner.html">Partners</a>' +
        (document.body.hasAttribute('data-home') ? '' : '<a class="cta cta2" href="post-project.html">Post a project</a><a class="cta" href="request.html">Request a fundi / technician</a>') + '</nav>' +
      '</div>';
  }
  var footer = document.getElementById('site-footer');
  if (footer) {
    footer.className = 'site-footer';
    footer.innerHTML =
      '<div class="container foot">' +
        '<div><b style="color:#fff;font-family:Poppins,Arial">CallFundi</b> — trusted fundis for building, repairs, water, sanitation and solar.<br>' +
        '<span class="by">A service by NyumbHUTni Limited</span> · WhatsApp 0702 468 500</div>' +
        '<div><a href="request.html">Request a fundi / technician</a><a href="post-project.html">Post a project</a><a href="join.html">Join as a fundi / technician</a><a href="business-join.html">Register a business</a><a href="business.html">Business login</a><a href="fundi.html">Fundi / technician login</a><a href="partner-apply.html">Become a partner</a><a href="partner.html">Partner login</a>' +
        '<a href="terms.html">Terms</a><a href="privacy.html">Privacy</a></div>' +
      '</div><div class="container foot foot-seo"><div>Find a fundi: <span class="foot-towns"><a href="fundis-bomet.html">Bomet</a><a href="fundis-nairobi.html">Nairobi</a></span><a href="plumbers.html">Plumbers</a><a href="electricians.html">Electricians &amp; solar</a><a href="builders.html">Builders &amp; roofers</a><a href="appliance-repair.html">Appliance repair</a><a href="hire.html">Hire equipment</a></div>' +
      '</div>' +
      '<div class="container" style="margin-top:14px;font-size:.85rem;color:#93a0b0">&copy; ' + new Date().getFullYear() + ' CallFundi</div>';
  }
  var ft = footer && footer.querySelector('.foot-towns');          // county pages made automatically (towns.json)
  if (ft) fetch('towns.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (list) {
    if (list && list.length) ft.innerHTML = list.map(function (t) { return '<a href="' + encodeURI(t.file) + '">' + String(t.county).replace(/[<>&"]/g, '') + '</a>'; }).join('');
  }).catch(function () {});
  if (!document.body.hasAttribute('data-home')) {                // floating WhatsApp button on every page except the landing page
  var wa = document.createElement('a');
  wa.className = 'wa-float';
  wa.href = 'https://wa.me/' + ITAFUNDI.WHATSAPP + '?text=' + encodeURIComponent('Hi CallFundi, I need help finding a fundi.');
  wa.target = '_blank'; wa.rel = 'noopener'; wa.setAttribute('aria-label', 'Chat with CallFundi on WhatsApp');
  wa.innerHTML = WA_SVG;
  document.body.appendChild(wa);
  }

  // ---------- Fill trade and county lists ----------
  var tradeEsc = function (x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var HOME_PICKS = ['plumbing', 'electrical', 'solar', 'fridge', 'biomedical', 'handyman'];
  document.querySelectorAll('[data-trades]').forEach(function (box) {
    var kind = box.getAttribute('data-trades');
    if (kind === 'select') {
      box.innerHTML = '<option value="">Choose a trade…</option>';
      TRADE_GROUPS.forEach(function (g) {
        var og = document.createElement('optgroup'); og.label = g[1]; og.dataset.group = g[0];
        TRADES.filter(function (t) { return t[4] === g[0]; }).forEach(function (t) {
          var o = document.createElement('option'); o.value = t[1]; o.textContent = t[2] + '  ' + t[1]; o.dataset.id = t[0]; o.dataset.hide = t[5].join(' ');
          og.appendChild(o);
        });
        box.appendChild(og);
      });
      var pg = document.createElement('optgroup'); pg.label = 'Not sure?';
      var po = document.createElement('option'); po.value = PLAN_TRADE; po.textContent = '🤔  Not sure which fundi / technician I need'; po.dataset.id = 'plan';
      pg.appendChild(po); box.appendChild(pg);
    } else if (kind === 'main') {
      box.innerHTML = '<option value="">Choose your main trade…</option>';
      TRADE_GROUPS.forEach(function (g) {
        var og = document.createElement('optgroup'); og.label = g[1]; og.dataset.group = g[0];
        TRADES.filter(function (t) { return t[4] === g[0]; }).forEach(function (t) { var o = document.createElement('option'); o.value = t[1]; o.textContent = t[2] + '  ' + t[1]; og.appendChild(o); });
        box.appendChild(og);
      });
    } else if (kind === 'chipsfold') {                             // fundi sign-up: other trades, grouped under the big icons (all can be opened)
      SUPER_CATS.forEach(function (c) {
        if (c[5] === 'project') return;                            // biomedical: register as a consultant / company instead
        var d = document.createElement('details'); d.className = 'tfold'; d.setAttribute('data-cat', c[0]);
        d.innerHTML = '<summary><span>' + c[1] + '</span> ' + tradeEsc(c[2]) + ' <em class="tfold-n"></em></summary>';
        var body = document.createElement('div'); body.className = 'chips';
        c[4].forEach(function (gid) {
          var g = TRADE_GROUPS.filter(function (x) { return x[0] === gid; })[0];
          if (c[4].length > 1) { var h = document.createElement('div'); h.className = 'chip-group'; h.textContent = g[1]; body.appendChild(h); }
          TRADES.filter(function (t) { return t[4] === gid; }).forEach(function (t) {
            var l = document.createElement('label'); l.innerHTML = '<input type="checkbox" name="trades" value="' + tradeEsc(t[1]) + '"> ' + t[2] + ' ' + tradeEsc(t[1]); body.appendChild(l);
          });
        });
        d.appendChild(body); box.appendChild(d);
      });
      var countF = function () { box.querySelectorAll('details.tfold').forEach(function (d) { var n = d.querySelectorAll('input:checked').length; d.querySelector('.tfold-n').textContent = n ? '(' + n + ' ticked)' : ''; if (n) d.open = true; }); };
      box.addEventListener('change', function () { setTimeout(countF, 0); }); box._countF = countF;
    } else if (kind === 'chips') {
      TRADE_GROUPS.forEach(function (g) {
        var h = document.createElement('div'); h.className = 'chip-group'; h.textContent = g[1]; box.appendChild(h);
        TRADES.filter(function (t) { return t[4] === g[0]; }).forEach(function (t) {
          var l = document.createElement('label');
          l.innerHTML = '<input type="checkbox" name="trades" value="' + tradeEsc(t[1]) + '"> ' + t[2] + ' ' + tradeEsc(t[1]);
          box.appendChild(l);
        });
      });
    } else if (kind === 'cards') {
      TRADE_GROUPS.forEach(function (g) {
        var h = document.createElement('h3'); h.className = 'trade-group'; h.textContent = g[1]; box.appendChild(h);
        TRADES.filter(function (t) { return t[4] === g[0]; }).forEach(function (t) {
          var a = document.createElement('a'); a.className = 'trade'; a.href = 'request.html?trade=' + t[0];
          a.innerHTML = '<span class="ico">' + t[2] + '</span><h3>' + tradeEsc(t[1]) + '</h3><p>' + tradeEsc(t[3]) + '</p>';
          box.appendChild(a);
        });
      });
    } else if (kind === 'supercats') {
      box.innerHTML = SUPER_CATS.map(function (c) {
        return '<a class="scat" href="' + (c[5] === 'project' ? 'post-project.html?cat=' + encodeURIComponent(BIO_CAT) + '&days=3' : 'request.html?cat=' + c[0]) + '"><span class="scat-ico">' + c[1] + '</span><b>' + tradeEsc(c[2]) + '</b><small>' + tradeEsc(c[3]) + '</small></a>';
      }).join('');
    } else if (kind === 'tags') {
      TRADES.forEach(function (t, i) {
        var a = document.createElement('a'); a.className = 'tag' + (HOME_PICKS.indexOf(t[0]) < 0 ? ' tag-more' : ''); a.href = 'request.html?trade=' + t[0];
        a.innerHTML = t[2] + ' ' + tradeEsc(t[1]); box.appendChild(a);
      });
      var mb = document.createElement('button'); mb.type = 'button'; mb.className = 'tag tag-toggle'; mb.textContent = '+ ' + (TRADES.length - HOME_PICKS.length) + ' more';
      mb.addEventListener('click', function () { box.classList.add('open'); mb.remove(); }); box.appendChild(mb);
    } else if (kind === 'mini') {
      TRADES.filter(function (t) { return HOME_PICKS.indexOf(t[0]) >= 0; }).forEach(function (t) {
        var m = document.createElement('a'); m.href = 'request.html?trade=' + t[0];
        m.innerHTML = '<span class="ico">' + t[2] + '</span><span><b>' + tradeEsc(t[1]) + '</b><small>' + tradeEsc(t[3]) + '</small></span>';
        box.appendChild(m);
      });
      var more = document.createElement('a'); more.href = 'index.html#trades'; more.className = 'mini-more';
      more.innerHTML = '<span class="ico">➕</span><span><b>See all ' + TRADES.length + ' trades</b><small>Building, roofing, finishing, fencing and more</small></span>';
      box.appendChild(more);
    }
  });

  // ---------- Project categories (home page cards, business sign-up chips) ----------
  document.querySelectorAll('[data-pcats]').forEach(function (box) {
    var kind = box.getAttribute('data-pcats');
    PROJECT_CATS.forEach(function (g) {
      if (kind === 'cards') {
        var a = document.createElement('a'); a.className = 'pcat'; a.href = 'post-project.html';
        a.innerHTML = '<span class="ico">' + g[1] + '</span><h3>' + tradeEsc(g[0]) + '</h3><p>' + tradeEsc(g[3]) + '</p>';
        box.appendChild(a);
      } else if (kind === 'folds') {                              // business sign-up: categories under their group icons
        var d = document.createElement('details'); d.className = 'tfold';
        d.innerHTML = '<summary><span>' + g[1] + '</span> ' + tradeEsc(g[0]) + ' <em class="tfold-n"></em></summary><div class="chips">' +
          g[2].map(function (c) { return '<label><input type="checkbox" name="categories" value="' + tradeEsc(c) + '"> ' + tradeEsc(c) + '</label>'; }).join('') + '</div>';
        box.appendChild(d);
        if (!box._countF) { box._countF = function () { box.querySelectorAll('details.tfold').forEach(function (x) { var n = x.querySelectorAll('input:checked').length; x.querySelector('.tfold-n').textContent = n ? '(' + n + ' ticked)' : ''; if (n) x.open = true; }); };
          box.addEventListener('change', function () { setTimeout(box._countF, 0); }); }
      } else if (kind === 'tags') {
        var t = document.createElement('a'); t.className = 'tag'; t.href = 'post-project.html'; t.innerHTML = g[1] + ' ' + tradeEsc(g[0]); box.appendChild(t);
      } else if (kind === 'chips') {
        var h = document.createElement('div'); h.className = 'chip-group'; h.textContent = g[1] + ' ' + g[0]; box.appendChild(h);
        g[2].forEach(function (c) {
          var l = document.createElement('label');
          l.innerHTML = '<input type="checkbox" name="categories" value="' + tradeEsc(c) + '"> ' + tradeEsc(c);
          box.appendChild(l);
        });
      }
    });
  });

  // ---------- Landing page: number of open projects on the "View posted projects" tile ----------
  var pc = $('[data-proj-count]');
  if (pc) fetch(ITAFUNDI.ENDPOINT + '?action=projects').then(function (r) { return r.json(); }).then(function (r) {
    var n = ((r && r.projects) || []).length; if (!n) return;
    pc.textContent = n + ' open now'; pc.hidden = false;
  }).catch(function () {});

  // ---------- Request form: type of work filters the trade list ----------
  var workBox = $('[data-work]'), tradeList = $('select[data-trades="select"]');
  if (workBox && tradeList && workBox.hasAttribute('data-choose')) {
    workBox.innerHTML = WORK_TYPES.map(function (w) {
      return '<label class="work-opt"><input type="radio" name="work" value="' + tradeEsc(w[1]) + '" data-id="' + w[0] + '" required>' +
        '<span><b>' + tradeEsc(w[1]) + '</b><small>' + tradeEsc(w[2]) + '</small></span></label>';
    }).join('');
    var showAll = $('#showAllTrades'), allOn = false;
    var filterTrades = function () {
      var w = workBox.querySelector('input:checked'), id = w ? w.dataset.id : '';
      Array.prototype.forEach.call(tradeList.querySelectorAll('option[data-hide]'), function (o) {
        var hide = !allOn && id && (' ' + o.dataset.hide + ' ').indexOf(' ' + id + ' ') >= 0;
        o.hidden = hide; o.disabled = hide;
        if (hide && o.selected) tradeList.value = '';
      });
      if (showAll) showAll.hidden = allOn || !id || !tradeList.querySelector('option[data-hide]:disabled');
    };
    workBox.addEventListener('change', filterTrades);
    if (showAll) showAll.addEventListener('click', function () { allOn = true; filterTrades(); tradeList.focus(); });
    filterTrades();
  }
  document.querySelectorAll('select[data-counties]').forEach(function (s) {
    var p = document.createElement('option'); p.value = ''; p.textContent = 'Choose county'; s.appendChild(p);
    COUNTIES.forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = c; s.appendChild(o); });
    s.value = '';
  });

  // ---------- Cascading location: County → Sub-county → Ward (like mWater's administrative question) ----------
  function fillSelect(sel, items, prompt, extra) {
    sel.innerHTML = '';
    var p = document.createElement('option'); p.value = ''; p.textContent = prompt; sel.appendChild(p);
    items.forEach(function (x) { var o = document.createElement('option'); o.value = x; o.textContent = x; sel.appendChild(o); });
    if (extra) { var e = document.createElement('option'); e.value = extra; e.textContent = extra; sel.appendChild(e); }
    sel.disabled = !items.length;
  }
  // County / ward boxes are not an ID document: stop browsers offering to "save a driving licence" from them
  document.querySelectorAll('select[data-counties], select[data-subcounty], select[data-ward], select[name="experience"], select[name="tools"]').forEach(function (x) { x.setAttribute('autocomplete', 'off'); });
  if (typeof KENYA_LOC !== 'undefined') {
    // Each location group (a [data-loc] box, or the whole form) has its own County → Sub-county → Ward
    document.querySelectorAll('select[data-counties]').forEach(function (c) {
      var g = c.closest('[data-loc]') || c.form;
      var sc = g && g.querySelector('select[data-subcounty]'), w = g && g.querySelector('select[data-ward]');
      if (!sc || !w) return;
      var isExtra = g.hasAttribute('data-extra');
      var onCounty = function () {
        fillSelect(sc, Object.keys(KENYA_LOC[c.value] || {}), c.value ? 'Choose sub-county' : 'Choose county first');
        fillSelect(w, [], 'Choose sub-county first'); w.disabled = true;
      };
      var onSub = function () {
        var wards = ((KENYA_LOC[c.value] || {})[sc.value]) || [];
        if (isExtra && c.form) {                                   // don't offer a ward already picked in another box
          var taken = [].slice.call(c.form.querySelectorAll('[data-loc]')).filter(function (o) { return o !== g && !o.hidden; }).map(function (o) {
            var oc = o.querySelector('select[data-counties]'), os = o.querySelector('select[data-subcounty]'), ow = o.querySelector('select[data-ward]');
            return oc.value === c.value && os.value === sc.value ? ow.value : null;
          });
          wards = wards.filter(function (x) { return taken.indexOf(x) < 0; });
        }
        fillSelect(w, wards, 'Choose ward', wards.length && !isExtra ? 'Not sure' : '');
      };
      c.addEventListener('change', onCounty);
      sc.addEventListener('change', onSub);
      c._resetLoc = onCounty; sc._refreshWards = onSub;
      if (c.form) c.form.addEventListener('reset', function () { setTimeout(onCounty, 0); });
      onCounty();
    });
    // Join form: up to 2 extra wards (3 in total)
    var addWard = document.getElementById('addWard');
    if (addWard) {
      var extras = [].slice.call(document.querySelectorAll('.extra-ward'));
      var syncAdd = function () { addWard.parentNode.style.display = extras.every(function (x) { return !x.hidden; }) ? 'none' : ''; };
      addWard.addEventListener('click', function () {
        var next = extras.filter(function (x) { return x.hidden; })[0];
        if (!next) return;
        next.hidden = false;
        var f = addWard.form, c2 = next.querySelector('select[data-counties]'), s2 = next.querySelector('select[data-subcounty]');
        var mc = f.querySelector('select[name="county"]').value, ms = f.querySelector('select[name="subcounty"]').value;
        c2.value = mc; c2._resetLoc();                             // start in the same county and sub-county as the main ward
        if (ms && [].some.call(s2.options, function (o) { return o.value === ms; })) { s2.value = ms; s2._refreshWards(); }
        syncAdd();
        next.classList.remove('flash'); void next.offsetWidth; next.classList.add('flash');
        next.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      extras.forEach(function (x) {
        x.querySelector('[data-remove-ward]').addEventListener('click', function () {
          var c2 = x.querySelector('select[data-counties]'); c2.value = ''; c2._resetLoc(); x.hidden = true; syncAdd();
        });
      });
      addWard.form.addEventListener('reset', function () { setTimeout(function () { extras.forEach(function (x) { x.hidden = true; }); syncAdd(); showWards(); }, 0); });
      // Live summary of the wards chosen so far
      var summary = document.getElementById('wardSummary');
      var showWards = function () {
        if (!summary) return;
        var picked = [].slice.call(addWard.form.querySelectorAll('[data-loc]')).filter(function (g) { return !g.hidden; }).map(function (g) {
          var w = g.querySelector('select[data-ward]').value, s = g.querySelector('select[data-subcounty]').value;
          return w && w !== 'Not sure' ? { w: w, s: s } : null;
        }).filter(Boolean);
        summary.hidden = !picked.length;
        summary.innerHTML = '<p>Wards you have chosen (' + picked.length + ' of 3)</p><div class="chips">' + picked.map(function (x) {
          return '<span>' + esc(x.w) + ' <small>' + esc(x.s) + '</small></span>';
        }).join('') + '</div>';
      };
      addWard.form.addEventListener('change', function (e) { if (e.target.closest('[data-loc]')) showWards(); });
      addWard.addEventListener('click', function () { setTimeout(showWards, 0); });
      extras.forEach(function (x) { x.querySelector('[data-remove-ward]').addEventListener('click', function () { setTimeout(showWards, 0); }); });
      showWards();
    }
  }

  // ---------- Estate picker (Nairobi first): after the sub-county, pick your estate and the ward fills itself ----------
  if (window.CF_ESTATES && typeof KENYA_LOC !== 'undefined') {
    document.querySelectorAll('form[data-kind="request"], form[data-kind="join"], #hireForm').forEach(function (form) {
      var c = form.querySelector('select[name="county"]'), sc = form.querySelector('select[name="subcounty"]'), w = form.querySelector('select[name="ward"]');
      if (!c || !sc || !w) return;
      var wl = w.closest('label'), town = form.querySelector('input[name="town"]');
      var lab = document.createElement('label'); lab.className = 'est-pick'; lab.hidden = true;
      lab.innerHTML = '<span>Estate or area <small>(optional, fills the ward for you)</small></span><select autocomplete="off"></select>';
      wl.parentNode.insertBefore(lab, wl);
      var es = lab.querySelector('select');
      var refresh = function () {
        var list = CF_ESTATES.filter(function (e) { return e[1] === c.value && e[2] === sc.value; })
          .sort(function (a, b) { return a[0].localeCompare(b[0]); });
        lab.hidden = !list.length;
        es.innerHTML = '<option value="">Choose your estate…</option>' + list.map(function (e) { return '<option value="' + CF_ESTATES.indexOf(e) + '">' + tradeEsc(e[0]) + '</option>'; }).join('') +
          '<option value="other">My estate is not listed</option>';
      };
      c.addEventListener('change', function () { setTimeout(refresh, 0); });
      sc.addEventListener('change', function () { setTimeout(refresh, 0); });
      es.addEventListener('change', function () {
        var e = CF_ESTATES[Number(es.value)]; if (!e) return;
        w.disabled = false; w.value = e[3]; w.dispatchEvent(new Event('change', { bubbles: true }));
        if (town && form.getAttribute('data-kind') !== 'join' && !town.value.trim()) town.value = e[0];
      });
      w.addEventListener('change', function () {                    // if the ward is changed by hand, keep the estate only if it matches
        var e = CF_ESTATES[Number(es.value)]; if (e && e[3] !== w.value) es.value = '';
      });
      refresh();
    });
  }

  // ---------- Fundi sign-up: other areas (wards, whole sub-counties, whole county) ----------
  var apEl = document.querySelector('form[data-kind="join"] [data-area-picker]');
  if (apEl && window.KENYA_LOC) {
    var jf = apEl.closest('form');
    window._areaPicker = cfAreaPicker(apEl, { home: function () {
      return { county: jf.querySelector('select[name="county"]').value, sub: jf.querySelector('select[name="subcounty"]').value, ward: jf.querySelector('select[name="ward"]').value };
    } });
  }

  // ---------- Request form: choose a big category first, then only its trades show ----------
  var catBox = $('[data-catpick]'), tSel = catBox ? $(catBox.getAttribute('data-for') || 'select[data-trades="select"]') : null;
  if (catBox && tSel) {
    catBox.innerHTML = SUPER_CATS.map(function (c) {
      return '<button type="button" class="scat pick" data-cat="' + c[0] + '"><span class="scat-ico">' + c[1] + '</span><b>' + tradeEsc(c[2]) + '</b></button>';
    }).join('');
    var tradeWrap = tSel.closest('label');
    var isJoin = !!catBox.closest('form[data-kind="join"]');
    var projNote = document.createElement('div'); projNote.className = 'msg info proj-note'; projNote.style.display = 'none';
    projNote.innerHTML = isJoin
      ? '<b>🩺 Biomedical technicians register as a consultant or company.</b><br>Biomedical jobs come from hospitals, clinics and labs as projects. You send quotations (offers) using credits. You get verified with your professional certificate (e.g. diploma or degree in biomedical engineering); a KETRB or PPB licence adds an extra badge.' +
        '<br><a class="btn" style="margin-top:10px" href="business-join.html?cat=' + encodeURIComponent(BIO_CAT) + '">Register as a biomedical consultant / company</a>'
      : '<b>🩺 Biomedical equipment jobs are posted as projects.</b><br>Describe the equipment and the problem, and qualified biomedical technicians and companies send you quotations. You choose the one you want.' +
        '<br><a class="btn" style="margin-top:10px" href="post-project.html?cat=' + encodeURIComponent(BIO_CAT) + '&days=3">Post my biomedical job</a>';
    catBox.parentNode.insertBefore(projNote, catBox.nextSibling);
    // For project-only categories (biomedical), hide the rest of the request form: they post a project instead.
    var reqForm = catBox.closest('form'), catWrap = catBox.parentNode, firstFs = catWrap.closest('fieldset');
    var hideRest = function (on) {
      if (!reqForm || isJoin) return;
      var els = [], seen = false;
      Array.prototype.forEach.call(firstFs.children, function (el) { if (el === catWrap) { seen = true; return; } if (seen) els.push(el); });
      Array.prototype.forEach.call(reqForm.children, function (el) { if (el !== firstFs && el.type !== 'hidden') els.push(el); });
      els.forEach(function (el) { el.classList.toggle('bio-hide', !!on); });
    };
    var pickCat = function (id, keepTrade) {
      var c = SUPER_CATS.filter(function (x) { return x[0] === id; })[0];
      catBox.querySelectorAll('[data-cat]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-cat') === id); });
      projNote.style.display = c && c[5] === 'project' ? 'block' : 'none';
      hideRest(c && c[5] === 'project');
      if (c && c[5] === 'project') { if (tradeWrap) tradeWrap.hidden = true; tSel.value = ''; projNote.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
      Array.prototype.forEach.call(tSel.querySelectorAll('optgroup'), function (g) {
        var show = !c || !g.dataset.group || c[4].indexOf(g.dataset.group) >= 0;
        g.hidden = !show; Array.prototype.forEach.call(g.children, function (o) { o.disabled = !show; });
      });
      if (!keepTrade && tSel.selectedOptions[0] && tSel.selectedOptions[0].disabled) tSel.value = '';
      var avail = Array.prototype.filter.call(tSel.querySelectorAll('optgroup:not([hidden]) option'), function (o) { return o.value && o.dataset.id !== 'plan'; });
      if (avail.length === 1 && !keepTrade) { tSel.value = avail[0].value; tSel.dispatchEvent(new Event('change', { bubbles: true })); }
      var fold = document.querySelector('details.tfold[data-cat="' + id + '"]'); if (fold && !document.querySelector('details.tfold[open]')) fold.open = true;
      if (tradeWrap) tradeWrap.hidden = false;
    };
    catBox.addEventListener('click', function (e) { var b = e.target.closest('[data-cat]'); if (!b) return; pickCat(b.getAttribute('data-cat')); tSel.focus(); });
    var qcat = new URLSearchParams(location.search).get('cat'), qtrade = new URLSearchParams(location.search).get('trade');
    if (qtrade) { var tt = TRADES.filter(function (t) { return t[0] === qtrade; })[0]; if (tt) qcat = (SUPER_CATS.filter(function (c) { return c[4].indexOf(tt[4]) >= 0; })[0] || [])[0]; }
    if (qcat) pickCat(qcat, !!qtrade); else if (tradeWrap) tradeWrap.hidden = true;
  }

  // Pre-select the county from the link (request.html?county=Bomet), e.g. from the town pages
  var countyParam = new URLSearchParams(location.search).get('county');
  if (countyParam) setTimeout(function () {
    var cs = document.querySelector('form select[data-counties]');
    if (cs && !cs.value && [].some.call(cs.options, function (o) { return o.value === countyParam; })) { cs.value = countyParam; cs.dispatchEvent(new Event('change', { bubbles: true })); }
  }, 0);
  // Pre-select a trade from the link (request.html?trade=plumbing)
  var tradeParam = new URLSearchParams(location.search).get('trade');
  var tradeSel = $('select[data-trades="select"]');
  if (tradeParam && tradeSel) {
    Array.prototype.forEach.call(tradeSel.options, function (o) { if (o.dataset.id === tradeParam) tradeSel.value = o.value; });
  }

  // ---------- Fundi sign-up: main trade + up to 2 others ----------
  var mainSel = $('select[data-trades="main"]'), extraBox = $('[data-trades="chips"][data-max], [data-trades="chipsfold"][data-max]');
  if (mainSel && extraBox) {
    var maxX = Number(extraBox.getAttribute('data-max')) || 2;
    var syncX = function (changed) {
      extraBox.querySelectorAll('input[name="trades"]').forEach(function (c) {
        var isMain = c.value === mainSel.value; if (isMain) c.checked = false;
        c.disabled = isMain; c.parentNode.style.display = isMain ? 'none' : '';
      });
      var on = extraBox.querySelectorAll('input[name="trades"]:checked');
      if (on.length > maxX && changed) { changed.checked = false; alert('You can choose up to ' + maxX + ' other trades. You can ask to add more later from your dashboard.'); }
    };
    mainSel.addEventListener('change', function () { syncX(); });
    extraBox.addEventListener('change', function (e) { if (e.target.name === 'trades') syncX(e.target); });
  }

  // ---------- Coming from a business sign-up: pre-fill the fundi form ----------
  var joinForm = $('form[data-kind="join"]');
  if (joinForm && new URLSearchParams(location.search).get('from') === 'business') {
    var pf = cfTakePrefill();
    if (pf && pf.from === 'business') {
      ['name', 'phone', 'email', 'business'].forEach(function (k) { var el = joinForm.querySelector('[name="' + k + '"]'); if (el && pf[k]) el.value = pf[k]; });
      var cs = joinForm.querySelector('select[name="county"]'); if (cs && pf.county) { cs.value = pf.county; cs.dispatchEvent(new Event('change')); }
      var cats = pf.categories || [];
      var fit = TRADES.map(function (t) { return t[1]; }).filter(function (t) { return (TRADE_TO_CATS[t] || []).some(function (x) { return cats.indexOf(x) >= 0; }); });
      if (mainSel && fit[0]) { var mc = (SUPER_CATS.filter(function (c) { var t = TRADES.filter(function (x) { return x[1] === fit[0]; })[0]; return t && c[4].indexOf(t[4]) >= 0; })[0] || [])[0]; var cb = mc && document.querySelector('[data-catpick] [data-cat="' + mc + '"]'); if (cb) cb.click(); mainSel.value = fit[0]; mainSel.dispatchEvent(new Event('change')); }
      joinForm.querySelectorAll('input[name="trades"]').forEach(function (c) { if (fit.slice(1, 3).indexOf(c.value) >= 0) c.checked = true; });
      var fb = joinForm.querySelector('[data-trades="chipsfold"]'); if (fb && fb._countF) fb._countF();
      var nb = document.createElement('div'); nb.className = 'msg info'; nb.style.display = 'block';
      nb.innerHTML = 'We filled in your details from <b>' + tradeEsc(pf.business || 'your business') + '</b>. Check your trades, then add your wards and the rest.';
      joinForm.insertBefore(nb, joinForm.firstChild);
    }
  }

  // ---------- Partner organisation links (join.html?org=CODE, request.html?org=CODE) ----------
  var orgCode = (new URLSearchParams(location.search).get('org') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  document.querySelectorAll('form[data-kind]').forEach(function (form) {
    if (!orgCode) return;
    var h = document.createElement('input'); h.type = 'hidden'; h.name = 'org'; h.value = orgCode; form.appendChild(h);
    var via = $('#joinVia', form); if (via) { via.hidden = true; via.style.display = 'none'; }       // came through the organisation's own link
    var note = document.createElement('div'); note.className = 'msg info'; note.style.display = 'block';
    note.innerHTML = form.getAttribute('data-kind') === 'join'
      ? 'You are registering through partner organisation <b class="org-name">' + orgCode + '</b>. Your name, phone, trades and work area will also be shared with them.'
      : 'This request is part of the <b class="org-name">' + orgCode + '</b> programme.';
    form.insertBefore(note, form.firstChild);
    if (ITAFUNDI.ENDPOINT) {
      fetch(ITAFUNDI.ENDPOINT + '?action=partnername&code=' + encodeURIComponent(orgCode))
        .then(function (r) { return r.json(); })
        .then(function (res) { if (res.ok && res.name) note.querySelector('.org-name').textContent = res.name; })
        .catch(function () {});
    }
  });

  // ---------- Join: personally or through an organisation ----------
  var joinForm = document.querySelector('form[data-kind="join"]');
  if (joinForm && $('#joinVia', joinForm) && !orgCode) {
    var pick = $('#orgPick', joinForm), sel = $('select[name="org_pick"]', joinForm), other = $('#orgOtherWrap', joinForm);
    var loaded = false;
    var sync = function () {
      var isOrg = $('input[name="joined"]:checked', joinForm).value === 'org';
      pick.hidden = !isOrg; other.hidden = !(isOrg && sel.value === 'OTHER');
      if (isOrg && !loaded && ITAFUNDI.ENDPOINT) {
        loaded = true;
        fetch(ITAFUNDI.ENDPOINT + '?action=partners').then(function (r) { return r.json(); }).then(function (res) {
          (res.partners || []).forEach(function (p) {
            var o = document.createElement('option'); o.value = p.code; o.textContent = p.name; sel.insertBefore(o, sel.lastElementChild);
          });
        }).catch(function () {});
      }
    };
    joinForm.addEventListener('change', function (e) { if (e.target.name === 'joined' || e.target.name === 'org_pick') sync(); });
    joinForm.addEventListener('reset', function () { setTimeout(sync, 0); });
  }

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // ---------- Forms ----------
  function normalisePhone(raw) {
    var d = String(raw || '').replace(/\D/g, '');
    if (/^0[17]\d{8}$/.test(d)) d = '254' + d.slice(1);
    else if (/^[17]\d{8}$/.test(d)) d = '254' + d;
    return /^254[17]\d{8}$/.test(d) ? d : '';
  }

  function collect(form) {
    var data = {};
    new FormData(form).forEach(function (v, k) {
      if (data[k]) data[k] = [].concat(data[k], v); else data[k] = v;
    });
    if (data.maintrade !== undefined) {                            // fundi sign-up: main trade first, then up to 2 more
      var ex = [].concat(data.trades || []).filter(function (t) { return t && t !== data.maintrade; });
      data.trades = [data.maintrade].concat(ex).filter(Boolean);
      delete data.maintrade;
    }
    if (Array.isArray(data.trades)) data.trades = data.trades.join(', ');
    return data;
  }

  function asWhatsApp(kind, data) {
    var lines = [kind === 'request' ? 'Hi CallFundi, I need a fundi.' : kind === 'partner' ? 'Hi CallFundi, our organisation would like to become a partner.' : 'Hi CallFundi, I would like to join as a fundi.', ''];
    Object.keys(data).forEach(function (k) {
      if (k === 'consent' || k === 'website' || k === 'password' || k === 'password2') return;
      if (k === 'org') { lines.push('Partner: ' + data[k]); return; }
      if (k === 'joined') { lines.push('Joining: ' + (data[k] === 'personal' ? 'On my own' : 'Through an organisation')); return; }
      var label = form_labels[k] || k;
      if (data[k]) lines.push(label + ': ' + data[k]);
    });
    return 'https://wa.me/' + ITAFUNDI.WHATSAPP + '?text=' + encodeURIComponent(lines.join('\n'));
  }
  var form_labels = { name: 'Name', phone: 'Phone', county: 'County', subcounty: 'Sub-county', ward: 'Ward', ward2: 'Ward 2', ward3: 'Ward 3', town: 'Town/area', work: 'Type of work', trade: 'Fundi needed', urgency: 'When',
    details: 'Problem', place: 'Place', trades: 'Trades', experience: 'Experience', tools: 'Own tools',
    ref_name: 'Reference', ref_phone: 'Reference phone', about: 'About', business: 'Business / role', orgname: 'Organisation', org_other: 'Organisation', orgtype: 'Type', email: 'Email' };

  document.querySelectorAll('form[data-kind]').forEach(function (form) {
    var kind = form.getAttribute('data-kind');
    var msg = $('.msg', form.parentNode);
    var btn = $('button[type="submit"]', form);
    function show(type, html) { msg.className = 'msg ' + type; msg.innerHTML = html; msg.scrollIntoView({ behavior: 'smooth', block: 'center' }); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = collect(form);
      if (data.website) return; // spam trap
      data.phone = normalisePhone(data.phone) || '';
      if (!String(data.name || '').trim()) { show('err', 'Please enter your name.'); return; }
      if (!data.phone) { show('err', 'Please enter a valid Kenyan phone number: 10 digits starting with 07 or 01.'); return; }
      if (form.querySelector('select[data-counties]') && !data.county) { show('err', 'Please choose your county.'); return; }
      if (form.querySelector('select[data-subcounty]') && typeof KENYA_LOC !== 'undefined') {
        if (!data.subcounty) { show('err', 'Please choose your sub-county.'); return; }
        if (!data.ward) { show('err', 'Please choose your ward, or pick "Not sure".'); return; }
      }
      if (kind === 'join') {                                     // extra wards: complete, no repeats, 3 at most
        var seen = [data.county + '|' + data.subcounty + '|' + data.ward], list = [data.ward + ' (' + data.subcounty + ')'];
        for (var n = 2; n <= 3; n++) {
          var box = form.querySelector('.extra-ward[data-extra="' + n + '"]');
          if (box && !box.hidden) {
            if (!data['ward' + n]) { show('err', 'Please finish choosing ward ' + n + ', or remove it.'); return; }
            var key = data['county' + n] + '|' + data['subcounty' + n] + '|' + data['ward' + n];
            if (seen.indexOf(key) >= 0) { show('err', 'You chose the same ward twice. Please pick a different ward ' + n + '.'); return; }
            seen.push(key);
            data['ward' + n] = data['ward' + n] + ', ' + data['subcounty' + n] + ', ' + data['county' + n];
            list.push(data['ward' + n].split(', ')[0] + ' (' + data['subcounty' + n] + ')');
          } else delete data['ward' + n];
          delete data['county' + n]; delete data['subcounty' + n];
        }
        if (window._areaPicker) {
          var ap = window._areaPicker.get();
          if (ap.error) { show('err', ap.error); return; }
          data.extra = ap.list; list = list.concat(window._areaPicker.labels());
        }
        data.town = list.join('; ');                               // summary of areas for the Areas column
      }
      if (kind === 'request' && !String(data.town || '').trim()) { show('err', 'Please enter your village, estate or a landmark so the fundi can find you.'); return; }
      if (kind === 'join' && !data.trades) { show('err', 'Please choose your main trade.'); return; }
      if (kind === 'join' && String(data.trades).split(/,\s*/).length > 3) { show('err', 'Please choose your main trade and up to 2 other trades.'); return; }
      var basicPh = kind === 'join' && data.basic === 'yes';
      if (kind === 'join' && String(data.email || '').trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(data.email).trim())) { show('err', 'Please check your email address, or leave it empty.'); return; }
      if (kind === 'join') {
        if (basicPh) { delete data.password; delete data.password2; }
        else {
          if (String(data.password || '').length < 8) { show('err', 'Password must be at least 8 characters.'); return; }
          if (data.password !== data.password2) { show('err', 'The two passwords do not match.'); return; }
        }
        delete data.password2;
        if (!ITAFUNDI.ENDPOINT) { show('err', 'Sign-up is not available right now. Please contact us on WhatsApp.'); return; }
        if (orgCode) data.joined = 'link';
        else if (data.joined === 'org') {
          if (!data.org_pick) { show('err', 'Please choose your organisation, or pick "My organisation is not listed".'); return; }
          if (data.org_pick === 'OTHER') {
            if (!String(data.org_other || '').trim()) { show('err', 'Please type the name of your organisation.'); return; }
          } else { data.org = data.org_pick; delete data.org_other; }
        } else { delete data.org_other; }
        delete data.org_pick;
      }
      if (kind === 'partner' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email || '')) { show('err', 'Please enter a valid email address.'); return; }
      if (kind === 'partner' && !String(data.orgname || '').trim()) { show('err', 'Please enter your organisation name.'); return; }
      if (kind === 'partner' && String(data.password || '').length < 8) { show('err', 'Password must be at least 8 characters.'); return; }
      if (kind === 'partner' && data.password !== data.password2) { show('err', 'The two passwords do not match.'); return; }
      if (kind === 'partner') { delete data.password2; if (!ITAFUNDI.ENDPOINT) { show('err', 'Sign-up is not available right now. Please contact us on WhatsApp.'); return; } }
      data.kind = kind;

      if (!ITAFUNDI.ENDPOINT) { // no backend yet: send by WhatsApp
        window.open(asWhatsApp(kind, data), '_blank');
        show('info', 'WhatsApp has opened with your details. Please press <b>Send</b> so we receive them.');
        return;
      }
      btn.disabled = true; btn.textContent = 'Sending…';
      fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res.ok) throw new Error(res.error || 'error');
          form.reset();
          form.style.display = 'none';
          show('ok', kind === 'partner'
            ? '<b>Account created! Your reference is ' + res.id + '.</b><br>We will review it and email ' + (data.email || 'you') + ' once it is approved. Then <a href="partner.html">log in</a> with your email and password.'
            : kind === 'request'
            ? '<b>Request received! Your reference is ' + res.id + '.</b><br>We will WhatsApp or call you shortly with a fundi near you. ' +
              'If it is urgent, <a href="https://wa.me/' + ITAFUNDI.WHATSAPP + '?text=' + encodeURIComponent('Hi CallFundi, about my request ' + res.id) + '" target="_blank" rel="noopener">message us on WhatsApp</a>.'
            : '<b>✔ Account created! Your reference is ' + res.id + '.</b><br>We will check your details, usually within a day.' +
              '<p style="margin:10px 0 4px"><b>What to do next:</b> log in with your phone number and password to:</p><ul style="margin:0 0 8px;padding-left:20px">' +
              '<li>see when you are approved;</li><li>upload your <b>ID photo</b> to get the "✔ ID verified" badge;</li><li>upload <b>photos of your work</b> to get the "★ Skills verified" badge;</li><li>if you have one, upload a <b>certificate or licence</b> to get the "🎓 Certified" badge (optional).</li></ul>' +
              'Verified fundis are chosen more often by clients.<br><a class="btn" href="fundi.html" style="margin-top:10px">Log in to my account</a>' +
              '<div class="cross-invite">🏢 <b>Do you also have a registered business?</b> Register it too, and bid on bigger projects such as buildings, boreholes and solar for schools. We will fill in your details for you.' +
              '<br><a class="btn" href="business-join.html?from=fundi">Register my business too</a></div>');
          if (kind === 'join') cfSavePrefill({ from: 'fundi', name: data.name, phone: data.phone, email: data.email, county: data.county, business: data.business, trades: String(data.trades || '').split(/,\s*/).filter(Boolean) });
        })
        .catch(function (err) {
          btn.disabled = false; btn.textContent = btn.getAttribute('data-label');
          var m = err && err.message;
          if (m === 'Missing name or phone') m = 'Please enter your name and a valid phone number.';
          if (m && m !== 'error' && m !== 'Server error' && !/fetch|network|JSON/i.test(m)) { show('err', esc(m)); return; }
          show('err', 'We could not send your details. <a href="' + asWhatsApp(kind, data) + '" target="_blank" rel="noopener">Send them on WhatsApp instead</a>.');
        });
    });
    btn.setAttribute('data-label', btn.textContent);
  });

  // ---------- Install as an app (PWA) ----------
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
  // Phones only: show an "Install CallFundi" bar on every visit until the app is installed.
  // Android (Chrome, Edge, Samsung): one-tap install. iPhone (Safari): short "Share → Add to Home Screen" steps.
  // Closing the bar hides it until the next visit. Not shown inside the installed app, or on computers.
  var deferred = null, KEYX = 'cf-install-closed';
  var isPhone = /Android|iPhone|iPod/i.test(navigator.userAgent) || (window.matchMedia && matchMedia('(max-width: 760px) and (pointer: coarse)').matches);
  var isApp = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  var isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  function closedNow() { try { return !!sessionStorage.getItem(KEYX); } catch (err) { return false; } }
  // Not on sign-up and form pages, so it does not get in the way while people fill in their details.
  var formPage = /(^|\/)(join|business-join|partner-apply|request|post-project|approve|admin|receipt)\.html$/i.test(location.pathname);
  function installBar(tip, onInstall) {          // a small "Install app" chip at the bottom right; never blocks the page
    if (!isPhone || isApp || formPage || closedNow() || document.querySelector('.install')) return;
    var bar = document.createElement('div');
    bar.className = 'install show';
    bar.innerHTML = '<button type="button" class="install-go"><img src="logo.svg" alt=""> Install app</button><button type="button" class="install-x" aria-label="Close">&times;</button>' +
      (tip ? '<div class="install-tip" hidden>' + tip + '</div>' : '');
    document.body.appendChild(bar);
    var gone = function () { bar.remove(); };
    bar.querySelector('.install-go').addEventListener('click', function () {
      if (onInstall) return onInstall(gone);
      var t = bar.querySelector('.install-tip'); if (t) t.hidden = !t.hidden;
    });
    bar.querySelector('.install-x').addEventListener('click', function () { gone(); try { sessionStorage.setItem(KEYX, '1'); } catch (err) {} });
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    installBar('', function (gone) {
      deferred.prompt();
      deferred.userChoice.then(function (c) { if (c && c.outcome === 'accepted') gone(); deferred = null; }).catch(function () {});
    });
  });
  window.addEventListener('appinstalled', function () { var b = document.querySelector('.install'); if (b) b.remove(); });
  if (isIOS && !isApp) setTimeout(function () {
    installBar('To install CallFundi: tap <b>Share</b> <span aria-hidden="true">⬆️</span> at the bottom of Safari, then <b>Add to Home Screen</b>.');
  }, 2500);
})();

/* ---------- Where else a fundi takes jobs: extra wards, whole sub-counties, whole county ----------
   Used on fundi sign-up (join.html) and the fundi dashboard. Values:
   "Ward, Sub-county, County" · "ALL: Sub-county, County" · "ALL: County" */
var CF_AREA_MAX = { ward: 5, sub: 3, county: 1 };
function cfAreaPicker(el, opt) {
  opt = opt || {};
  var L = window.KENYA_LOC || {}, MAX = opt.max || { ward: 5, sub: 3, county: 1 }, rows = [];
  var e = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var op = function (items, prompt, val) { return '<option value="">' + prompt + '</option>' + items.map(function (x) { return '<option' + (x === val ? ' selected' : '') + '>' + e(x) + '</option>'; }).join(''); };
  var TITLE = { ward: '📍 Another ward', sub: '🗺️ A whole sub-county', county: '🇰🇪 A whole county' };
  el.innerHTML = '<div class="ap-rows"></div><div class="ap-add">' +
    '<button type="button" class="btn sm ghost" data-add="ward">+ Add a ward</button>' +
    '<button type="button" class="btn sm ghost" data-add="sub">+ Add a whole sub-county</button>' +
    '<button type="button" class="btn sm ghost" data-add="county">+ Whole county</button></div><p class="hint ap-count"></p>';
  var box = el.querySelector('.ap-rows');
  function home() { return opt.home ? opt.home() : {}; }
  function count() { var n = { ward: 0, sub: 0, county: 0 }; rows.forEach(function (r) { n[r.type]++; }); return n; }
  function sync() {
    var n = count();
    el.querySelectorAll('[data-add]').forEach(function (b) { var t = b.getAttribute('data-add'); b.style.display = n[t] >= MAX[t] ? 'none' : ''; });
    el.querySelector('.ap-count').textContent = 'Wards: ' + n.ward + ' of ' + MAX.ward + ' · Whole sub-counties: ' + n.sub + ' of ' + MAX.sub + ' · Whole county: ' + n.county + ' of ' + MAX.county;
    if (opt.onChange) opt.onChange();
  }
  function add(type, val) {
    var p = String(val || '').replace(/^ALL:\s*/i, '').split(/,\s*/), h = home();
    var c = type === 'ward' ? p[2] : type === 'sub' ? p[1] : p[0], s = type === 'ward' ? p[1] : type === 'sub' ? p[0] : '', w = type === 'ward' ? p[0] : '';
    if (!val) { c = h.county || ''; s = type === 'county' ? '' : (h.sub || ''); }
    var d = document.createElement('div'); d.className = 'ap-row extra-ward'; d.setAttribute('data-type', type);
    d.innerHTML = '<div class="h"><span>' + TITLE[type] + '</span><button type="button" class="link-btn" data-remove>Remove</button></div>' +
      '<label><span>County</span><select data-c>' + op(Object.keys(L), 'Choose county', c) + '</select></label>' +
      (type !== 'county' ? '<label><span>Sub-county</span><select data-s>' + op(c ? Object.keys(L[c] || {}) : [], c ? 'Choose sub-county' : 'Choose county first', s) + '</select></label>' : '') +
      (type === 'ward' ? '<label><span>Ward</span><select data-w>' + op(c && s ? ((L[c] || {})[s] || []) : [], s ? 'Choose ward' : 'Choose sub-county first', w) + '</select></label>' : '');
    box.appendChild(d);
    var r = { type: type, el: d }; rows.push(r);
    var cs = d.querySelector('[data-c]'), ss = d.querySelector('[data-s]'), ws = d.querySelector('[data-w]');
    cs.addEventListener('change', function () {
      if (ss) ss.innerHTML = op(Object.keys(L[cs.value] || {}), cs.value ? 'Choose sub-county' : 'Choose county first', '');
      if (ws) ws.innerHTML = op([], 'Choose sub-county first', ''); sync();
    });
    if (ss) ss.addEventListener('change', function () { if (ws) ws.innerHTML = op(((L[cs.value] || {})[ss.value]) || [], ss.value ? 'Choose ward' : 'Choose sub-county first', ''); sync(); });
    if (ws) ws.addEventListener('change', sync);
    d.querySelector('[data-remove]').addEventListener('click', function () { rows.splice(rows.indexOf(r), 1); d.remove(); sync(); });
    if (!val) { d.classList.add('flash'); d.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    sync();
  }
  el.querySelectorAll('[data-add]').forEach(function (b) { b.addEventListener('click', function () { add(b.getAttribute('data-add')); }); });
  (opt.list || []).forEach(function (v) { var t = /^ALL:/i.test(v) ? (String(v).split(',').length === 2 ? 'sub' : 'county') : 'ward'; add(t, v); });
  sync();
  return {
    get: function () {
      var out = [], keys = [], h = home(), homeKey = [h.ward, h.sub, h.county].join(', '), err = '';
      rows.forEach(function (r) {
        var c = r.el.querySelector('[data-c]').value, s = (r.el.querySelector('[data-s]') || {}).value || '', w = (r.el.querySelector('[data-w]') || {}).value || '';
        if (!c || (r.type !== 'county' && !s) || (r.type === 'ward' && !w)) { err = 'Please finish choosing each extra area, or tap Remove.'; return; }
        var v = r.type === 'ward' ? [w, s, c].join(', ') : r.type === 'sub' ? 'ALL: ' + s + ', ' + c : 'ALL: ' + c;
        if (v === homeKey) { err = 'One of your extra wards is the same as your home ward. Please change or remove it.'; return; }
        if (keys.indexOf(v) >= 0) { err = 'You chose the same area twice. Please change or remove one.'; return; }
        keys.push(v); out.push(v);
      });
      return { list: out, error: err };
    },
    labels: function () { return this.get().list.map(function (v) { var p = v.replace(/^ALL:\s*/, '').split(', '); return /^ALL:/.test(v) ? 'all of ' + p[0] + (p.length === 2 ? ' sub-county' : ' county') : p[0] + ' (' + p[1] + ')'; }); }
  };
}

/* ---------- Required fields: when a form is sent with something missing, mark each missing field in red ---------- */
(function () {
  function shown(el) { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); }
  function box(el) { return el.closest('.consent') || el.closest('label') || el.parentElement; }
  function mark(el, list, direct) {
    var b = direct ? el : box(el);
    if (b && /^(FIELDSET|FORM)$/.test(b.tagName)) b = el;          // never mark a whole section
    if (b && list.indexOf(b) < 0) { b.classList.add('needs'); list.push(b); }
  }
  window.cfCheckRequired = function (form) {
    form.querySelectorAll('.needs').forEach(function (x) { x.classList.remove('needs'); });
    var bad = [], radios = {};
    form.querySelectorAll('input[required], select[required], textarea[required]').forEach(function (el) {
      if (el.disabled && !(el.tagName === 'SELECT' && el.closest('[data-loc]'))) return;
      if (el.type === 'radio') { radios[el.name] = radios[el.name] || el; return; }
      var empty = el.type === 'checkbox' ? !el.checked : !String(el.value || '').trim();
      if (!empty) return;
      if (!shown(el)) {                                         // a hidden list: mark what the person has to do first
        var cp = el.tagName === 'SELECT' && form.querySelector('[data-catpick]');
        if (cp && shown(cp)) mark(cp.parentElement, bad, true);
        return;
      }
      mark(el, bad);
    });
    Object.keys(radios).forEach(function (n) { if (!form.querySelector('input[name="' + n + '"]:checked')) mark(radios[n].closest('[data-required-group]') || box(radios[n]), bad, true); });
    form.querySelectorAll('[data-required-group]').forEach(function (g) {
      if (shown(g) && !g.querySelector('input:checked') && g.querySelector('input')) { g.classList.add('needs'); if (bad.indexOf(g) < 0) bad.push(g); }
    });
    if (bad.length) setTimeout(function () {
      bad.sort(function (a, b) { return a.compareDocumentPosition(b) & 2 ? 1 : -1; });
      bad[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      var f = bad[0].querySelector('input:not([type=hidden]),select,textarea'); if (f && f.focus) try { f.focus({ preventScroll: true }); } catch (e) {}
    }, 80);
    return bad.length;
  };
  document.addEventListener('submit', function (e) { var f = e.target; if (f && f.tagName === 'FORM' && f.hasAttribute('novalidate')) cfCheckRequired(f); }, true);
  var clear = function (e) { var n = e.target.closest && e.target.closest('.needs'); if (n) n.classList.remove('needs'); };
  document.addEventListener('input', clear, true); document.addEventListener('change', clear, true);
  document.addEventListener('click', function (e) { var n = e.target.closest && e.target.closest('[data-catpick]'); if (n && n.parentElement.classList.contains('needs')) n.parentElement.classList.remove('needs'); }, true);
})();


/* ---------- Dashboard card: "🚜 Equipment for hire" ----------
   Businesses tick the Equipment hire categories they supply: requests in those categories show on their projects list,
   they get alerts, and they send offers with credits. Fundis are invited to open a business account to bid. */
function cfEquipCard(el, data, who, session, api) {
  if (!el || !data) return;
  var e = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  el.hidden = false;
  if (who === 'f') {
    el.innerHTML = '<h2 style="margin-top:0">🚜 Have equipment for hire?</h2>' +
      '<p class="note" style="margin:-4px 0 10px">Clients post equipment they need, such as concrete mixers, generators, water pumps, tractors or trucks. Owners send offers with their price using bid credits. ' +
      'To send offers, open a free contractor / equipment owner account. We fill in your details for you.</p>' +
      '<a class="btn sm" id="eqBiz" href="business-join.html?cat=equip&from=fundi">Open an equipment owner account</a>';
    var f = data; el.querySelector('#eqBiz').addEventListener('click', function () {
      if (window.cfSavePrefill) cfSavePrefill({ from: 'fundi', name: f.name, phone: String(f.phone || '').replace(/^254/, '0'), email: f.email, county: f.county, business: f.business, trades: String(f.trades || '').split(/,\s*/) });
    });
    return;
  }
  var eq = data.equip || { cats: [], about: '' }, cats = data.equipCats || [];
  el.innerHTML = '<h2 style="margin-top:0">🚜 Equipment requests</h2>' +
    '<p class="note" style="margin:-4px 0 10px">Some clients post a request instead of picking from the list. Tick the equipment you hire out: those requests show under <b>Projects</b> below, you get an email alert, and you send offers with your price using bid credits.</p>' +
    '<div class="eq-chips">' + cats.map(function (c) { return '<label><input type="checkbox" value="' + e(c) + '"' + (eq.cats.indexOf(c) >= 0 ? ' checked' : '') + '> ' + e(c) + '</label>'; }).join('') + '</div>' +
    '<label style="display:block">What you have<textarea class="eq-about" rows="2" maxlength="300" style="width:100%;padding:8px;border:1.5px solid #d6d0c9;border-radius:10px;font:inherit" placeholder="e.g. 1-bag concrete mixer, 7 kVA generator, with or without operator">' + e(eq.about) + '</textarea></label>' +
    '<button type="button" class="btn sm eq-save" style="margin-top:6px">Save</button><div class="msg eq-msg"></div>';
  var msg = el.querySelector('.eq-msg');
  el.querySelector('.eq-save').addEventListener('click', function () {
    var b = this, sel = [].slice.call(el.querySelectorAll('.eq-chips input:checked')).map(function (x) { return x.value; });
    b.disabled = true; msg.className = 'msg eq-msg info'; msg.style.display = 'block'; msg.textContent = 'Saving…';
    api({ kind: 'equipsave', who: who, session: session, cats: sel, about: el.querySelector('.eq-about').value }).then(function (r) {
      b.disabled = false;
      if (!r.ok) { msg.className = 'msg eq-msg err'; msg.textContent = r.error || 'Could not save.'; return; }
      msg.className = 'msg eq-msg ok'; msg.textContent = sel.length ? '✔ Saved. Equipment requests for these will show in your projects, and we will email you.' : '✔ Saved.';
      data.equip = r.equip; if (window.cfReloadDash) setTimeout(window.cfReloadDash, 1200);
    }).catch(function () { b.disabled = false; msg.className = 'msg eq-msg err'; msg.textContent = 'Could not connect. Please try again.'; });
  });
}

/* ---------- M-Pesa credit top-up box (businesses; fundis with who = 'f' for equipment hire) ---------- */
window.cfTopup = function (box, session, packs, phone, onDone, who) {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var money = function (n) { return 'KES ' + Number(n || 0).toLocaleString('en-KE'); };
  var api = function (b) { return fetch(ITAFUNDI.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) }).then(function (r) { return r.json(); }); };
  var get = function (q) { return fetch(ITAFUNDI.ENDPOINT + '?' + q).then(function (r) { return r.json(); }); };
  box.innerHTML = '<div class="topup"><p style="margin:0 0 4px"><b>Add credits to your wallet by M-Pesa</b></p><p class="hint" style="margin:0 0 8px">' +
    (who === 'f' ? 'Credits are used only when you accept a client who picked your equipment.' : 'Credits are for sending offers and accepting equipment hire clients.') + ' They cannot be cashed out.</p><div class="packs">' + (packs || []).map(function (k, i) {
    return '<label class="pack"><input type="radio" name="tuPack" value="' + esc(k.id) + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + k.credits + ' credits</b><small>' + money(k.price) + '</small></span></label>';
  }).join('') + '</div><label style="display:block;margin:10px 0">M-Pesa number<input class="tuPhone" type="tel" inputmode="tel" value="' + esc(phone || '') + '" style="width:100%;padding:10px;border:1.5px solid #d6d0c9;border-radius:10px;font:inherit"></label>' +
    '<button type="button" class="btn tuGo" style="width:100%">Pay with M-Pesa</button><div class="msg tuMsg" style="margin-top:10px"></div></div>';
  var m = box.querySelector('.tuMsg'), go = box.querySelector('.tuGo');
  function say(t, h) { m.className = 'msg tuMsg ' + t; m.innerHTML = h; m.style.display = 'block'; }
  go.addEventListener('click', function () {
    var pk = box.querySelector('input[name=tuPack]:checked'); go.disabled = true; say('info', 'Sending the M-Pesa prompt…');
    api({ kind: 'topup', who: who || 'b', session: session, pack: pk ? pk.value : '', payphone: box.querySelector('.tuPhone').value }).then(function (r) {
      if (!r.ok && r.manual) { go.disabled = false; m.className = 'msg tuMsg'; m.style.display = 'block'; m.innerHTML = cfManualPayHtml(r.manual); return; }
      if (!r.ok) { go.disabled = false; return say('err', esc(r.error)); }
      if (r.mode !== 'live') { say('ok', 'Practice mode: ' + r.credits + ' credits added to your wallet.'); return onDone && onDone(); }
      say('info', '📱 Check your phone and enter your M-Pesa PIN to pay ' + money(r.price) + '. Waiting for payment…');
      var tries = 0, t = setInterval(function () {
        tries++;
        get('action=topupstatus&who=' + (who || 'b') + '&session=' + encodeURIComponent(session) + '&ref=' + encodeURIComponent(r.ref)).then(function (x) {
          if (x.pay === 'PAID') { clearInterval(t); say('ok', '✔ Paid. ' + r.credits + ' credits added to your wallet. Your wallet now has ' + x.credits + ' credits.'); onDone && onDone(x.credits); }
          else if (x.pay === 'FAILED' || tries > 24) { clearInterval(t); go.disabled = false; say('err', x.pay === 'FAILED' ? 'The payment was not completed. Please try again.' : 'We have not received the payment yet. If you paid, your credits will show in a few minutes.'); }
        });
      }, 5000);
    }).catch(function () { go.disabled = false; say('err', 'Could not connect. Please try again.'); });
  });
};

/* ---------- Dashboard card: "🚜 My equipment for hire" (fundis and businesses) ----------
   Owners list what they hire out. Clients pick one or more owners on hire.html. The owner accepts (credits used, the
   client's contacts shown) or declines (free). */
function cfHireCard(el, hire, who, session, api, home) {
  if (!el || !hire) return;
  var e = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var money = function (n) { return 'KES ' + Number(n || 0).toLocaleString('en-KE'); };
  var EQ = window.CF_EQUIP || [], LOC = window.KENYA_LOC || {};
  var ST = { PENDING: 'Waiting for approval', LIVE: 'Live', PAUSED: 'Paused', REJECTED: 'Needs changes' };
  var COST = hire.costs || { Light: 2, Medium: 5, Heavy: 10 };
  home = home || {};
  el.hidden = false;
  function say(t, h) { var m = el.querySelector('.hw-msg'); m.className = 'msg hw-msg ' + t; m.innerHTML = h; m.style.display = h ? 'block' : 'none'; if (h && t !== 'info') m.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  function pickHtml(p) {
    var h = '<div class="hw-pick st-' + e(p.status.toLowerCase()) + '"><div class="hw-top"><b>' + e(p.item) + '</b><span class="hw-st">' +
      ({ PICKED: '🔔 New: a client picked you', ACCEPTED: '✔ Accepted', DECLINED: 'Declined', EXPIRED: 'Expired' }[p.status] || e(p.status)) + '</span></div>' +
      '<div class="hw-meta">📍 ' + e(p.area) + ' · 📅 From ' + e(p.start) + ', ' + p.days + ' day' + (p.days > 1 ? 's' : '') + ' · 👤 ' + e(p.client) + (p.ctype ? ' (' + e(p.ctype) + ')' : '') + '</div>' +
      (p.note ? '<div class="hw-note">“' + e(p.note) + '”</div>' : '');
    if (p.status === 'PICKED') h += '<div class="hw-btns"><button type="button" class="btn sm hw-acc" data-ref="' + e(p.ref) + '" data-cost="' + p.cost + '">Accept (uses ' + p.cost + ' credits)</button>' +
      '<button type="button" class="btn sm ghost hw-dec" data-ref="' + e(p.ref) + '">Decline (free)</button></div><small class="hint">Answer by ' + e(p.expires) + '. The client may have picked other owners too.</small>';
    if (p.status === 'ACCEPTED') h += '<div class="hw-contact">📞 <a href="tel:' + e(p.phone) + '">' + e(p.phone) + '</a>' + (p.email ? ' · ✉️ <a href="mailto:' + e(p.email) + '">' + e(p.email) + '</a>' : '') +
      (p.site ? ' · 📌 ' + e(p.site) : '') + '<br><small>Call them to agree the price, dates, delivery, deposit and return.</small></div>';
    return h + '</div>';
  }
  function lsHtml(l) {
    return '<div class="hw-ls">' + (l.photo ? '<img src="' + e(l.photo) + '" alt="">' : '<span class="hw-ico">🚜</span>') + '<div class="hw-ls-body"><div class="hw-top"><b>' + e(l.item) + '</b><span class="hw-chip c-' + e(l.status.toLowerCase()) + '">' + e(ST[l.status] || l.status) + '</span></div>' +
      '<div class="hw-meta">' + money(l.price) + ' per ' + e(l.per) + ' · ' + e(l.operator) + ' · 📍 ' + e([l.ward, l.subcounty, l.county].filter(Boolean).join(', ')) + '</div>' +
      '<div class="hw-meta">' + e(l.size) + ': accepting a client uses ' + l.cost + ' credits</div>' +
      '<div class="hw-btns"><button type="button" class="btn sm ghost hw-edit" data-ref="' + e(l.ref) + '">Edit</button>' +
      (l.status === 'LIVE' ? '<button type="button" class="btn sm ghost hw-st-btn" data-act="pause" data-ref="' + e(l.ref) + '">Pause</button>' : '') +
      (l.status === 'PAUSED' ? '<button type="button" class="btn sm ghost hw-st-btn" data-act="resume" data-ref="' + e(l.ref) + '">Show again</button>' : '') +
      '<button type="button" class="btn sm ghost hw-st-btn" data-act="remove" data-ref="' + e(l.ref) + '">Remove</button></div></div></div>';
  }
  function render() {
    var nNew = hire.picks.filter(function (p) { return p.status === 'PICKED'; }).length;
    el.innerHTML = '<h2 style="margin-top:0">🚜 My equipment for hire' + (nNew ? ' <span class="hw-new">' + nNew + ' new</span>' : '') + '</h2>' +
      '<p class="note" style="margin:-4px 0 10px">List the equipment you hire out, such as a concrete mixer, generator or tractor. Clients see it under <a href="hire.html">Hire equipment</a> and can pick you. ' +
      'You only use credits when you <b>accept</b> a client: ' + COST.Light + ' for light, ' + COST.Medium + ' for medium and ' + COST.Heavy + ' for heavy equipment. Declining is free.</p>' +
      '<div class="hw-wallet"><span>Wallet: <b class="hw-bal">' + hire.credits + '</b> credits</span>' +
      (who === 'f' ? '<button type="button" class="btn sm ghost hw-top-btn">Top up</button>' : '<small>Same wallet as your offers. Top up above.</small>') + '</div><div class="hw-topbox"></div>' +
      (hire.picks.length ? '<h3 class="hw-h">Clients who picked you</h3>' + hire.picks.map(pickHtml).join('') : '') +
      '<h3 class="hw-h">My listings</h3>' + (hire.listings.length ? hire.listings.map(lsHtml).join('') : '<p class="hint">You have not listed any equipment yet.</p>') +
      '<button type="button" class="btn sm hw-add">+ Add equipment</button><div class="hw-form"></div><div class="msg hw-msg"></div>';
  }
  function update(h) { if (h) hire = h; render(); }
  function form(l) {
    l = l || {};
    var box = el.querySelector('.hw-form'), known = EQ.some(function (g) { return g[2].some(function (x) { return x[0] === l.item; }); });
    var cat = l.cat || '', loc = { county: l.county || home.county || '', sub: l.subcounty || home.subcounty || '', ward: l.ward || (l.ref ? '' : home.ward || '') };
    box.innerHTML = '<div class="hw-f"><h3 class="hw-h" style="margin-top:0">' + (l.ref ? 'Edit ' + e(l.item) : 'Add equipment') + '</h3>' +
      '<label>Type of equipment<select class="f-cat"><option value="">Choose…</option>' + EQ.map(function (g) { return '<option' + (g[0] === cat ? ' selected' : '') + '>' + e(g[0]) + '</option>'; }).join('') + '</select></label>' +
      '<label class="f-item-w" hidden>Equipment<select class="f-item"></select></label>' +
      '<label class="f-other-w" hidden>Describe it<input class="f-other" maxlength="60" placeholder="e.g. Plate compactor" value="' + (l.ref && !known ? e(l.item) : '') + '"></label>' +
      '<div class="hw-row"><label>Hire price (KES)<input class="f-price" type="number" inputmode="numeric" min="50" value="' + (l.price || '') + '" placeholder="e.g. 2500"></label>' +
      '<label>Per<select class="f-per">' + ['day', 'hour', 'week', 'trip', 'job'].map(function (x) { return '<option' + (x === (l.per || 'day') ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label></div>' +
      '<label>Operator<select class="f-op">' + ['With operator', 'Without operator', 'Either'].map(function (x) { return '<option' + (x === (l.operator || 'Either') ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label>' +
      '<div class="hw-row"><label>County (where it is)<select class="f-county"><option value="">Choose…</option>' + Object.keys(LOC).map(function (c) { return '<option' + (c === loc.county ? ' selected' : '') + '>' + e(c) + '</option>'; }).join('') + '</select></label>' +
      '<label>Sub-county<select class="f-sub"></select></label><label>Ward (optional)<select class="f-ward"></select></label></div>' +
      '<label>Details<textarea class="f-det" rows="2" maxlength="400" placeholder="Size or capacity, condition, delivery, fuel, deposit…">' + e(l.details || '') + '</textarea></label>' +
      '<label>Photo (optional but clients trust listings with a photo)<input class="f-photo" type="file" accept="image/*"></label>' +
      (l.photo ? '<img class="f-prev" src="' + e(l.photo) + '" alt="">' : '<img class="f-prev" hidden alt="">') +
      '<p class="hint" style="margin:6px 0">' + (l.ref ? 'Price and details changes show at once. If you change the equipment type, we check it again.' : 'We check new listings before they go live, usually within a few hours.') + '</p>' +
      '<div class="hw-btns"><button type="button" class="btn sm f-save">' + (l.ref ? 'Save changes' : 'Send for approval') + '</button><button type="button" class="btn sm ghost f-cancel">Cancel</button></div></div>';
    var q = function (c) { return box.querySelector(c); }, photo;
    var fillItems = function () {
      var g = EQ.filter(function (x) { return x[0] === q('.f-cat').value; })[0];
      q('.f-item-w').hidden = !g;
      if (g) q('.f-item').innerHTML = '<option value="">Choose…</option>' + g[2].map(function (x) { return '<option value="' + e(x[0]) + '"' + (x[0] === l.item ? ' selected' : '') + '>' + e(x[0]) + ' (' + e(x[1]) + ')</option>'; }).join('') +
        '<option value="other"' + (l.ref && !known && g[0] === l.cat ? ' selected' : '') + '>Something else</option>';
      q('.f-other-w').hidden = q('.f-item').value !== 'other';
    };
    var fillSub = function (keep) {
      var subs = Object.keys(LOC[q('.f-county').value] || {});
      q('.f-sub').innerHTML = '<option value="">Choose…</option>' + subs.map(function (s) { return '<option' + (keep && s === loc.sub ? ' selected' : '') + '>' + e(s) + '</option>'; }).join('');
      fillWard(keep);
    };
    var fillWard = function (keep) {
      var w = ((LOC[q('.f-county').value] || {})[q('.f-sub').value]) || [];
      q('.f-ward').innerHTML = '<option value="">Any / not sure</option>' + w.map(function (s) { return '<option' + (keep && s === loc.ward ? ' selected' : '') + '>' + e(s) + '</option>'; }).join('');
    };
    fillItems(); fillSub(true);
    q('.f-cat').onchange = function () { l.item = ''; fillItems(); };
    q('.f-item').onchange = function () { q('.f-other-w').hidden = this.value !== 'other'; };
    q('.f-county').onchange = function () { fillSub(false); };
    q('.f-sub').onchange = function () { fillWard(false); };
    q('.f-photo').onchange = function () {
      var file = this.files && this.files[0]; if (!file) return;
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var out = '', size = 360, qual = 0.7;
        while (true) {
          var s = Math.min(1, size / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          out = c.toDataURL('image/jpeg', qual);
          if (out.length < 38000 || size < 160) break;
          qual = Math.max(0.4, qual - 0.1); if (qual === 0.4) size -= 60;
        }
        URL.revokeObjectURL(url); photo = out; q('.f-prev').src = out; q('.f-prev').hidden = false;
      };
      img.src = url;
    };
    q('.f-cancel').onclick = function () { box.innerHTML = ''; };
    q('.f-save').onclick = function () {
      var b = this, d = { kind: 'lsave', who: who, session: session, ref: l.ref || '', category: q('.f-cat').value, item: q('.f-item').value, other: q('.f-other').value,
        price: q('.f-price').value, per: q('.f-per').value, operator: q('.f-op').value, county: q('.f-county').value, subcounty: q('.f-sub').value, ward: q('.f-ward').value, details: q('.f-det').value };
      if (photo) d.photo = photo;
      if (!d.category) return say('err', 'Please choose the type of equipment.');
      if (!d.item || (d.item === 'other' && d.other.trim().length < 3)) return say('err', 'Please choose or describe the equipment.');
      if (!(Number(d.price) >= 50)) return say('err', 'Please enter your hire price in KES.');
      if (!d.county || !d.subcounty) return say('err', 'Please choose the county and sub-county where the equipment is.');
      b.disabled = true; say('info', 'Saving…');
      api(d).then(function (r) {
        b.disabled = false;
        if (!r.ok) return say('err', e(r.error || 'Could not save.'));
        update(r.hire);
        say('ok', r.edited ? (r.pending ? '✔ Saved. We will check the change before it shows again.' : '✔ Saved.') : '✔ Sent. We will check it and put it live, usually within a few hours. We will email you.');
      }).catch(function () { b.disabled = false; say('err', 'Could not connect. Please try again.'); });
    };
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if (el._hwClick) el.removeEventListener('click', el._hwClick);
  el.addEventListener('click', el._hwClick = function (ev) {
    var t = ev.target.closest && ev.target.closest('button'); if (!t || !el.contains(t)) return;
    if (t.classList.contains('hw-add')) return form();
    if (t.classList.contains('hw-edit')) return form(hire.listings.filter(function (x) { return x.ref === t.dataset.ref; })[0]);
    if (t.classList.contains('hw-top-btn')) {
      var tb = el.querySelector('.hw-topbox');
      if (tb.innerHTML) { tb.innerHTML = ''; return; }
      return window.cfTopup(tb, session, hire.packs, home.phone || '', function (bal) {
        if (bal != null) { hire.credits = bal; el.querySelector('.hw-bal').textContent = bal; } else if (window.cfReloadDash) setTimeout(window.cfReloadDash, 800);
      }, 'f');
    }
    if (t.classList.contains('hw-st-btn')) {
      var act = t.dataset.act;
      var go = function () {
        t.disabled = true;
        api({ kind: 'lstatus', who: who, session: session, ref: t.dataset.ref, act: act }).then(function (r) {
          t.disabled = false; if (!r.ok) return say('err', e(r.error)); update(r.hire); say('ok', act === 'remove' ? '✔ Removed.' : act === 'pause' ? '✔ Paused. Clients will not see it until you show it again.' : '✔ Clients can see it again.');
        }).catch(function () { t.disabled = false; say('err', 'Could not connect. Please try again.'); });
      };
      if (act !== 'remove') return go();
      var c = t.parentNode.querySelector('.hw-sure');
      if (c) return go();
      t.insertAdjacentHTML('afterend', '<span class="hw-sure">Tap Remove again to confirm</span>'); return;
    }
    if (t.classList.contains('hw-dec') || t.classList.contains('hw-acc')) {
      var accept = t.classList.contains('hw-acc'), ref = t.dataset.ref;
      var send = function () {
        t.disabled = true; say('info', accept ? 'Accepting…' : 'Sending…');
        api({ kind: 'hireans', who: who, session: session, ref: ref, act: accept ? 'accept' : 'decline' }).then(function (r) {
          t.disabled = false;
          if (r.hire) update(r.hire);
          if (!r.ok) {
            say('err', e(r.error) + (r.need && who === 'f' ? ' <button type="button" class="btn sm hw-top-btn">Top up now</button>' : ''));
            return;
          }
          say('ok', r.accepted ? '✔ Accepted. Call ' + e(r.client.name) + ' on <a href="tel:' + e(r.client.phone) + '">' + e(r.client.phone) + '</a>. We have sent them your number too.' : '✔ Declined. We have told the client.');
        }).catch(function () { t.disabled = false; say('err', 'Could not connect. Please try again.'); });
      };
      if (!accept) return send();
      if (Number(t.dataset.cost) > hire.credits) return say('err', 'Accepting uses ' + t.dataset.cost + ' credits. Your wallet has ' + hire.credits + '. ' +
        (who === 'f' ? '<button type="button" class="btn sm hw-top-btn">Top up now</button>' : 'Please top up your wallet above.'));
      return (window.cfSafetyDialog ? cfSafetyDialog('<p>Accepting uses <b>' + t.dataset.cost + ' credits</b> from your wallet and shows you the client’s phone number.</p>', 'pro') : Promise.resolve(true)).then(function (ok) { if (ok) send(); });
    }
  });
  render();
}

/* ---------- Paybill instructions, shown only when the M-Pesa prompt could not be sent ---------- */
function cfManualPayHtml(m) {
  if (!m) return '';
  var e = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  return '<div class="manual-pay"><b>⚠️ The M-Pesa prompt is not working right now. Please pay by Paybill instead:</b>' +
    '<ol><li>Go to <b>M-Pesa → Lipa na M-Pesa → Pay Bill</b></li>' +
    '<li>Business number: <b class="mp-big">' + e(m.paybill) + '</b></li>' +
    (m.account ? '<li>Account number: <b class="mp-big">' + e(m.account) + '</b></li>' : '') +
    '<li>Amount: <b class="mp-big">KES ' + Number(m.amount).toLocaleString('en-KE') + '</b></li>' +
    '<li>Send us the M-Pesa message on WhatsApp, with your reference <b>' + e(m.ref) + '</b></li></ol>' +
    '<a class="btn" href="' + e(m.whatsapp) + '" target="_blank" rel="noopener" style="background:#25D366;border-color:#25D366;width:100%;box-sizing:border-box;text-align:center">Send the M-Pesa message on WhatsApp</a>' +
    '<p class="hint" style="margin:8px 0 0">We confirm payments by hand, usually within a few hours. ' + (/lead/.test(m.what) ? 'We will then unlock the client\'s phone number for you.' : 'We will then add your ' + e(m.what) + ' and email you a receipt.') + '</p></div>';
}
