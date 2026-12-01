/**
 * ItaFundi — Google Apps Script backend (v2: partner organisations)
 * -----------------------------------------------------------------
 * Tabs in this Google Sheet:
 *   Requests  — one row per customer request
 *   Fundis    — one row per fundi registration
 *   Partners  — organisations that onboard fundis and view a dashboard
 *
 * Partner organisations see ONLY: their own fundis, and jobs done by their
 * fundis (or requested through their programme link). Customer names, phones
 * and towns/landmarks are NEVER sent to partners.
 *
 * Optional Script Property: NOTIFY_EMAIL (gets an alert for every new form)
 *
 * After pasting this code: run upgradeToV4 once, then
 * Deploy → Manage deployments → ✏️ → Version: New version → Deploy.
 */

var REQ_SHEET = 'Requests', FUNDI_SHEET = 'Fundis', PARTNER_SHEET = 'Partners';
var REQ_HEADERS = ['Time', 'Ref', 'Name', 'Phone', 'County', 'Town / area', 'Fundi needed', 'Place', 'When',
  'Problem', 'Status', 'Fundi assigned (Ref)', 'Job value (KES)', 'Fee due (KES)', 'Fee paid?', 'Rating (1-5)', 'Notes',
  'Programme (partner code)', 'Date completed'];
var FUNDI_HEADERS = ['Time', 'Ref', 'Name', 'Phone', 'Business', 'County', 'Areas', 'Trades', 'Experience', 'Own tools',
  'About', 'Reference name', 'Reference phone', 'Verified?', 'ID checked?', 'Active?', 'Jobs done', 'Notes',
  'Partner code'];
var PARTNER_HEADERS = ['Code', 'Organisation', 'Contact person', 'Contact email', 'Access key', 'Active?', 'Date added',
  'Application ref', 'Phone', 'Role', 'Type', 'County', 'Programme area', 'Trades', 'Artisans expected', 'About programme',
  'Password hash', 'Password salt'];
var PW_COL = 17, SALT_COL = 18;                                  // 1-based columns in Partners
var SITE = 'https://itafundi.nyumbhutni.co.ke/';

// Column positions (1-based) used below
var R = { time: 1, ref: 2, county: 5, trade: 7, status: 11, fundi: 12, rating: 16, programme: 18, done: 19 };
var F = { time: 1, ref: 2, name: 3, phone: 4, business: 5, county: 6, areas: 7, trades: 8, exp: 9, verified: 14,
  idchk: 15, active: 16, partner: 19 };

