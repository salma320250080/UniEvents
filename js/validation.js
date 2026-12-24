/* Client-side validation with regular expressions (the server checks again). */
var RULES = {
  name:     [/^\p{L}[\p{L} .'\-]{2,59}$/u, 'Enter your full name (letters only, at least 3).'],
  email:    [/^[a-z0-9._%+\-]+@ejust\.edu\.eg$/i, 'Use your university email (name@ejust.edu.eg).'],
  password: [/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/, 'At least 8 characters, with a letter and a number.'],
  code:     [/^\d{6}$/, 'Enter the 6-digit code.'],
  required: [/\S/, 'This field is required.'],
  title:    [/^[\s\S]{3,100}$/, 'Title must be 3 to 100 characters.'],
  desc:     [/^[\s\S]{10,1000}$/, 'Description must be 10 to 1000 characters.'],
  date:     [/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, 'Enter the date as YYYY-MM-DD.'],
  time:     [/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter the time as HH:MM.'],
  hall:     [/^[\p{L}\p{N} .\-]{2,60}$/u, 'Hall: 2 to 60 letters or numbers.'],
  capacity: [/^([1-9]\d{0,2}|[1-4]\d{3}|5000)$/, 'Capacity must be between 1 and 5000.']
};

/* Show one message under a field (empty message clears it) */
function setError(id, message) {
  var el = $('#err-' + id);
  if (el) el.textContent = message || '';
  var input = $('#' + id);
  if (input) input.classList.toggle('invalid', !!message);
}

/* fields = { elementId: ruleName }. Returns true when everything is valid. */
function validate(fields) {
  var ok = true;
  Object.keys(fields).forEach(function (id) {
    var rule = RULES[fields[id]], value = $('#' + id).value;
    if (id.indexOf('pass') !== 0) value = value.trim();
    var valid = rule[0].test(value);
    setError(id, valid ? '' : rule[1]);
    if (!valid) ok = false;
  });
  return ok;
}

function showServerErrors(errors, prefix) {
  Object.keys(errors || {}).forEach(function (k) { setError((prefix || '') + k, errors[k]); });
}
