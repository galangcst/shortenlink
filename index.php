<?php

session_start();

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/src/UrlShortener.php';

// Generate CSRF Token
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$db = getDbConnection();
$shortener = new UrlShortener($db);

// Base App URL calculation
$protocol = isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'] ?? 'localhost:8000';
$appUrl = rtrim($_ENV['APP_URL'] ?? "{$protocol}://{$host}", '/');

// Handle Redirection Routing (via ?c=code or URI path)
$redirectCode = $_GET['c'] ?? null;

if (!$redirectCode) {
    $requestUri = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
    $path = trim($requestUri, '/');
    if (!empty($path) && preg_match('/^[a-zA-Z0-9]{4,10}$/', $path) && $path !== 'index.php') {
        $redirectCode = $path;
    }
}

if ($redirectCode) {
    $originalUrl = $shortener->getAndIncrement($redirectCode);
    if ($originalUrl) {
        header("Location: " . $originalUrl, true, 302);
        exit;
    } else {
        $error404 = true;
    }
}

// Handle Form Submission for Shortening URL
$resultMessage = null;
$createdShortLink = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'shorten') {
    // Validate CSRF
    if (!isset($_POST['csrf_token']) || !hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'])) {
        $resultMessage = ['type' => 'danger', 'text' => 'Sesi tidak valid (CSRF mismatch). Silakan coba lagi.'];
    } else {
        $urlInput = $_POST['url'] ?? '';
        $res = $shortener->shorten($urlInput);

        if ($res['success']) {
            $shortCode = $res['short_code'];
            $createdShortLink = "{$appUrl}/{$shortCode}";
            $msgText = $res['is_existing'] 
                ? 'URL ini sudah pernah dipendekkan sebelumnya.' 
                : 'Berhasil memendekkan URL!';
            $resultMessage = ['type' => 'success', 'text' => $msgText];
        } else {
            $resultMessage = ['type' => 'danger', 'text' => $res['error']];
        }
    }
}

// Fetch dashboard data
$recentUrls = $shortener->getRecentUrls(10);
$stats = $shortener->getSummaryStats();

