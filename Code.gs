/**
 * ItaFundi — Google Apps Script backend
 * --------------------------------------
 * Receives "Request a fundi" and "Join as a fundi" forms from the website
 * and writes them into this Google Sheet:
 *   Requests  — one row per customer request (with a Status column for you to update)
 *   Fundis    — one row per fundi registration (with a Verified column)
 *
 * Optional Script Property (Project Settings → Script Properties):
 *   NOTIFY_EMAIL   an email address that gets a short alert for every new form
 */

var REQ_SHEET = 'Requests';
var FUNDI_SHEET = 'Fundis';
var REQ_HEADERS = ['Time', 'Ref', 'Name', 'Phone', 'County', 'Town / area', 'Fundi needed', 'Place', 'When',
  'Problem', 'Status', 'Fundi assigned', 'Job value (KES)', 'Fee due (KES)', 'Fee paid?', 'Rating (1-5)', 'Notes'];
var FUNDI_HEADERS = ['Time', 'Ref', 'Name', 'Phone', 'Business', 'County', 'Areas', 'Trades', 'Experience', 'Own tools',
  'About', 'Reference name', 'Reference phone', 'Verified?', 'ID checked?', 'Active?', 'Jobs done', 'Notes'];

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents || '{}');
    if (d.website) return json_({ ok: true, id: 'X' });          // spam trap
    var phone = normalisePhone_(d.phone);
    var name = clean_(d.name, 80);
    if (!phone || !name) return json_({ ok: false, error: 'Missing name or phone' });
    if (d.consent !== 'yes') return json_({ ok: false, error: 'Consent required' });

    // Basic flood protection: one submission per phone per minute
    var cache = CacheService.getScriptCache();
    if (cache.get('p_' + phone)) return json_({ ok: false, error: 'Please wait a minute before sending again.' });
    cache.put('p_' + phone, '1', 60);

    var now = new Date();
    var stamp = Utilities.formatDate(now, 'Africa/Nairobi', 'yyMMdd') + '-' + Math.floor(Math.random() * 9000 + 1000);
    var lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      if (d.kind === 'join') {
        var id = 'F' + stamp;
        sheet_(FUNDI_SHEET, FUNDI_HEADERS).appendRow([now, id, name, phone, clean_(d.business, 80), clean_(d.county, 40),
          clean_(d.town, 120), clean_(d.trades, 300), clean_(d.experience, 40), clean_(d.tools, 10), clean_(d.about, 600),
          clean_(d.ref_name, 80), normalisePhone_(d.ref_phone) || clean_(d.ref_phone, 20), 'NO', 'NO', 'NO', 0, '']);
        notify_('New fundi registration ' + id, name + ' (' + phone + ') — ' + d.trades + ' — ' + d.county + ', ' + d.town);
        return json_({ ok: true, id: id });
      }
      var rid = 'R' + stamp;
      sheet_(REQ_SHEET, REQ_HEADERS).appendRow([now, rid, name, phone, clean_(d.county, 40), clean_(d.town, 100),
        clean_(d.trade, 60), clean_(d.place, 40), clean_(d.urgency, 30), clean_(d.details, 800), 'NEW', '', '', '', '', '', '']);
      notify_('New fundi request ' + rid + ' (' + d.urgency + ')', name + ' (' + phone + ') needs: ' + d.trade + ' — ' +
        d.county + ', ' + d.town + '\n\n' + d.details);
      return json_({ ok: true, id: rid });
    } finally { lock.releaseLock(); }
  } catch (err) {
    return json_({ ok: false, error: 'Server error' });
  }
}

function doGet() { return json_({ ok: true, service: 'ItaFundi' }); }

// ---------- helpers ----------
function sheet_(name, headers) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(headers); sh.setFrozenRows(1); }
  return sh;
}
function clean_(v, max) {
  var s = String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;   // stop spreadsheet formula injection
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

/** Run once from the editor: creates both tabs with headers and drop-down lists. */
function setup() {
  var r = sheet_(REQ_SHEET, REQ_HEADERS), f = sheet_(FUNDI_SHEET, FUNDI_HEADERS);
  var dv = function (list) { return SpreadsheetApp.newDataValidation().requireValueInList(list, true).build(); };
  r.getRange('K2:K1000').setDataValidation(dv(['NEW', 'CONTACTED', 'FUNDI ASSIGNED', 'DONE', 'CANCELLED']));
  r.getRange('O2:O1000').setDataValidation(dv(['YES', 'NO']));
  r.getRange('P2:P1000').setDataValidation(dv(['1', '2', '3', '4', '5']));
  f.getRange('N2:P1000').setDataValidation(dv(['YES', 'NO']));
  [r, f].forEach(function (s) { s.getRange(1, 1, 1, s.getLastColumn()).setFontWeight('bold').setBackground('#FFE3C4'); });
}
