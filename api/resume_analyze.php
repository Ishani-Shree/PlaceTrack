<?php
require_once 'cors.php';
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

// ── Validate upload ───────────────────────────────────────────────────────────
if (!isset($_FILES['resume']) || $_FILES['resume']['error'] !== UPLOAD_ERR_OK) {
    $code = $_FILES['resume']['error'] ?? -1;
    http_response_code(400);
    echo json_encode(['error' => "Upload error (code $code). Max size: 5 MB."]);
    exit;
}

$file    = $_FILES['resume'];
$tmpPath = $file['tmp_name'];
$origName = basename($file['name']);
$ext     = strtolower(pathinfo($origName, PATHINFO_EXTENSION));

if (!in_array($ext, ['pdf', 'doc', 'docx'], true)) {
    http_response_code(400);
    echo json_encode(['error' => 'Only PDF and DOCX files are supported.']);
    exit;
}

// ── Extract text ──────────────────────────────────────────────────────────────
$resumeText = ($ext === 'docx') ? extractDocx($tmpPath) : extractPdf($tmpPath);
$resumeText = trim($resumeText);

if (strlen($resumeText) < 30) {
    $resumeText = "(Could not extract text from $origName — please ensure it is not a scanned image PDF.)";
}

// ── Check API key ─────────────────────────────────────────────────────────────
if (!defined('CLAUDE_API_KEY') || CLAUDE_API_KEY === '') {
    http_response_code(503);
    echo json_encode([
        'error' => 'AI analysis is not configured. Open api/config.php and add your Anthropic API key.'
    ]);
    exit;
}

// ── Call Claude API ───────────────────────────────────────────────────────────
$result = callClaude($resumeText, $origName);
echo json_encode($result);

// ─────────────────────────────────────────────────────────────────────────────

function extractPdf(string $path): string {
    // Try pdftotext (poppler-utils) — available on most Linux servers
    if (function_exists('shell_exec')) {
        $out = shell_exec('pdftotext ' . escapeshellarg($path) . ' - 2>/dev/null');
        if ($out && strlen(trim($out)) > 50) {
            return substr(trim($out), 0, 10000);
        }
    }

    // PHP-native fallback: parse PDF text objects
    $raw = file_get_contents($path);
    $text = '';
    // Extract text between BT ... ET blocks
    if (preg_match_all('/BT([\s\S]*?)ET/', $raw, $blocks)) {
        foreach ($blocks[1] as $block) {
            // Tj / TJ operators
            preg_match_all('/\(((?:[^()\\\\]|\\\\.)*)\)\s*Tj/', $block, $m1);
            if (!empty($m1[1])) $text .= implode(' ', $m1[1]) . ' ';
            preg_match_all('/\[((?:[^\[\]]|\[[^\[\]]*\])*)\]\s*TJ/', $block, $m2);
            foreach (($m2[1] ?? []) as $tj) {
                preg_match_all('/\(([^)]*)\)/', $tj, $strs);
                if (!empty($strs[1])) $text .= implode(' ', $strs[1]) . ' ';
            }
        }
    }
    $text = preg_replace('/\\\\[nrft]/', ' ', $text);
    $text = preg_replace('/\s+/', ' ', $text);

    if (strlen(trim($text)) < 50) {
        // Last-resort: grab printable ASCII sequences (works for uncompressed PDFs)
        preg_match_all('/[A-Za-z][A-Za-z0-9 @.,:\-+\/\(\)]{15,}/', $raw, $words);
        $text = implode("\n", $words[0] ?? []);
    }

    return substr(trim($text), 0, 10000);
}

function extractDocx(string $path): string {
    if (!class_exists('ZipArchive')) return '';
    $zip = new ZipArchive();
    if ($zip->open($path) !== true) return '';
    $xml = $zip->getFromName('word/document.xml');
    $zip->close();
    if (!$xml) return '';
    $text = strip_tags(str_replace(['</w:p>', '</w:r>'], ["\n", ' '], $xml));
    $text = html_entity_decode($text, ENT_QUOTES | ENT_XML1, 'UTF-8');
    return substr(trim(preg_replace('/\s+/', ' ', $text)), 0, 10000);
}

function callClaude(string $resumeText, string $fileName): array {
    $prompt = <<<PROMPT
You are an expert ATS resume analyst and career coach for a college placement cell.

Analyze the resume below and return ONLY a valid JSON object — no markdown, no explanation.

Resume filename: {$fileName}
Resume text:
{$resumeText}

Return this exact JSON structure (fill every field with real analysis):
{
  "atsScore": <integer 0-100>,
  "summary": "<2-3 sentence overall assessment>",
  "breakdown": [
    {"label": "Keyword Match",      "score": <0-100>},
    {"label": "Formatting",         "score": <0-100>},
    {"label": "Grammar & Clarity",  "score": <0-100>},
    {"label": "Readability",        "score": <0-100>},
    {"label": "ATS Compatibility",  "score": <0-100>}
  ],
  "detectedKeywords": [<array of strong keywords/skills found in the resume>],
  "missingKeywords":  [<array of important keywords absent but expected for tech roles>],
  "suggestions": [
    {"text": "<specific actionable improvement>", "priority": "high"},
    {"text": "<specific actionable improvement>", "priority": "high"},
    {"text": "<specific actionable improvement>", "priority": "medium"},
    {"text": "<specific actionable improvement>", "priority": "medium"},
    {"text": "<specific actionable improvement>", "priority": "low"}
  ]
}
PROMPT;

    $payload = json_encode([
        'model'      => 'claude-haiku-4-5-20251001',
        'max_tokens' => 1200,
        'messages'   => [['role' => 'user', 'content' => $prompt]],
    ]);

    if (!function_exists('curl_init')) {
        return ['error' => 'cURL is not available on this server.'];
    }

    $ch = curl_init('https://api.anthropic.com/v1/messages');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $payload,
        CURLOPT_HTTPHEADER     => [
            'Content-Type: application/json',
            'x-api-key: ' . CLAUDE_API_KEY,
            'anthropic-version: 2023-06-01',
        ],
        CURLOPT_TIMEOUT        => 30,
        CURLOPT_SSL_VERIFYPEER => true,
    ]);

    $resp     = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr  = curl_error($ch);
    curl_close($ch);

    if ($curlErr) return ['error' => 'Network error: ' . $curlErr];
    if ($httpCode !== 200) {
        $body = json_decode($resp, true);
        $msg  = $body['error']['message'] ?? "HTTP $httpCode";
        return ['error' => 'Claude API error: ' . $msg];
    }

    $data    = json_decode($resp, true);
    $content = $data['content'][0]['text'] ?? '';

    // Extract JSON from the response
    if (preg_match('/\{[\s\S]+\}/m', $content, $m)) {
        $analysis = json_decode($m[0], true);
        if ($analysis) return $analysis;
    }

    return ['error' => 'Could not parse AI response. Raw: ' . substr($content, 0, 200)];
}
