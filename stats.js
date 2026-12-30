/* CallFundi home page: public numbers (totals only, never names or phone numbers). */
(function () {
  var box = document.getElementById('numbers');
  if (!box || !window.ITAFUNDI || !ITAFUNDI.ENDPOINT) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-KE'); };
  function countUp(el, to) {                                       // small animation from 0 to the number
    var start = null, dur = 900;
    function step(t) { if (!start) start = t; var p = Math.min(1, (t - start) / dur); el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  fetch(ITAFUNDI.ENDPOINT + '?action=stats')
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (!d.ok) return;
      box.hidden = false;
      countUp(document.getElementById('stFundis'), d.fundis);
      countUp(document.getElementById('stReq'), d.requests);
      countUp(document.getElementById('stMatch'), d.matched);
      countUp(document.getElementById('stBiz'), d.businesses);
      countUp(document.getElementById('stProj'), d.projects);
      countUp(document.getElementById('stAward'), d.awarded);
      document.getElementById('stTable').innerHTML = (d.counties || []).map(function (c) {
        return '<tr><td>' + esc(c.county) + '</td><td>' + fmt(c.fundis) + '</td><td>' + fmt(c.requests) + '</td><td>' + fmt(c.matched) + '</td><td>' + fmt(c.businesses) + '</td><td>' + fmt(c.projects) + '</td><td>' + fmt(c.awarded) + '</td></tr>';
      }).join('') + '<tr class="tot"><td>Total</td><td>' + fmt(d.fundis) + '</td><td>' + fmt(d.requests) + '</td><td>' + fmt(d.matched) + '</td><td>' + fmt(d.businesses) + '</td><td>' + fmt(d.projects) + '</td><td>' + fmt(d.awarded) + '</td></tr>';
      document.getElementById('stUpdated').textContent = 'Updated ' + d.updated + '. Onboarded and registered mean approved by CallFundi. Jobs matched are jobs a fundi accepted. Projects awarded are projects where the client chose a bidder.';
    })
    .catch(function () {});
})();
