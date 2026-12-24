<?php
// XML data interchange: the events the current user may see, as an XML document.
require __DIR__ . '/../includes/events.php';
require_method('GET');

$doc = new DOMDocument('1.0', 'UTF-8');
$doc->formatOutput = true;
$root = $doc->appendChild($doc->createElement('events'));

// createTextNode escapes special characters for us
$add = function (DOMElement $parent, string $name, $value) use ($doc): void {
    $clean = preg_replace('/[^\x{9}\x{A}\x{D}\x{20}-\x{D7FF}\x{E000}-\x{FFFD}\x{10000}-\x{10FFFF}]/u', '', (string) $value);
    $parent->appendChild($doc->createElement($name))->appendChild($doc->createTextNode($clean));
};

foreach (visible_events(current_user()) as $e) {
    $node = $root->appendChild($doc->createElement('event'));
    $node->setAttribute('id', (string) $e['id']);
    foreach (['title', 'desc', 'cat', 'faculty', 'date', 'start', 'end', 'hall', 'org', 'capacity', 'taken', 'deadline', 'status'] as $key) {
        $add($node, $key, $e[$key]);
    }
    if ($e['mine']) $node->appendChild($doc->createElement('mine'))->setAttribute('status', $e['mine']['status']);
}

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: no-store');
echo $doc->saveXML();
