/* XML AJAX: request the XML feed with XMLHttpRequest and parse it into objects. */
function loadXml(url) {
  return new Promise(function (resolve, reject) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url);
    xhr.onload = function () {
      var doc = xhr.responseXML;
      if (xhr.status === 200 && doc && !doc.querySelector('parsererror')) resolve(doc);
      else reject(new Error('Invalid XML response'));
    };
    xhr.onerror = function () { reject(new Error('Network error')); };
    xhr.send();
  });
}

function parseEvents(doc) {
  return Array.from(doc.getElementsByTagName('event')).map(function (node) {
    function text(name) {
      var el = node.getElementsByTagName(name)[0];
      return el ? el.textContent : '';
    }
    var mine = node.getElementsByTagName('mine')[0];
    return {
      id: Number(node.getAttribute('id')), title: text('title'), cat: text('cat'), date: text('date'),
      start: text('start'), status: text('status'), mine: mine ? mine.getAttribute('status') : null
    };
  });
}
