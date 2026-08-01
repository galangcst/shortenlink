<?php

class UrlShortener {
    private PDO $db;

    public function __construct(PDO $db) {
        $this->db = $db;
    }

    /**
     * Shorten a given destination URL
     */
    public function shorten(string $url): array {
        $url = trim($url);

        // Prepend http:// if missing scheme
        if (!preg_match('#^https?://#i', $url)) {
            $url = 'https://' . $url;
        }

        // Validate URL format
        if (!filter_var($url, FILTER_VALIDATE_URL)) {
            return [
                'success' => false,
                'error' => 'URL tidak valid. Pastikan format URL benar (contoh: https://example.com).'
            ];
        }

        // Check if URL already exists in database
        $stmt = $this->db->prepare('SELECT short_code, original_url FROM urls WHERE original_url = ? LIMIT 1');
        $stmt->execute([$url]);
        $existing = $stmt->fetch();

        if ($existing) {
            return [
                'success' => true,
                'short_code' => $existing['short_code'],
                'original_url' => $existing['original_url'],
                'is_existing' => true
            ];
        }

        // Generate unique short code
        $attempts = 0;
        $maxAttempts = 10;
        $shortCode = '';

        while ($attempts < $maxAttempts) {
            $shortCode = $this->generateRandomCode(6);
            $stmt = $this->db->prepare('SELECT COUNT(*) FROM urls WHERE short_code = ?');
            $stmt->execute([$shortCode]);
            
            if ($stmt->fetchColumn() == 0) {
                break;
            }
            $attempts++;
        }

        if ($attempts >= $maxAttempts) {
            return [
                'success' => false,
                'error' => 'Gagal menggenerasi kode unik. Silakan coba lagi.'
            ];
        }

        // Insert into DB
        $stmt = $this->db->prepare('INSERT INTO urls (original_url, short_code) VALUES (?, ?)');
        $stmt->execute([$url, $shortCode]);

        return [
            'success' => true,
            'short_code' => $shortCode,
            'original_url' => $url,
            'is_existing' => false
        ];
    }

    /**
     * Get original URL by short code and increment click count
     */
    public function getAndIncrement(string $code): ?string {
        $stmt = $this->db->prepare('SELECT id, original_url FROM urls WHERE short_code = ? LIMIT 1');
        $stmt->execute([$code]);
        $row = $stmt->fetch();

        if (!$row) {
            return null;
        }

        // Update click count atomically
        $updateStmt = $this->db->prepare('UPDATE urls SET clicks = clicks + 1 WHERE id = ?');
        $updateStmt->execute([$row['id']]);

        return $row['original_url'];
    }

    /**
     * Fetch recent shortened URLs
     */
    public function getRecentUrls(int $limit = 10): array {
        $stmt = $this->db->prepare('SELECT original_url, short_code, clicks, created_at FROM urls ORDER BY id DESC LIMIT :limit');
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->execute();

        return $stmt->fetchAll();
    }

    /**
     * Get overall statistics
     */
    public function getSummaryStats(): array {
        $stmt = $this->db->query('SELECT COUNT(*) as total_urls, COALESCE(SUM(clicks), 0) as total_clicks FROM urls');
        return $stmt->fetch() ?: ['total_urls' => 0, 'total_clicks' => 0];
    }

    /**
     * Generate random Base62 alphanumeric string
     */
    private function generateRandomCode(int $length = 6): string {
        $chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
        $charLen = strlen($chars);
        $result = '';

        for ($i = 0; $i < $length; $i++) {
            $result .= $chars[random_int(0, $charLen - 1)];
        }

        return $result;
    }
}