// ---------- Website forms ----------
function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents || '{}');
    if (d.website) return json_({ ok: true, id: 'X' });          // spam trap
    if (d.kind === 'login') return json_(login_(d.email, d.password));
    if (d.kind === 'forgot') return json_(forgot_(d.email));
    if (d.kind === 'reset') return json_(reset_(d.token, d.password));
    if (d.kind === 'logout') { CacheService.getScriptCache().remove('sess_' + String(d.session || '')); return json_({ ok: true }); }
    var phone = normalisePhone_(d.phone);
    var name = clean_(d.name, 80);
    if (!phone || !name) return json_({ ok: false, error: 'Missing name or phone' });
    if (d.consent !== 'yes') return json_({ ok: false, error: 'Consent required' });

    if (d.kind === 'partner') {                                  // check before the 1-minute limit so typos can be fixed
      var pe = clean_(d.email, 100).toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(pe) || !clean_(d.orgname, 100)) return json_({ ok: false, error: 'Please enter your organisation name and a valid email.' });
      if (String(d.password || '').length < 8) return json_({ ok: false, error: 'Password must be at least 8 characters.' });
      if (partnerRowByEmail_(pe)) return json_({ ok: false, error: 'An account with this email already exists. Please log in or use Forgot password.' });
    }
    var cache = CacheService.getScriptCache();
    if (cache.get('p_' + phone)) return json_({ ok: false, error: 'Please wait a minute before sending again.' });
    cache.put('p_' + phone, '1', 60);

    var org = validPartnerCode_(d.org);                          // '' if missing or unknown
    var now = new Date();
    var stamp = Utilities.formatDate(now, 'Africa/Nairobi', 'yyMMdd') + '-' + Math.floor(Math.random() * 9000 + 1000);
    var lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      if (d.kind === 'partner') {
        var email = clean_(d.email, 100).toLowerCase(), orgname = clean_(d.orgname, 100);
        var salt = Utilities.getUuid(), pwh = hash_(d.password, salt);
        var pid = 'P' + stamp;
        sheet_(PARTNER_SHEET, PARTNER_HEADERS).appendRow(['', orgname, name, email, '', 'PENDING', now, pid, phone,
          clean_(d.business, 80), clean_(d.orgtype, 40), clean_(d.county, 40), clean_(d.town, 120), clean_(d.trades, 300),
          clean_(d.experience, 30), clean_(d.about, 600), pwh, salt]);
        notify_('New partner application ' + pid + ': ' + orgname, name + ' (' + phone + ', ' + email + ')\n' + d.orgtype + ' — ' +
          d.county + ', ' + d.town + '\nTrades: ' + d.trades + '\n\n' + d.about +
          '\n\nTo approve: open the Partners tab, click the row, then ItaFundi → Approve selected partner.');
        return json_({ ok: true, id: pid });
      }
      if (d.kind === 'join') {
        var id = 'F' + stamp;
        sheet_(FUNDI_SHEET, FUNDI_HEADERS).appendRow([now, id, name, phone, clean_(d.business, 80), clean_(d.county, 40),
          clean_(d.town, 120), clean_(d.trades, 300), clean_(d.experience, 40), clean_(d.tools, 10), clean_(d.about, 600),
          clean_(d.ref_name, 80), normalisePhone_(d.ref_phone) || clean_(d.ref_phone, 20), 'NO', 'NO', 'NO', 0, '', org]);
        notify_('New fundi registration ' + id + (org ? ' (partner ' + org + ')' : ''),
          name + ' (' + phone + ') — ' + d.trades + ' — ' + d.county + ', ' + d.town);
        return json_({ ok: true, id: id });
      }
      var rid = 'R' + stamp;
      sheet_(REQ_SHEET, REQ_HEADERS).appendRow([now, rid, name, phone, clean_(d.county, 40), clean_(d.town, 100),
        clean_(d.trade, 60), clean_(d.place, 40), clean_(d.urgency, 30), clean_(d.details, 800), 'NEW', '', '', '', '', '', '',
        org, '']);
      notify_('New fundi request ' + rid + ' (' + d.urgency + ')' + (org ? ' — programme ' + org : ''),
        name + ' (' + phone + ') needs: ' + d.trade + ' — ' + d.county + ', ' + d.town + '\n\n' + d.details);
      return json_({ ok: true, id: rid });
    } finally { lock.releaseLock(); }
  } catch (err) {
    return json_({ ok: false, error: 'Server error' });
  }
}

// ---------- Partner dashboard + partner name lookup ----------
function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    if (p.action === 'partnername') {                             // public: only the organisation's name
      var pr = findPartner_('code', p.code);
      return json_({ ok: !!pr, name: pr ? pr.name : '' });
    }
    if (p.action === 'partner') return json_(p.session ? partnerData_(null, p.session) : partnerData_(p.key));
    return json_({ ok: true, service: 'ItaFundi' });
  } catch (err) {
    return json_({ ok: false, error: 'Server error' });
  }
}

