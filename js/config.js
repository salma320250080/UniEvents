/* Constants and small pure helpers used by every page. */
var CATEGORIES = ['Workshop', 'Sports', 'Culture', 'Career'];
var FACULTIES = ['Engineering', 'Computer Science', 'Business', 'Science', 'Arts'];
var PAGE = document.body.id.replace('page-', '');

function $(selector, root) { return (root || document).querySelector(selector); }
function iso(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function fmt(d) { return new Date(d + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); }
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function fill(select, values, selected) {
  values.forEach(function (v) { select.add(new Option(v, v, false, v === selected)); });
}
