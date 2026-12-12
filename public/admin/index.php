<?php
// Serve the same React application for the /admin route without relying on mod_rewrite.
$index = dirname(__DIR__) . '/index.html';
if (is_file($index)) {
    readfile($index);
    exit;
}
http_response_code(404);
echo 'NaukriGhar application entry point not found.';
