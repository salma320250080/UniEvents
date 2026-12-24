/* Dashboard for students, organizers and administrators. */
var state = { tab: '', editId: 0, registrantsEvent: 0 };

function row(inner) { return '<div class="row">' + inner + '</div>'; }
function empty(items, message) { return items.join('') || '<p class="muted">' + message + '</p>'; }
function btn(action, id, text, style) {
  return '<button type="button" class="btn sm ' + (style || '') + '" data-action="' + action + '" data-id="' + id + '">' + text + '</button>';
}
function statusBadge(s) { return '<span class="badge ' + (s === 'approved' ? 'ok' : s === 'pending' ? 'wait' : 'bad') + '">' + s + '</span>'; }
function mine() { return EVENTS.filter(function (e) { return e.mine; }); }
function upcoming(e) { return e.date >= iso(new Date()); }
function heading(e, extra) {
  return '<div><b>' + esc(e.title) + '</b><br /><span class="muted small">' + fmt(e.date) + ' - ' + esc(e.hall) + (extra || '') + '</span></div>';
}
function registrationRow(e) {
  var ok = e.mine.status === 'confirmed';
  return row(heading(e) + '<div><span class="badge ' + (ok ? 'ok' : 'wait') + '">' + (ok ? 'Confirmed' : 'Waitlist #' + e.mine.position) + '</span> ' +
    (ok ? btn('ticket', e.id, 'QR', 'ghost') + ' ' : '') + btn('cancel', e.id, ok ? 'Cancel' : 'Leave list', 'bad') + '</div>');
}
function profile() {
  return row('<div><b>' + esc(ME.name) + '</b><br />' + esc(ME.email) + '<br />Faculty: ' + esc(ME.faculty) + ' - Year: ' + esc(ME.year) + '</div><span class="badge">' + ME.role + '</span>');
}
function manageRow(e) {
  return row(heading(e, ' - ' + e.taken + '/' + e.capacity + ' registered' + (e.waitlisted ? ' (+' + e.waitlisted + ' waiting)' : '')) +
    '<div>' + statusBadge(e.status) + ' ' + btn('edit', e.id, 'Edit', 'ghost') + ' ' + btn('delete', e.id, 'Delete', 'bad') + '</div>');
}

var VIEWS = {
  student: {
    'Upcoming': function () { return empty(mine().filter(function (e) { return e.mine.status === 'confirmed' && upcoming(e); }).map(registrationRow), 'Nothing yet. Browse events on the Home page.'); },
    'Past': function () {
      return empty(mine().filter(function (e) { return !upcoming(e) && e.mine.status === 'confirmed'; }).map(function (e) {
        return row(heading(e) + (e.mine.attended ? '<span class="badge ok">attended</span>' : ''));
      }), 'No past events.');
    },
    'Waitlist': function () { return empty(mine().filter(function (e) { return e.mine.status === 'waitlist' && upcoming(e); }).map(registrationRow), 'You are not on any waitlist.'); },
    'Profile': profile
  },
  organizer: {
    'My events': function () { return empty(EVENTS.filter(function (e) { return e.owner === ME.id; }).map(manageRow), 'No events yet.'); },
    'Create event': function () { return eventForm(findEvent(state.editId) || {}); },
    'Registrants': registrantsView,
    'My registrations': function () { return empty(mine().map(registrationRow), 'No registrations.'); },
    'Profile': profile
  },
  admin: {
    'Pending': function () {
      return empty(EVENTS.filter(function (e) { return e.status === 'pending'; }).map(function (e) {
        return row(heading(e, ' - ' + esc(e.org)) + '<div>' + btn('approve', e.id, 'Approve') + ' ' + btn('reject', e.id, 'Reject', 'bad') + '</div>');
      }), 'No events waiting for approval.');
    },
    'All events': function () { return empty(EVENTS.map(manageRow), 'No events yet.'); },
    'Create event': function () { return eventForm(findEvent(state.editId) || {}); },
    'Registrants': registrantsView,
    'Users': usersView,
    'Statistics': statisticsView,
    'Profile': profile
  }
};

async function usersView() {
  var r = await api('admin.php?action=users');
  if (!r.ok) return '<p class="err">Could not load users.</p>';
  return '<div class="tablewrap"><table><tr><th>Name</th><th>Email</th><th>Role</th></tr>' + r.data.map(function (x) {
    return '<tr><td>' + esc(x.name) + '</td><td>' + esc(x.email) + '</td><td><select class="role" title="Role" data-id="' + x.id + '"' + (x.id === ME.id ? ' disabled="disabled"' : '') + '>' +
      ['student', 'organizer', 'admin'].map(function (role) { return '<option' + (role === x.role ? ' selected="selected"' : '') + '>' + role + '</option>'; }).join('') + '</select></td></tr>';
  }).join('') + '</table></div>';
}

async function statisticsView() {
  var r = await api('admin.php?action=stats');
  if (!r.ok || !r.data.length) return '<p class="muted">No data yet.</p>';
  var max = Math.max.apply(null, [1].concat(r.data.map(function (x) { return x.n; })));
  return '<h3>Registrations per category</h3><div class="chart">' + r.data.map(function (x) {
    return '<div class="brow"><span>' + esc(x.cat) + '</span><div class="bar"><b class="cat-' + esc(x.cat.toLowerCase()) + '" data-pct="' + (x.n / max * 100) + '"></b></div><span>' + x.n + '</span></div>';
  }).join('') + '</div>';
}