function partnerData_(key, session) {
  var cache = CacheService.getScriptCache(), partner = null;
  if (session) {
    var code = cache.get('sess_' + String(session));
    if (!code) return { ok: false, error: 'Your session has expired. Please log in again.', expired: true };
    partner = findPartner_('code', code);
    if (!partner) return { ok: false, error: 'This partner account is not active.', expired: true };
  } else {
    key = String(key || '').trim();
    if (key.length < 16) return { ok: false, error: 'Invalid access key' };
    var tries = Number(cache.get('k_' + key.slice(0, 6)) || 0);   // slow down key guessing
    if (tries > 20) return { ok: false, error: 'Too many attempts. Try again later.' };
    partner = findPartner_('key', key);
    if (!partner) { cache.put('k_' + key.slice(0, 6), String(tries + 1), 600); return { ok: false, error: 'Invalid access key' }; }
  }

  var fundiRows = rows_(FUNDI_SHEET), reqRows = rows_(REQ_SHEET);
  var mine = {}, fundis = [];
  fundiRows.forEach(function (r) {
    if (String(r[F.partner - 1]).toUpperCase() !== partner.code) return;
    mine[r[F.ref - 1]] = r;
  });
  // Jobs: done by this partner's fundis OR requested through this partner's programme link
  var jobs = [], stats = {};
  reqRows.forEach(function (r) {
    var fRef = String(r[R.fundi - 1]).trim();
    var inProg = String(r[R.programme - 1]).toUpperCase() === partner.code;
    if (!mine[fRef] && !inProg) return;
    var f = mine[fRef];
    jobs.push({                                                   // NO customer name, phone, town or problem text
      ref: r[R.ref - 1], date: fmt_(r[R.time - 1]), trade: r[R.trade - 1], county: r[R.county - 1],
      status: r[R.status - 1] || 'NEW', fundi: f ? f[F.name - 1] : (fRef ? 'Other fundi' : ''),
      fundiRef: f ? fRef : '', rating: r[R.rating - 1] || '', completed: fmt_(r[R.done - 1]),
      programme: inProg ? partner.code : ''
    });
    if (f) {
      var s = stats[fRef] || (stats[fRef] = { jobs: 0, done: 0, rsum: 0, rn: 0 });
      s.jobs++;
      if (String(r[R.status - 1]).toUpperCase() === 'DONE') s.done++;
      var rt = Number(r[R.rating - 1]); if (rt > 0) { s.rsum += rt; s.rn++; }
    }
  });
  Object.keys(mine).forEach(function (ref) {
    var r = mine[ref], s = stats[ref] || { jobs: 0, done: 0, rsum: 0, rn: 0 };
    fundis.push({ ref: ref, joined: fmt_(r[F.time - 1]), name: r[F.name - 1], phone: r[F.phone - 1],
      business: r[F.business - 1], county: r[F.county - 1], areas: r[F.areas - 1], trades: r[F.trades - 1],
      experience: r[F.exp - 1], verified: r[F.verified - 1], active: r[F.active - 1],
      jobs: s.jobs, done: s.done, rating: s.rn ? Math.round(s.rsum / s.rn * 10) / 10 : '' });
  });
  jobs.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  return { ok: true, partner: { code: partner.code, name: partner.name }, fundis: fundis, jobs: jobs,
    updated: fmt_(new Date(), true) };
}

// ---------- Partners ----------
function findPartner_(by, value) {
  value = String(value || '').trim();
  if (!value) return null;
  var rows = rows_(PARTNER_SHEET);
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (String(r[5]).toUpperCase() !== 'YES') continue;
    if ((by === 'code' && String(r[0]).toUpperCase() === value.toUpperCase()) || (by === 'key' && String(r[4]) === value)) {
      return { code: String(r[0]).toUpperCase(), name: String(r[1]) };
    }
  }
  return null;
}
function validPartnerCode_(code) { var p = findPartner_('code', code); return p ? p.code : ''; }

/** Menu item: add a partner organisation and generate its private access key. */
function addPartner() {
  var ui = SpreadsheetApp.getUi();
  var code = ui.prompt('New partner', 'Short partner code (letters/numbers, e.g. TCN or DIGDEEP):', ui.ButtonSet.OK_CANCEL);
  if (code.getSelectedButton() !== ui.Button.OK) return;
  var c = String(code.getResponseText()).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!c) { ui.alert('Please use letters or numbers only.'); return; }
  if (findPartner_('code', c)) { ui.alert('That code already exists.'); return; }
  var name = ui.prompt('New partner', 'Organisation name:', ui.ButtonSet.OK_CANCEL);
  if (name.getSelectedButton() !== ui.Button.OK) return;
  var person = ui.prompt('New partner', 'Contact person:', ui.ButtonSet.OK_CANCEL).getResponseText();
  var email = ui.prompt('New partner', 'Contact email:', ui.ButtonSet.OK_CANCEL).getResponseText();
  var key = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
  sheet_(PARTNER_SHEET, PARTNER_HEADERS).appendRow([c, name.getResponseText(), person, email, key, 'YES', new Date()]);
  var link = SITE + 'partner.html?reset=' + resetToken_(String(email), 604800);
  var body = 'Dear ' + person + ',\n\n' + name.getResponseText() + ' has been set up as an ItaFundi partner (code ' + c + ').\n\n' +
    'Create your password here (link valid for 7 days), then log in with this email address:\n' + link + '\n\n' +
    'Artisan sign-up link for your programme:\n' + SITE + 'join.html?org=' + c + '\n\nRegards,\nItaFundi — a service by NyumbHUTni Limited';
  var sent = false;
  try { MailApp.sendEmail(String(email), 'ItaFundi partner account — ' + name.getResponseText(), body); sent = true; } catch (e) {}
  ui.alert('Partner added: ' + c, sent ? 'A "create your password" email was sent to ' + email + '.' : 'Email could not be sent. Send this yourself:\n\n' + body, ui.ButtonSet.OK);
}

