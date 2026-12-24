/* AJAX layer: JSON requests to the PHP API, and the cached user / events. */
var ME = null, EVENTS = [], NEEDS_SETUP = false;

async function api(url, body) {
  var options = { credentials: 'same-origin' };
  if (body !== undefined) {
    options.method = 'POST';
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }
  try {
    var response = await fetch('api/' + url, options);
    var data = JSON.parse(await response.text());   // never eval(): JSON.parse only reads data
    return { ok: response.ok, status: response.status, data: data };
  } catch (e) {
    return { ok: false, status: 0, data: { error: 'Cannot reach the server. Are Apache and MySQL running?' } };
  }
}

async function refresh() {
  var me = await api('auth.php?action=me');
  ME = me.data.user || null;
  NEEDS_SETUP = !!me.data.needsSetup;
  var list = await api('events.php?action=list');
  EVENTS = list.ok ? list.data : [];
  return me;
}

/* Show the result of an action, then reload the data */
async function done(result, okMessage) {
  if (!result.ok) { toast(result.data.error || 'Something went wrong.', 'err'); return false; }
  if (okMessage) toast(okMessage);
  await refresh();
  return true;
}
