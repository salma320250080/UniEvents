/* Create / edit event form with client-side validation. */
var EVENT_RULES = {
  title: 'title', desc: 'desc', cat: 'required', faculty: 'required', date: 'date', start: 'time',
  end: 'time', hall: 'hall', capacity: 'capacity', deadline: 'date'
};

function eventForm(e) {
  function box(key, label, control) {
    return '<div class="field"><label for="f_' + key + '">' + label + '</label>' + control + '<span class="err" id="err-f_' + key + '"></span></div>';
  }
  function input(key, label, type) {
    return box(key, label, '<input id="f_' + key + '" type="' + type + '" value="' + esc(e[key] || '') + '" />');
  }
  function select(key, label, values) {
    return box(key, label, '<select id="f_' + key + '">' + values.map(function (v) {
      return '<option' + (v === e[key] ? ' selected="selected"' : '') + '>' + v + '</option>';
    }).join('') + '</select>');
  }
  return '<form class="form" id="evForm">' + input('title', 'Title', 'text') +
    box('desc', 'Description', '<textarea id="f_desc" rows="3" cols="40">' + esc(e.desc || '') + '</textarea>') +
    select('cat', 'Category', CATEGORIES) + select('faculty', 'Faculty', FACULTIES) +
    input('date', 'Date', 'date') + input('start', 'Start time', 'time') + input('end', 'End time', 'time') +
    input('hall', 'Hall', 'text') + input('capacity', 'Capacity', 'number') + input('deadline', 'Registration deadline', 'date') +
    '<p class="err" id="formErr"></p><button class="btn" type="submit">' +
    (e.id ? 'Save changes' : (ME.role === 'admin' ? 'Publish event' : 'Submit for approval')) + '</button></form>';
}

/* Returns the form data, or null when a field is invalid */
function readEventForm() {
  var fields = {};
  Object.keys(EVENT_RULES).forEach(function (k) { fields['f_' + k] = EVENT_RULES[k]; });
  var ok = validate(fields), data = {};
  Object.keys(EVENT_RULES).forEach(function (k) { data[k] = $('#f_' + k).value.trim(); });
  if (ok && data.end <= data.start) { setError('f_end', 'End time must be after start time.'); ok = false; }
  if (ok && data.deadline > data.date) { setError('f_deadline', 'Deadline must be on or before the event date.'); ok = false; }
  return ok ? data : null;
}