async function registrantsView() {
  var own = EVENTS.filter(function (e) { return ME.role === 'admin' || e.owner === ME.id; });
  if (!own.length) return '<p class="muted">Create an event first.</p>';
  var e = own.find(function (x) { return x.id === state.registrantsEvent; }) || own[0];
  state.registrantsEvent = e.id;
  var r = await api('registrants.php?action=list&id=' + e.id);
  var rows = (r.data || []).map(function (x) {
    return '<tr><td>' + esc(x.name) + '</td><td>' + esc(x.email) + '</td><td>' + x.status + '</td><td>' +
      (x.status === 'confirmed' ? '<input type="checkbox" class="attend" title="Attended" data-id="' + x.id + '"' + (x.attended ? ' checked="checked"' : '') + ' />' : '-') + '</td></tr>';
  }).join('') || '<tr><td colspan="4">No registrants yet.</td></tr>';
  return '<p><label for="evPick">Event</label> <select id="evPick">' + own.map(function (m) {
    return '<option value="' + m.id + '"' + (m.id === e.id ? ' selected="selected"' : '') + '>' + esc(m.title) + '</option>';
  }).join('') + '</select></p><p><a class="btn sm" href="api/registrants.php?action=csv&amp;id=' + e.id + '">Export CSV</a></p>' +
    '<div class="row"><input id="code" class="grow" type="text" title="Ticket code" placeholder="Scan or paste a ticket code (UE-...)" />' + btn('checkin', e.id, 'Check in') + '</div>' +
    '<div class="tablewrap"><table><tr><th>Name</th><th>Email</th><th>Status</th><th>Attended</th></tr>' + rows + '</table></div>';
}

async function showTab() {
  var tabs = VIEWS[ME.role];
  $('#side').innerHTML = '<h3>' + ME.role.charAt(0).toUpperCase() + ME.role.slice(1) + '</h3>' + Object.keys(tabs).map(function (k) {
    return '<button type="button" class="' + (k === state.tab ? 'on' : '') + '" data-tab="' + k + '">' + k + '</button>';
  }).join('');
  var tab = state.tab, html = await tabs[tab]();
  if (tab !== state.tab) return;                 // the user already moved on
  $('#dmain').innerHTML = '<h2>' + (tab === 'Create event' && state.editId ? 'Edit event' : tab) + '</h2>' + html;
  paintBars($('#dmain'));
}

async function post(url, body, message) {
  if (await done(await api(url, body), message)) await showTab();
}

/* One function per button (data-action) */
var ACTIONS = {
  ticket: showTicket,
  cancel: function (id) { if (confirm('Cancel this registration?')) post('events.php?action=cancel&id=' + id, {}, 'Registration cancelled.'); },
  edit: function (id) { state.editId = id; state.tab = 'Create event'; showTab(); },
  'delete': function (id) { if (confirm('Delete this event?')) post('events.php?action=delete&id=' + id, {}, 'Event deleted.'); },
  approve: function (id) { post('events.php?action=status&id=' + id, { status: 'approved' }, 'Event approved.'); },
  reject: function (id) { post('events.php?action=status&id=' + id, { status: 'rejected' }, 'Event rejected.'); },
  checkin: async function (id) {
    var r = await api('registrants.php?action=checkin&id=' + id, { code: $('#code').value });
    if (!r.ok) { toast(r.data.error, 'err'); return; }
    toast(r.data.name + ' checked in.');
    await showTab();
  }
};

async function saveEvent(ev) {
  ev.preventDefault();
  $('#formErr').textContent = '';
  var data = readEventForm();
  if (!data) return;
  var editing = state.editId;
  var r = await api('events.php?action=' + (editing ? 'update&id=' + editing : 'create'), data);
  if (!r.ok) {
    showServerErrors(r.data.errors, 'f_');
    $('#formErr').textContent = r.data.error;       // includes the hall-clash message
    return;
  }
  await done(r, editing ? 'Changes saved.' : 'Event saved.');
  state.editId = 0;
  state.tab = ME.role === 'admin' ? 'All events' : 'My events';
  await showTab();
}

function initDashboard() {
  if (!ME) { location.href = 'login.html?next=dashboard.html'; return; }
  state.tab = Object.keys(VIEWS[ME.role])[0];
  $('#side').addEventListener('click', async function (e) {
    var b = e.target.closest('[data-tab]');
    if (!b) return;
    state.tab = b.dataset.tab;
    state.editId = 0;
    await refresh();            // pick up changes made by other users
    await showTab();
  });
  var main = $('#dmain');
  main.addEventListener('click', function (e) {
    var b = e.target.closest('[data-action]');
    if (b) ACTIONS[b.dataset.action](Number(b.dataset.id));
  });
  main.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'evPick') { state.registrantsEvent = Number(t.value); showTab(); }
    else if (t.classList.contains('role')) post('admin.php?action=role&id=' + t.dataset.id, { role: t.value }, 'Role updated.');
    else if (t.classList.contains('attend')) post('registrants.php?action=attendance&id=' + t.dataset.id, { attended: t.checked }, 'Attendance saved.');
  });
  main.addEventListener('submit', function (e) { if (e.target.id === 'evForm') saveEvent(e); });
  showTab();
}

start(initDashboard);