/** Menu item: approve the partner application in the selected row of the Partners tab and email them. */
function approvePartner() {
  var ui = SpreadsheetApp.getUi(), ss = SpreadsheetApp.getActive(), sh = ss.getActiveSheet();
  if (sh.getName() !== PARTNER_SHEET || sh.getActiveRange().getRow() < 2) { ui.alert('Open the Partners tab and click on the application row first.'); return; }
  var row = sh.getActiveRange().getRow(), v = sh.getRange(row, 1, 1, PARTNER_HEADERS.length).getValues()[0];
  if (String(v[5]).toUpperCase() === 'YES' && String(v[0]).trim()) { ui.alert('This partner is already approved.'); return; }
  var suggest = String(v[1]).toUpperCase().replace(/[^A-Z0-9 ]/g, '').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 8);
  var ans = ui.prompt('Approve ' + v[1], 'Partner code (letters/numbers). Suggested: ' + suggest, ui.ButtonSet.OK_CANCEL);
  if (ans.getSelectedButton() !== ui.Button.OK) return;
  var code = (String(ans.getResponseText()).trim() || suggest).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!code) { ui.alert('Please use letters or numbers only.'); return; }
  if (findPartner_('code', code)) { ui.alert('That code is already used. Choose another.'); return; }
  var key = String(v[4]) || (Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8));
  sh.getRange(row, 1).setValue(code); sh.getRange(row, 5).setValue(key); sh.getRange(row, 6).setValue('YES');
  var base = SITE;
  var hasPw = !!String(v[PW_COL - 1]);
  var loginText = hasPw
    ? 'Log in to your dashboard with your email (' + v[3] + ') and the password you created:\n' + base + 'partner.html\n\n'
    : 'Set your password here (link valid for 7 days), then log in with your email:\n' + base + 'partner.html?reset=' + resetToken_(String(v[3]), 604800) + '\n\n';
  var body = 'Dear ' + v[2] + ',\n\nWelcome to ItaFundi! ' + v[1] + ' is now an approved partner (code ' + code + ').\n\n' +
    loginText +
    'Share this link with your artisans so they register under your programme:\n' + base + 'join.html?org=' + code + '\n\n' +
    'Optional link for customer requests in your programme:\n' + base + 'request.html?org=' + code + '\n\n' +
    'Customer details are never shared on the dashboard.\n\n' +
    'Regards,\nItaFundi — a service by NyumbHUTni Limited\nWhatsApp 0702 468 500 · info@nyumbhutni.co.ke';
  var sent = false;
  try { MailApp.sendEmail(String(v[3]), 'ItaFundi partner access — ' + v[1], body); sent = true; } catch (e) {}
  ui.alert(sent ? 'Approved and emailed to ' + v[3] : 'Approved, but the email could not be sent. Send these details yourself:', sent ? 'Code: ' + code : body, ui.ButtonSet.OK);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('ItaFundi')
    .addItem('Approve selected partner', 'approvePartner')
    .addItem('Add partner organisation', 'addPartner')
    .addItem('Test password email', 'testPasswordEmail').addToUi();
}