?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Shortify - Modern URL Shortener</title>
    <meta name="description" content="Platform pemendek URL modern, cepat, aman, dan estetik dengan analitik real-time.">
    <!-- Google Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        :root {
            --bg-color: #0b0f19;
            --card-bg: rgba(18, 24, 38, 0.75);
            --card-border: rgba(255, 255, 255, 0.08);
            --primary: #6366f1;
            --primary-hover: #4f46e5;
            --accent: #8b5cf6;
            --accent-cyan: #06b6d4;
            --text-main: #f8fafc;
            --text-muted: #94a3b8;
            --success: #10b981;
            --danger: #ef4444;
            --radius-lg: 16px;
            --radius-md: 12px;
            --shadow-glow: 0 0 35px rgba(99, 102, 241, 0.25);
        }

        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
        }

        body {
            background-color: var(--bg-color);
            color: var(--text-main);
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            overflow-x: hidden;
            background-image: 
                radial-gradient(circle at 15% 20%, rgba(99, 102, 241, 0.15) 0%, transparent 45%),
                radial-gradient(circle at 85% 75%, rgba(139, 92, 246, 0.12) 0%, transparent 50%),
                radial-gradient(circle at 50% 50%, rgba(6, 182, 212, 0.08) 0%, transparent 60%);
        }

        /* Navbar */
        header {
            border-bottom: 1px solid var(--card-border);
            backdrop-filter: blur(12px);
            position: sticky;
            top: 0;
            z-index: 100;
            background: rgba(11, 15, 25, 0.8);
        }

        .navbar {
            max-width: 1100px;
            margin: 0 auto;
            padding: 18px 24px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .logo {
            font-size: 1.4rem;
            font-weight: 800;
            display: flex;
            align-items: center;
            gap: 10px;
            color: #fff;
            text-decoration: none;
        }

        .logo-icon {
            width: 36px;
            height: 36px;
            background: linear-gradient(135deg, var(--primary), var(--accent));
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 15px rgba(99, 102, 241, 0.4);
        }

        .badge-tag {
            font-size: 0.75rem;
            padding: 4px 10px;
            border-radius: 20px;
            background: rgba(99, 102, 241, 0.15);
            color: #818cf8;
            border: 1px solid rgba(99, 102, 241, 0.3);
            font-weight: 600;
        }

        /* Main Container */
        main {
            max-width: 1100px;
            margin: 0 auto;
            padding: 40px 24px 80px;
            flex: 1;
            width: 100%;
        }

        /* 404 Error State */
        .error-404-box {
            text-align: center;
            padding: 80px 20px;
            background: var(--card-bg);
            border: 1px solid var(--card-border);
            border-radius: var(--radius-lg);
            backdrop-filter: blur(16px);
            margin-top: 40px;
        }

        .error-404-box h1 {
            font-size: 4rem;
            background: linear-gradient(135deg, #ef4444, #f97316);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin-bottom: 12px;
        }

        /* Hero Section */
        .hero {
            text-align: center;
            margin-bottom: 40px;
        }

        .hero h1 {
            font-size: 2.8rem;
            font-weight: 800;
            line-height: 1.25;
            margin-bottom: 16px;
            letter-spacing: -0.02em;
        }

        .gradient-text {
            background: linear-gradient(135deg, #818cf8, #c084fc, #38bdf8);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }

        .hero p {
            font-size: 1.1rem;
            color: var(--text-muted);
            max-width: 600px;
            margin: 0 auto;
        }

        /* Shortener Form Card */
        .shortener-card {
            background: var(--card-bg);
            border: 1px solid var(--card-border);
            border-radius: var(--radius-lg);
            padding: 32px;
            backdrop-filter: blur(16px);
            box-shadow: var(--shadow-glow);
            margin-bottom: 40px;
            position: relative;
        }

        .form-group {
            display: flex;
            gap: 12px;
            flex-wrap: wrap;
        }

        .input-wrapper {
            flex: 1;
            min-width: 280px;
            position: relative;
        }

        .url-input {
            width: 100%;
            padding: 16px 20px;
            border-radius: var(--radius-md);
            border: 1px solid rgba(255, 255, 255, 0.12);
            background: rgba(15, 23, 42, 0.8);
            color: var(--text-main);
            font-size: 1rem;
            outline: none;
            transition: all 0.3s ease;
        }

        .url-input:focus {
            border-color: var(--primary);
            box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.25);
        }

        .btn-submit {
            padding: 16px 32px;
            border-radius: var(--radius-md);
            border: none;
            background: linear-gradient(135deg, var(--primary), var(--accent));
            color: #fff;
            font-weight: 700;
            font-size: 1rem;
            cursor: pointer;
            transition: all 0.3s ease;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            box-shadow: 0 4px 20px rgba(99, 102, 241, 0.35);
        }

        .btn-submit:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 25px rgba(99, 102, 241, 0.5);
            background: linear-gradient(135deg, #4f46e5, #7c3aed);
        }

        /* Result Display Box */
        .result-box {
            margin-top: 24px;
            padding: 20px;
            background: rgba(16, 185, 129, 0.08);
            border: 1px solid rgba(16, 185, 129, 0.25);
            border-radius: var(--radius-md);
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 16px;
            animation: fadeIn 0.4s ease-out;
        }

        .result-url-info {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }

        .short-link-result {
            font-size: 1.25rem;
            font-weight: 700;
            color: #34d399;
            text-decoration: none;
        }

        .original-link-preview {
            font-size: 0.85rem;
            color: var(--text-muted);
            max-width: 450px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .action-btns {
            display: flex;
            gap: 8px;
        }

        .btn-action {
            padding: 10px 18px;
            border-radius: 8px;
            border: 1px solid rgba(255, 255, 255, 0.15);
            background: rgba(255, 255, 255, 0.06);
            color: var(--text-main);
            font-weight: 600;
            font-size: 0.875rem;
            cursor: pointer;
            transition: all 0.2s ease;
            display: flex;
            align-items: center;
            gap: 6px;
            text-decoration: none;
        }

        .btn-action:hover {
            background: rgba(255, 255, 255, 0.15);
            border-color: rgba(255, 255, 255, 0.3);
        }

        /* Stats Counter Grid */
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
            gap: 20px;
            margin-bottom: 40px;
        }

        .stat-card {
            background: var(--card-bg);
            border: 1px solid var(--card-border);
            border-radius: var(--radius-md);
            padding: 20px;
            backdrop-filter: blur(12px);
            display: flex;
            align-items: center;
            gap: 16px;
        }

        .stat-icon {
            width: 48px;
            height: 48px;
            border-radius: 12px;
            background: rgba(99, 102, 241, 0.15);
            color: var(--primary);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.5rem;
        }

        .stat-content h3 {
            font-size: 1.6rem;
            font-weight: 800;
            color: #fff;
        }

        .stat-content p {
            font-size: 0.85rem;
            color: var(--text-muted);
        }

        /* Table & Dashboard Section */
        .dashboard-section {
            background: var(--card-bg);
            border: 1px solid var(--card-border);
            border-radius: var(--radius-lg);
            padding: 28px;
            backdrop-filter: blur(16px);
        }

        .section-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
        }

        .section-title {
            font-size: 1.25rem;
            font-weight: 700;
        }

        .table-responsive {
            width: 100%;
            overflow-x: auto;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            text-align: left;
        }

        th {
            padding: 12px 16px;
            font-size: 0.8rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: var(--text-muted);
            border-bottom: 1px solid var(--card-border);
        }

        td {
            padding: 16px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.04);
            font-size: 0.9rem;
        }

        tr:last-child td {
            border-bottom: none;
        }

        .click-badge {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 4px 10px;
            border-radius: 12px;
            background: rgba(56, 189, 248, 0.12);
            color: #38bdf8;
            font-weight: 700;
            font-size: 0.8rem;
        }

        /* Toast notification */
        #toast {
            position: fixed;
            bottom: 24px;
            right: 24px;
            background: var(--primary);
            color: #fff;
            padding: 12px 24px;
            border-radius: 10px;
            font-weight: 600;
            box-shadow: 0 10px 25px rgba(0,0,0,0.3);
            opacity: 0;
            transform: translateY(20px);
            transition: all 0.3s ease;
            pointer-events: none;
            z-index: 1000;
        }

        #toast.show {
            opacity: 1;
            transform: translateY(0);
        }

        /* QR Code Modal */
        .modal-backdrop {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.7);
            backdrop-filter: blur(6px);
            display: flex;
            align-items: center;
            justify-content: center;
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.3s ease;
            z-index: 2000;
        }

        .modal-backdrop.active {
            opacity: 1;
            pointer-events: auto;
        }

        .modal-card {
            background: #151c2c;
            border: 1px solid var(--card-border);
            border-radius: var(--radius-lg);
            padding: 32px;
            max-width: 380px;
            width: 90%;
            text-align: center;
            box-shadow: var(--shadow-glow);
        }

        .qr-image {
            width: 200px;
            height: 200px;
            margin: 20px auto;
            border-radius: 12px;
            background: #fff;
            padding: 10px;
        }

        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(8px); }
            to { opacity: 1; transform: translateY(0); }
        }

        /* Responsive */
        @media (max-width: 640px) {
            .hero h1 { font-size: 2rem; }
            .form-group { flex-direction: column; }
            .url-input, .btn-submit { width: 100%; }
        }
    </style>
