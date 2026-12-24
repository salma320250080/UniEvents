/* Navbar, footer, toast message and popup window shared by all pages. */
function layout() {
  var here = location.pathname.split('/').pop() || 'index.html';
  function link(href, text) { return '<a href="' + href + '" class="' + (here === href ? 'active' : '') + '">' + text + '</a>'; }
  var account = ME
    ? link('dashboard.html', 'Dashboard') + '<a href="#" id="logout">Logout (' + esc(ME.name.split(' ')[0]) + ')</a>'
    : link('login.html', 'Login') + '<a class="btn" href="register.html">Sign up</a>';
  $('#nav').innerHTML = '<div class="nav"><a class="logo" href="index.html">UniEvents</a>' +
    '<button type="button" class="burger" title="Menu">&#9776;</button>' +
    '<div class="links">' + link('index.html', 'Home') + link('calendar.html', 'Calendar') + account + '</div></div>';
  $('.burger').addEventListener('click', function () { $('.links').classList.toggle('open'); });
  if (ME) $('#logout').addEventListener('click', logout);
  $('#foot').innerHTML = 'Contact: events@ejust.edu.eg &middot; <a href="https://www.ejust.edu.eg">University website</a><br />&copy; 2026 UniEvents';
  document.body.insertAdjacentHTML('beforeend', '<div id="toast" role="status"></div>');
}

async function logout(event) {
  event.preventDefault();
  await api('auth.php?action=logout', {});
  location.href = 'index.html';
}

var toastTimer;
function toast(message, type) {
  var t = $('#toast');
  t.textContent = message;
  t.className = type || 'ok';
  t.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.style.display = 'none'; }, 3500);
}

function closeModal() { var m = $('.overlay'); if (m) m.remove(); }
function modal(html) {
  closeModal();
  var m = document.createElement('div');
  m.className = 'overlay';
  m.innerHTML = '<div class="modal" role="dialog"><button type="button" class="x" title="Close">&times;</button>' + html + '</div>';
  m.addEventListener('click', function (e) { if (e.target === m || e.target.classList.contains('x')) closeModal(); });
  document.body.append(m);
  return m;
}

/* Entry point for every page: load the data, draw the layout, run the page code. */
async function start(init) {
  var me = await refresh();
  layout();
  if (!me.ok) toast(me.data.error, 'err');
  init();
}
