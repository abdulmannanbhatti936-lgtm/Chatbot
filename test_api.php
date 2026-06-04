<?php
require_once 'config.php';

$model = 'gemini-1.5-flash';
$url = API_BASE_URL . $model . ':generateContent?key=' . API_KEY;

echo "Testing URL: $url\n\n";

$payload = [
    'contents' => [
        [
            'parts' => [['text' => 'Hello, are you working?']]
        ]
    ]
];

$ch = curl_init($url);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

echo "HTTP Code: $httpCode\n";
echo "Response: $response\n";

if (curl_errno($ch)) {
    echo "CURL Error: " . curl_error($ch) . "\n";
}

curl_close($ch);
?>