// ---------- Partner accounts (email + password) ----------
function hash_(password, salt) {
  var h = String(salt) + '|' + String(password);
  for (var i = 0; i < 300; i++) {
    h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8)
      .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
  }
  return h;
}
function partnerRowByEmail_(email) {
  email = String(email || '').trim().toLowerCase();
  if (!email) return null;
  var sh = SpreadsheetApp.getActive().getSheetByName(PARTNER_SHEET);
  if (!sh || sh.getLastRow() < 2) return null;
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, PARTNER_HEADERS.length).getValues();
  for (var i = 0; i < vals.length; i++) if (String(vals[i][3]).trim().toLowerCase() === email) return { row: i + 2, v: vals[i] };
  return null;
}
function uniqueCode_(name) {
  var base = String(name || 'P').toUpperCase().replace(/[^A-Z0-9 ]/g, '').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 8) || 'P';
  var code = base, n = 2;
  while (findPartner_('code', code)) code = base + n++;
  return code;
}
function login_(email, password) {
  var cache = CacheService.getScriptCache(), em = String(email || '').trim().toLowerCase();
  var fails = Number(cache.get('lf_' + em) || 0);
  if (fails >= 8) return { ok: false, error: 'Too many attempts. Please wait 15 minutes or reset your password.' };
  var p = partnerRowByEmail_(em), bad = { ok: false, error: 'Incorrect email or password.' };
  if (!p || !p.v[PW_COL - 1] || hash_(password, p.v[SALT_COL - 1]) !== String(p.v[PW_COL - 1])) {
    cache.put('lf_' + em, String(fails + 1), 900); return bad;
  }
  var status = String(p.v[5]).toUpperCase();
  if (status === 'PENDING') return { ok: false, error: 'Your account is waiting for approval. We will email you once it is approved.' };
  if (status !== 'YES') return { ok: false, error: 'This partner account is not active. Please contact ItaFundi.' };
  cache.remove('lf_' + em);
  var code = String(p.v[0]).trim().toUpperCase();
  if (!code) {                                                  // approved by hand without a code: create one now
    code = uniqueCode_(p.v[1]);
    SpreadsheetApp.getActive().getSheetByName(PARTNER_SHEET).getRange(p.row, 1).setValue(code);
  }
  var session = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  cache.put('sess_' + session, code, 21600);   // 6 hours
  return { ok: true, session: session, name: String(p.v[1]) };
}
function resetToken_(email, seconds) {
  var t = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 12);
  CacheService.getScriptCache().put('rst_' + t, String(email).trim().toLowerCase(), Math.min(seconds || 3600, 21600));
  PropertiesService.getScriptProperties().setProperty('rst_' + t, String(email).trim().toLowerCase() + '|' + (Date.now() + (seconds || 3600) * 1000));
  return t;
}
function forgot_(email) {
  var em = String(email || '').trim().toLowerCase(), cache = CacheService.getScriptCache();
  var generic = { ok: true, message: 'If this email has a partner account, we have sent a link to set a new password.' };
  if (!em || cache.get('fg_' + em)) return generic;
  cache.put('fg_' + em, '1', 120);
  var p = partnerRowByEmail_(em);
  if (!p) return generic;
  var link = SITE + 'partner.html?reset=' + resetToken_(em, 3600);
  try {
    MailApp.sendEmail(em, 'ItaFundi — set your partner password', 'Hello ' + p.v[2] + ',\n\nUse this link to set a new password for your ItaFundi partner account (' + p.v[1] +
      '). It works for 1 hour:\n' + link + '\n\nIf you did not ask for this, you can ignore this email.\n\nItaFundi — a service by NyumbHUTni Limited');
  } catch (e) { console.error('Reset email failed for ' + em + ': ' + e); }
  return generic;
}
/** Menu: ItaFundi → Test password email. Shows exactly why a reset email does or does not go out. */
function testPasswordEmail() {
  var ui = SpreadsheetApp.getUi();
  var ans = ui.prompt('Test password email', 'Type the partner email exactly as they typed it on the website:', ui.ButtonSet.OK_CANCEL);
  if (ans.getSelectedButton() !== ui.Button.OK) return;
  var em = String(ans.getResponseText()).trim().toLowerCase();
  var p = partnerRowByEmail_(em);
  if (!p) { ui.alert('No partner found with "' + em + '" in the Contact email column (D) of the Partners tab.\n\nCheck the spelling there — no extra spaces or a different address.'); return; }
  var quota = MailApp.getRemainingDailyQuota();
  if (quota < 1) { ui.alert('Google\'s daily email limit is used up. Try again tomorrow.'); return; }
  CacheService.getScriptCache().remove('fg_' + em);
  var link = SITE + 'partner.html?reset=' + resetToken_(em, 3600);
  try {
    MailApp.sendEmail(em, 'ItaFundi — set your partner password', 'Hello ' + p.v[2] + ',\n\nUse this link to set a new password for your ItaFundi partner account (' + p.v[1] +
      '). It works for 1 hour:\n' + link + '\n\nIf you did not ask for this, you can ignore this email.\n\nItaFundi — a service by NyumbHUTni Limited');
    ui.alert('Sent to ' + em + ' (row ' + p.row + ', ' + p.v[1] + ').\n\nIf it does not arrive in 2 minutes, check Spam / Promotions.\nEmails left today: ' + (quota - 1));
  } catch (e) { ui.alert('Google refused to send the email:\n\n' + e); }
}
function reset_(token, password) {
  token = String(token || '');
  if (String(password || '').length < 8) return { ok: false, error: 'Password must be at least 8 characters.' };
  var props = PropertiesService.getScriptProperties(), stored = props.getProperty('rst_' + token);
  if (!stored) return { ok: false, error: 'This link has expired or was already used. Please request a new one.' };
  var parts = stored.split('|');
  props.deleteProperty('rst_' + token);
  if (Date.now() > Number(parts[1])) return { ok: false, error: 'This link has expired. Please request a new one.' };
  var p = partnerRowByEmail_(parts[0]);
  if (!p) return { ok: false, error: 'Account not found.' };
  var salt = Utilities.getUuid();
  var sh = SpreadsheetApp.getActive().getSheetByName(PARTNER_SHEET);
  sh.getRange(p.row, PW_COL, 1, 2).setValues([[hash_(password, salt), salt]]);
  return { ok: true, message: 'Your password has been set. You can now log in.' };
}

