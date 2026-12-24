/* Home page: statistics, search, filters and event cards. */
function card(e) {
  var full = e.taken >= e.capacity;
  return '<div class="card">' + tag(e.cat) + '<h3>' + esc(e.title) + '</h3>' +
    '<p class="muted">' + fmt(e.date) + ' - ' + esc(e.hall) + '</p>' + seatBar(e) +
    '<p class="small">' + (full ? 'FULL - ' : '') + e.taken + '/' + e.capacity + ' seats taken</p>' +
    '<button type="button" class="btn ' + (full ? 'warn' : '') + '" data-id="' + e.id + '">' + (full ? 'Join waitlist' : 'Details') + '</button></div>';
}

function renderCards() {
  var q = $('#q').value.toLowerCase(), c = $('#fcat').value, f = $('#ffac').value, d = $('#fdate').value;
  var today = iso(new Date());
  var list = EVENTS.filter(function (e) {
    return e.status === 'approved' && e.date >= today && e.title.toLowerCase().indexOf(q) !== -1 &&
      (!c || e.cat === c) && (!f || e.faculty === f) && (!d || e.date === d);
  });
  var filtering = q || c || f || d;
  $('#cards').innerHTML = list.map(card).join('') ||
    '<p class="empty">' + (filtering ? 'No events match. Try clearing a filter.' : 'No upcoming events yet.') + '</p>';
  paintBars($('#cards'));
}

async function showStats() {
  var s = (await api('events.php?action=summary')).data;
  $('#stats').innerHTML = [['events', s.events], ['students', s.students], ['clubs', s.clubs]].map(function (x) {
    return '<div><b>' + (x[1] || 0) + '</b>' + x[0] + '</div>';
  }).join('');
}

async function initHome() {
  if (NEEDS_SETUP) { location.href = 'setup.html'; return; }
  fill($('#fcat'), CATEGORIES);
  fill($('#ffac'), FACULTIES);
  $('#q').placeholder = 'Search events by name...';
  $('#fdate').type = 'date';          // progressive enhancement: XHTML 1.0 has no date input
  ['#q', '#fcat', '#ffac', '#fdate'].forEach(function (s) { $(s).addEventListener('input', renderCards); });
  $('#cards').addEventListener('click', function (ev) {
    var button = ev.target.closest('[data-id]');
    if (button) openEvent(Number(button.dataset.id), async function () { renderCards(); await showStats(); });
  });
  renderCards();
  await showStats();
}

start(initHome);
