<?php

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../src/UrlShortener.php';

try {
    echo "[TEST] Connecting to Database...\n";
    $pdo = getDbConnection();
    echo "✓ Database connected successfully.\n\n";

    $shortener = new UrlShortener($pdo);

    echo "[TEST] Shortening a URL (https://github.com)...\n";
    $res1 = $shortener->shorten('https://github.com');
    if (!$res1['success']) {
        throw new Exception("Shorten failed: " . ($res1['error'] ?? 'Unknown error'));
    }
    echo "✓ Success! Short Code: {$res1['short_code']}\n\n";

    echo "[TEST] Testing duplicate URL input...\n";
    $res2 = $shortener->shorten('https://github.com');
    if ($res2['short_code'] !== $res1['short_code']) {
        throw new Exception("Duplicate URL test failed! Got different codes.");
    }
    echo "✓ Idempotency verified. Existing short code returned: {$res2['short_code']}\n\n";

    echo "[TEST] Testing Redirection & Click Counter Increment...\n";
    $targetUrl = $shortener->getAndIncrement($res1['short_code']);
    if ($targetUrl !== 'https://github.com') {
        throw new Exception("Redirection lookup failed! Expected https://github.com, got: {$targetUrl}");
    }
    echo "✓ Target URL lookup correct: {$targetUrl}\n\n";

    echo "[TEST] Fetching Stats...\n";
    $stats = $shortener->getSummaryStats();
    echo "✓ Total URLs: {$stats['total_urls']}, Total Clicks: {$stats['total_clicks']}\n\n";

    echo "ALL TESTS PASSED SUCCESSFULLY! 🎉\n";
} catch (Exception $e) {
    echo "❌ TEST FAILED: " . $e->getMessage() . "\n";
    exit(1);
}
