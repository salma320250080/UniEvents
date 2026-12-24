/* Event details popup, seat bar, registration and QR ticket. */
function tag(cat) { return '<span class="tag cat-' + esc(cat.toLowerCase()) + '">' + esc(cat) + '</span>'; }
function seatBar(e) { return '<div class="bar"><b data-pct="' + Math.min(100, e.taken / e.capacity * 100) + '"></b></div>'; }
function paintBars(root) {
  root.querySelectorAll('[data-pct]').forEach(function (b) { b.style.width = b.dataset.pct + '%'; });
}
function findEvent(id) { return EVENTS.find(function (e) { return e.id === id; }); }

/* onChange is called after a successful registration so the page can redraw */
function openEvent(id, onChange) {
  var e = findEvent(id), full = e.taken >= e.capacity, closed = e.deadline < iso(new Date());
  function g(s) { return s.replace(/[-:]/g, ''); }
  var calendarLink = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.title) +
    '&dates=' + g(e.date) + 'T' + g(e.start) + '00/' + g(e.date) + 'T' + g(e.end) + '00&location=' + encodeURIComponent(e.hall);
  var action;
  if (e.mine) action = '<span class="badge ' + (e.mine.status === 'confirmed' ? 'ok' : 'wait') + '">You are ' + (e.mine.status === 'confirmed' ? 'registered' : 'on the waitlist') + '</span>';
  else if (closed) action = '<span class="badge bad">Registration closed</span>';
  else action = '<button type="button" class="btn" id="joinBtn">' + (full ? 'Join waitlist' : 'Register') + '</button>';
  var m = modal(tag(e.cat) + '<h2>' + esc(e.title) + '</h2>' +
    '<p><b>Date:</b> ' + fmt(e.date) + ', ' + e.start + ' - ' + e.end + '</p>' +
    '<p><b>Location:</b> ' + esc(e.hall) + '</p>' +
    '<p><b>Organizer:</b> ' + esc(e.org) + ' | <b>Deadline:</b> ' + fmt(e.deadline) + '</p>' +
    '<p>' + esc(e.desc) + '</p>' + seatBar(e) +
    '<p class="small">Seats: ' + e.taken + ' / ' + e.capacity + (full ? ' (full, you will join the waitlist)' : '') + '</p>' +
    action + ' <a class="btn ghost" href="' + calendarLink + '" target="_blank" rel="noopener">+ Add to Google Calendar</a>');
  paintBars(m);
  var join = $('#joinBtn', m);
  if (join) join.addEventListener('click', function () { register(id, false, onChange); });
}

async function register(id, force, onChange) {
  if (!ME) { location.href = 'login.html?next=' + (PAGE === 'calendar' ? 'calendar.html' : 'index.html'); return; }
  var r = await api('events.php?action=register&id=' + id, { force: force });
  if (r.status === 409 && r.data.clash) {          // time-clash warning
    if (confirm('Warning: ' + r.data.error + ' Register anyway?')) return register(id, true, onChange);
    return;
  }
  closeModal();
  if (!(await done(r))) return;
  toast(r.data.status === 'waitlist' ? 'Event is full. You joined the waitlist.' : 'Registered! Find your QR ticket in the dashboard.');
  if (onChange) await onChange();
}

function showTicket(id) {
  var e = findEvent(id), code = e.mine.ticket;
  var m = modal('<h2>' + esc(e.title) + '</h2><p>' + fmt(e.date) + ', ' + e.start + ' &middot; ' + esc(e.hall) + '</p>' +
    '<div id="qrbox"></div><p class="small muted centered">' + esc(code) + '</p>');
  if (window.QRCode) new QRCode($('#qrbox', m), { text: code, width: 180, height: 180 });
  else $('#qrbox', m).textContent = 'QR library could not load (check your internet connection).';
}