</head>
<body>

    <header>
        <div class="navbar">
            <a href="index.php" class="logo">
                <div class="logo-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                    </svg>
                </div>
                Shortify
            </a>
            <span class="badge-tag">PHP Native v8.5</span>
        </div>
    </header>

    <main>
        <?php if (isset($error404) && $error404): ?>
            <div class="error-404-box">
                <h1>404</h1>
                <h2>Tautan Tidak Ditemukan</h2>
                <p style="color: var(--text-muted); margin: 12px 0 24px;">Link pendek yang Anda tuju mungkin sudah kedaluwarsa atau tidak pernah ada.</p>
                <a href="index.php" class="btn-submit" style="display: inline-flex; text-decoration: none;">Kembali ke Beranda</a>
            </div>
        <?php else: ?>

            <section class="hero">
                <h1>Pemendek Link Super Cepat &amp; <span class="gradient-text">Estetik</span></h1>
                <p>Ubah URL panjang dan rumit menjadi tautan pendek yang rapi, mudah dibagikan, serta terlacak secara real-time.</p>
            </section>

            <section class="shortener-card">
                <form action="index.php" method="POST">
                    <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($_SESSION['csrf_token']) ?>">
                    <input type="hidden" name="action" value="shorten">

                    <div class="form-group">
                        <div class="input-wrapper">
                            <input type="text" name="url" class="url-input" placeholder="Tempelkan URL panjang di sini (contoh: https://example.com/halaman-panjang)..." required autocomplete="off">
                        </div>
                        <button type="submit" class="btn-submit">
                            <span>Pendekkan Link</span>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                <line x1="5" y1="12" x2="19" y2="12"></line>
                                <polyline points="12 5 19 12 12 19"></polyline>
                            </svg>
                        </button>
                    </div>
                </form>

                <?php if ($resultMessage): ?>
                    <div style="margin-top: 16px; padding: 12px 16px; border-radius: 8px; font-size: 0.9rem; background: <?= $resultMessage['type'] === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)' ?>; color: <?= $resultMessage['type'] === 'success' ? '#34d399' : '#f87171' ?>; border: 1px solid <?= $resultMessage['type'] === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)' ?>;">
                        <?= htmlspecialchars($resultMessage['text']) ?>
                    </div>
                <?php endif; ?>

                <?php if ($createdShortLink): ?>
                    <div class="result-box">
                        <div class="result-url-info">
                            <a href="<?= htmlspecialchars($createdShortLink) ?>" target="_blank" class="short-link-result" id="generatedShortLink">
                                <?= htmlspecialchars($createdShortLink) ?>
                            </a>
                            <span class="original-link-preview">Tujuan: <?= htmlspecialchars($urlInput) ?></span>
                        </div>
                        <div class="action-btns">
                            <button class="btn-action" onclick="copyToClipboard('<?= htmlspecialchars($createdShortLink) ?>')">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                                Salin
                            </button>
                            <button class="btn-action" onclick="openQrModal('<?= htmlspecialchars($createdShortLink) ?>')">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
                                Kode QR
                            </button>
                        </div>
                    </div>
                <?php endif; ?>
            </section>

            <!-- Stats Grid -->
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon">🔗</div>
                    <div class="stat-content">
                        <h3><?= number_format($stats['total_urls']) ?></h3>
                        <p>Total Link Dipendekkan</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="color: #38bdf8; background: rgba(56, 189, 248, 0.15);">👆</div>
                    <div class="stat-content">
                        <h3><?= number_format($stats['total_clicks']) ?></h3>
                        <p>Total Pengunjung (Klik)</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="color: #c084fc; background: rgba(192, 132, 252, 0.15);">⚡</div>
                    <div class="stat-content">
                        <h3>100% Native</h3>
                        <p>Kecepatan Tinggi PDO MySQL</p>
                    </div>
                </div>
            </div>

            <!-- Recent Links Section -->
            <section class="dashboard-section">
                <div class="section-header">
                    <h2 class="section-title">Link Terbaru</h2>
                    <span style="font-size: 0.85rem; color: var(--text-muted);">Terakhir dikunjungi/dibuat</span>
                </div>

                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>URL Asli</th>
                                <th>Link Pendek</th>
                                <th>Klik</th>
                                <th>Dibuat Pada</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php if (empty($recentUrls)): ?>
                                <tr>
                                    <td colspan="5" style="text-align: center; color: var(--text-muted); padding: 30px;">
                                        Belum ada link yang dipendekkan. Buat link pertama Anda di atas!
                                    </td>
                                </tr>
                            <?php else: ?>
                                <?php foreach ($recentUrls as $row): ?>
                                    <?php $fullShortUrl = "{$appUrl}/{$row['short_code']}"; ?>
                                    <tr>
                                        <td style="max-width: 280px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="<?= htmlspecialchars($row['original_url']) ?>">
                                            <a href="<?= htmlspecialchars($row['original_url']) ?>" target="_blank" style="color: var(--text-main); text-decoration: none;">
                                                <?= htmlspecialchars($row['original_url']) ?>
                                            </a>
                                        </td>
                                        <td>
                                            <a href="<?= htmlspecialchars($fullShortUrl) ?>" target="_blank" style="color: #818cf8; font-weight: 600; text-decoration: none;">
                                                <?= htmlspecialchars($row['short_code']) ?>
                                            </a>
                                        </td>
                                        <td>
                                            <span class="click-badge">
                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                                                <?= number_format($row['clicks']) ?>
                                            </span>
                                        </td>
                                        <td style="color: var(--text-muted);">
                                            <?= date('d M Y, H:i', strtotime($row['created_at'])) ?>
                                        </td>
                                        <td>
                                            <button class="btn-action" style="padding: 6px 12px; font-size: 0.8rem;" onclick="copyToClipboard('<?= htmlspecialchars($fullShortUrl) ?>')">
                                                Salin
                                            </button>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            <?php endif; ?>
                        </tbody>
                    </table>
                </div>
            </section>

        <?php endif; ?>
    </main>

    <!-- Toast Notification -->
    <div id="toast">Link berhasil disalin ke clipboard!</div>

    <!-- QR Code Modal -->
    <div class="modal-backdrop" id="qrModal" onclick="closeQrModal(event)">
        <div class="modal-card" onclick="event.stopPropagation()">
            <h3 style="color: #fff; margin-bottom: 8px;">Kode QR Tautan</h3>
            <p style="font-size: 0.85rem; color: var(--text-muted);">Pindai menggunakan kamera smartphone Anda</p>
            <img src="" alt="QR Code" id="qrImage" class="qr-image">
            <button class="btn-submit" style="width: 100%; margin-top: 12px; padding: 12px;" onclick="closeQrModal()">Tutup</button>
        </div>
    </div>

    <script>
        function copyToClipboard(text) {
            navigator.clipboard.writeText(text).then(() => {
                const toast = document.getElementById('toast');
                toast.classList.add('show');
                setTimeout(() => {
                    toast.classList.remove('show');
                }, 2500);
            }).catch(err => {
                console.error('Failed to copy: ', err);
            });
        }

        function openQrModal(url) {
            const qrImg = document.getElementById('qrImage');
            qrImg.src = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(url);
            document.getElementById('qrModal').classList.add('active');
        }

        function closeQrModal() {
            document.getElementById('qrModal').classList.remove('active');
        }
    </script>
</body>
</html>
