/* Login, registration and first-time setup forms. */
function wireShowPassword() {
  $('#show').addEventListener('change', function (e) {
    ['#pass', '#pass2'].forEach(function (s) { if ($(s)) $(s).type = e.target.checked ? 'text' : 'password'; });
  });
}

function nextPage() {
  var next = new URLSearchParams(location.search).get('next');
  return /^[a-z]+\.html$/.test(next || '') ? next : 'dashboard.html';
}

/* Check the fields, send them as JSON and show any server messages */
async function submitForm(action, rules, values) {
  $('#formErr').textContent = '';
  var ok = validate(rules);
  if ($('#pass2') && $('#pass').value !== $('#pass2').value) { setError('pass2', 'Passwords do not match.'); ok = false; }
  else if ($('#pass2')) setError('pass2', '');
  if (!ok) return;
  var r = await api('auth.php?action=' + action, values());
  if (r.ok) { if (r.data.verify) showCodeStep(r.data.email); else location.href = nextPage(); return; }
  if (r.data.errors) showServerErrors(r.data.errors);
  else $('#formErr').textContent = r.data.error;
}

/* Second step of sign-up: type the code that was emailed */
function showCodeStep(email) {
  $('#regForm').classList.add('hidden');
  $('#codeForm').classList.remove('hidden');
  $('#sentTo').textContent = email;
  $('#code').focus();
}

function wireCodeForm() {
  $('#codeForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    $('#codeErr').textContent = '';
    if (!validate({ code: 'code' })) return;
    var r = await api('auth.php?action=verify', { code: val('code').trim() });
    if (r.ok) location.href = nextPage();
    else $('#codeErr').textContent = r.data.error;
  });
  $('#resend').addEventListener('click', async function () {
    var r = await api('auth.php?action=resend', {});
    toast(r.ok ? 'A new code was sent.' : r.data.error, r.ok ? 'ok' : 'err');
  });
}

function val(id) { return $('#' + id).value; }

function initAuth() {
  wireShowPassword();
  $('#email').placeholder = 'name@ejust.edu.eg';

  if (PAGE === 'login') {
    if (NEEDS_SETUP) { location.href = 'setup.html'; return; }
    $('#loginForm').addEventListener('submit', function (e) {
      e.preventDefault();
      submitForm('login', { email: 'email', pass: 'required' }, function () { return { email: val('email').trim(), pass: val('pass') }; });
    });
  } else if (PAGE === 'register') {
    fill($('#faculty'), FACULTIES);
    wireCodeForm();
    $('#regForm').addEventListener('submit', function (e) {
      e.preventDefault();
      submitForm('register', { name: 'name', email: 'email', faculty: 'required', year: 'required', pass: 'password' }, function () {
        return { name: val('name'), email: val('email').trim(), faculty: val('faculty'), year: val('year'), pass: val('pass') };
      });
    });
  } else {
    if (!NEEDS_SETUP) { location.href = 'login.html'; return; }
    $('#setupForm').addEventListener('submit', function (e) {
      e.preventDefault();
      submitForm('setup', { name: 'name', email: 'email', pass: 'password' }, function () {
        return { name: val('name'), email: val('email').trim(), pass: val('pass') };
      });
    });
  }
}

start(initAuth);
