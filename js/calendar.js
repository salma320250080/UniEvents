/* Calendar page (month / week views), filled from the XML feed. */
var view = { cur: new Date(), mode: 'month', scope: 'all', events: [] };

async function loadCalendar() {
  try { view.events = parseEvents(await loadXml('api/feed.php')); }
  catch (e) { toast('Could not load the calendar.', 'err'); }
  renderCalendar();
}

function renderCalendar() {
  var list = view.events.filter(function (e) { return e.status === 'approved' && (view.scope === 'all' || e.mine); });
  var start, weeks, month = view.mode === 'month';
  if (month) { start = new Date(view.cur.getFullYear(), view.cur.getMonth(), 1); start.setDate(1 - start.getDay()); weeks = 6; }
  else { start = new Date(view.cur); start.setDate(start.getDate() - start.getDay()); weeks = 1; }
  $('#calTitle').textContent = month ? view.cur.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : 'Week of ' + fmt(iso(start));
  var html = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(function (d) { return '<div class="dh">' + d + '</div>'; }).join('');
  for (var i = 0; i < weeks * 7; i++) {
    var d = new Date(start);
    d.setDate(start.getDate() + i);
    var date = iso(d), day = list.filter(function (e) { return e.date === date; });
    var cls = (month && d.getMonth() !== view.cur.getMonth() ? ' other' : '') + (date === iso(new Date()) ? ' today' : '');
    html += '<div class="day' + cls + '">' + d.getDate() + day.slice(0, 3).map(function (e) {
      return '<button type="button" class="chip cat-' + esc(e.cat.toLowerCase()) + '" data-id="' + e.id + '">' + esc(e.title) + '</button>';
    }).join('') + (day.length > 3 ? '<span class="more">+' + (day.length - 3) + ' more</span>' : '') + '</div>';
  }
  var cal = $('#cal');
  cal.className = 'cal ' + view.mode;
  cal.innerHTML = html;
}

/* A group of toggle buttons with ids like "v-month" */
function toggle(groupId, key) {
  $(groupId).addEventListener('click', function (ev) {
    var button = ev.target.closest('button');
    if (!button) return;
    var value = button.id.split('-')[1];
    if (value === 'mine' && !ME) { toast('Log in to see your events.', 'err'); return; }
    view[key] = value;
    Array.from($(groupId).children).forEach(function (b) { b.classList.toggle('on', b === button); });
    renderCalendar();
  });
}

function step(n) {
  if (view.mode === 'month') view.cur.setMonth(view.cur.getMonth() + n, 1);
  else view.cur.setDate(view.cur.getDate() + 7 * n);
  renderCalendar();
}

function initCalendar() {
  $('#legend').innerHTML = CATEGORIES.map(function (c) { return '<span class="cat-' + c.toLowerCase() + '">' + c + '</span>'; }).join('');
  $('#prev').addEventListener('click', function () { step(-1); });
  $('#next').addEventListener('click', function () { step(1); });
  toggle('#viewSw', 'mode');
  toggle('#scopeSw', 'scope');
  $('#cal').addEventListener('click', function (ev) {
    var chip = ev.target.closest('[data-id]');
    if (chip) openEvent(Number(chip.dataset.id), loadCalendar);
  });
  loadCalendar();
}

start(initCalendar);
