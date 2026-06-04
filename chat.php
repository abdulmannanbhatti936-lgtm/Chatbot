<?php
/**
 * Chat Backend Handler
 * Communicates with Google Gemini API
 */

require_once 'config.php';

// Set headers for JSON response
header('Content-Type: application/json');

// Get POST data
$inputData = json_decode(file_get_contents('php://input'), true);

if (!$inputData || !isset($inputData['messages'])) {
    echo json_encode(['error' => 'Invalid request data. Please provide messages.']);
    exit;
}

$userMessages = $inputData['messages'];
$requestedModel = isset($inputData['model']) ? $inputData['model'] : DEFAULT_MODEL;

// Format messages for Gemini API
// Gemini roles: 'user' and 'model'
$geminiContents = [];
foreach ($userMessages as $msg) {
    if ($msg['role'] === 'system') continue; // Gemini doesn't have a direct 'system' role in contents, though it can be handled via systemInstruction
    
    $role = ($msg['role'] === 'assistant' || $msg['role'] === 'ai') ? 'model' : 'user';
    $geminiContents[] = [
        'role' => $role,
        'parts' => [['text' => $msg['content']]]
    ];
}

// Construct Gemini URL
$apiUrl = API_BASE_URL . $requestedModel . ':generateContent?key=' . API_KEY;

// Initialize cURL
$ch = curl_init($apiUrl);

$payload = [
    'contents' => $geminiContents,
    'generationConfig' => [
        'temperature' => 0.7,
        'maxOutputTokens' => 2048,
    ]
];

curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 30);

// Execute request
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if (curl_errno($ch)) {
    echo json_encode(['error' => 'Server Error: ' . curl_error($ch)]);
    curl_close($ch);
    exit;
}

curl_close($ch);

$result = json_decode($response, true);

// Handle errors or return response
if ($httpCode !== 200) {
    echo json_encode([
        'error' => 'API Error (HTTP ' . $httpCode . ')',
        'details' => $result
    ]);
} else {
    // Standardize Gemini response to a simpler format for our frontend
    if (isset($result['candidates'][0]['content']['parts'][0]['text'])) {
        $aiText = $result['candidates'][0]['content']['parts'][0]['text'];
        echo json_encode([
            'choices' => [
                [
                    'message' => [
                        'role' => 'assistant',
                        'content' => $aiText
                    ]
                ]
            ]
        ]);
    } else {
        echo json_encode(['error' => 'Unexpected API response structure.', 'raw' => $result]);
    }
}
?>