// ---------- Helpers ----------
function sheet_(name, headers) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(headers); sh.setFrozenRows(1); }
  return sh;
}
function rows_(name) {
  var sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues();
}
function fmt_(v, withTime) {
  if (!(v instanceof Date)) return v ? String(v) : '';
  return Utilities.formatDate(v, 'Africa/Nairobi', withTime ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd');
}
function clean_(v, max) {
  var s = String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function normalisePhone_(raw) {
  var d = String(raw || '').replace(/\D/g, '');
  if (/^0[17]\d{8}$/.test(d)) d = '254' + d.slice(1);
  else if (/^[17]\d{8}$/.test(d)) d = '254' + d;
  return /^254[17]\d{8}$/.test(d) ? d : '';
}
function notify_(subject, body) {
  var to = PropertiesService.getScriptProperties().getProperty('NOTIFY_EMAIL');
  if (to) try { MailApp.sendEmail(to, '[ItaFundi] ' + subject, body + '\n\nOpen the sheet: ' + SpreadsheetApp.getActive().getUrl()); } catch (e) {}
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/** First-time setup (new sheet): creates all tabs with headers and drop-downs. */
function setup() { upgradeToV4(); }
function upgradeToV2() { upgradeToV4(); }
function upgradeToV3() { upgradeToV4(); }

/** Run once after pasting this code into an existing ItaFundi sheet. Safe to run again. */
function upgradeToV4() {
  var r = sheet_(REQ_SHEET, REQ_HEADERS), f = sheet_(FUNDI_SHEET, FUNDI_HEADERS);
  var p = sheet_(PARTNER_SHEET, PARTNER_HEADERS);
  [[r, REQ_HEADERS], [f, FUNDI_HEADERS], [p, PARTNER_HEADERS]].forEach(function (x) {
    x[0].getRange(1, 1, 1, x[1].length).setValues([x[1]]).setFontWeight('bold').setBackground('#FFE3C4');
    x[0].setFrozenRows(1);
  });
  var dv = function (list) { return SpreadsheetApp.newDataValidation().requireValueInList(list, true).build(); };
  r.getRange('K2:K2000').setDataValidation(dv(['NEW', 'CONTACTED', 'FUNDI ASSIGNED', 'DONE', 'CANCELLED']));
  r.getRange('O2:O2000').setDataValidation(dv(['YES', 'NO']));
  r.getRange('P2:P2000').setDataValidation(dv(['1', '2', '3', '4', '5']));
  r.getRange('S2:S2000').setNumberFormat('yyyy-mm-dd');
  f.getRange('N2:P2000').setDataValidation(dv(['YES', 'NO']));
  p.getRange('F2:F500').setDataValidation(dv(['YES', 'NO', 'PENDING']));
  p.hideColumns(5);                                              // keep access keys out of sight
  p.hideColumns(PW_COL, 2);                                      // password hashes
}
