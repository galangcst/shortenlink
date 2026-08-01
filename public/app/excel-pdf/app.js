document.addEventListener('DOMContentLoaded', () => {

    // ─── DOM References ───────────────────────────────────────────────────────
    const dropZone         = document.getElementById('drop-zone');
    const fileInput        = document.getElementById('file-input');
    const browseBtn        = document.getElementById('browse-btn');
    const dropIdleContent  = dropZone.querySelector('.drop-idle-content');
    const filePreview      = document.getElementById('file-preview');
    const previewFilename  = document.getElementById('preview-filename');
    const previewFilesize  = document.getElementById('preview-filesize');
    const removeFileBtn    = document.getElementById('remove-file-btn');
    const uploadForm       = document.getElementById('upload-form');
    const submitBtn        = document.getElementById('submit-btn');
    const loadingOverlay   = document.getElementById('loading-overlay');
    const loadingTitle     = document.getElementById('loading-title');
    const loadingSub       = document.getElementById('loading-sub');
    const progressBarFill  = document.getElementById('progress-bar-fill');
    const toastError       = document.getElementById('toast-error');
    const toastMsg         = document.getElementById('toast-msg');
    const closeToastBtn    = document.getElementById('close-toast-btn');
    const sampleBtns       = document.querySelectorAll('.sample-btn');
    const themeSelect      = document.getElementById('theme-color');
    const printModeSelect  = document.getElementById('print-mode');

    let selectedFile = null;

    // ─── Toast ────────────────────────────────────────────────────────────────
    const showError = (msg) => { toastMsg.textContent = msg; toastError.classList.remove('hidden'); };
    const hideError = ()    => toastError.classList.add('hidden');
    closeToastBtn.addEventListener('click', hideError);

    // ─── File Drop & Browse ───────────────────────────────────────────────────
    browseBtn.addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });

    dropZone.addEventListener('click', (e) => {
        if (!filePreview.classList.contains('hidden')) return;
        if (e.target !== browseBtn) fileInput.click();
    });

    ['dragenter','dragover','dragleave','drop'].forEach(evt =>
        dropZone.addEventListener(evt, e => { e.preventDefault(); e.stopPropagation(); }));

    ['dragenter','dragover'].forEach(evt =>
        dropZone.addEventListener(evt, () => dropZone.classList.add('dragover')));

    ['dragleave','drop'].forEach(evt =>
        dropZone.addEventListener(evt, () => dropZone.classList.remove('dragover')));

    dropZone.addEventListener('drop', e => {
        const f = e.dataTransfer.files[0];
        if (f) handleFileSelection(f);
    });

    fileInput.addEventListener('change', e => {
        if (e.target.files[0]) handleFileSelection(e.target.files[0]);
    });

    // ─── File Validation ─────────────────────────────────────────────────────
    function handleFileSelection(file) {
        hideError();
        const ext = file.name.split('.').pop().toLowerCase();
        if (ext !== 'xlsx') {
            showError('Sistem hanya menerima file Excel berformat .xlsx');
            return resetFileSelection();
        }
        if (file.size > 15 * 1024 * 1024) {
            showError('Ukuran file terlalu besar. Maksimal 15 MB.');
            return resetFileSelection();
        }
        selectedFile = file;
        previewFilename.textContent = file.name;
        previewFilesize.innerHTML = `<i class="fa-solid fa-hard-drive"></i> ${formatBytes(file.size)}`;
        dropIdleContent.classList.add('hidden');
        filePreview.classList.remove('hidden');
        submitBtn.removeAttribute('disabled');
    }

    removeFileBtn.addEventListener('click', (e) => { e.stopPropagation(); resetFileSelection(); });

    function resetFileSelection() {
        selectedFile = null;
        fileInput.value = '';
        dropIdleContent.classList.remove('hidden');
        filePreview.classList.add('hidden');
        submitBtn.setAttribute('disabled', 'true');
    }

    function formatBytes(bytes) {
        if (!bytes) return '0 Bytes';
        const k = 1024, sizes = ['Bytes','KB','MB','GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }

    // ─── Sample Loader ────────────────────────────────────────────────────────
    sampleBtns.forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const map = { neat: '01_neat_clean.xlsx', messy: '02_messy_margins_empty_rows.xlsx', wide: '03_very_wide_table.xlsx' };
            const filename = map[btn.dataset.sample];
            if (!filename) return;
            try {
                let res = await fetch(`datasets/${filename}`);
                if (!res.ok) res = await fetch(`../datasets/${filename}`);
                if (!res.ok) throw new Error('not found');
                const blob = await res.blob();
                handleFileSelection(new File([blob], filename, { type: blob.type }));
            } catch {
                showError('Gagal memuat sample. Silakan unggah file Anda sendiri.');
            }
        });
    });

    // ─── Submit ───────────────────────────────────────────────────────────────
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!selectedFile) return;
        hideError();
        showLoading('Membaca file Excel...', 'Mempersiapkan mesin AI...');
        try {
            await processExcel(selectedFile);
        } catch (err) {
            hideLoading();
            showError(err.message || 'Terjadi kesalahan saat memproses file Excel.');
        }
    });

    // ─── Loading Helpers ──────────────────────────────────────────────────────
    function showLoading(title, sub) {
        loadingOverlay.classList.remove('hidden');
        if (loadingTitle) loadingTitle.textContent = title;
        if (loadingSub)   loadingSub.textContent   = sub;
        progressBarFill.style.width = '5%';
        for (let i = 1; i <= 4; i++) setStep(i, 'pending');
    }

    function hideLoading() { loadingOverlay.classList.add('hidden'); }

    function setStep(n, state) {
        const el   = document.getElementById(`step-${n}`);
        const icon = el?.querySelector('.step-icon');
        if (!el || !icon) return;
        el.className = `step-item ${state}`;
        if (state === 'pending')   icon.className = 'fa-regular fa-circle step-icon';
        if (state === 'active')    icon.className = 'fa-solid fa-circle-notch fa-spin step-icon';
        if (state === 'completed') icon.className = 'fa-solid fa-circle-check step-icon';
    }

    function setProgress(pct, stepDone, stepActive, title, sub) {
        progressBarFill.style.width = pct + '%';
        if (stepDone)   setStep(stepDone, 'completed');
        if (stepActive) setStep(stepActive, 'active');
        if (loadingTitle && title) loadingTitle.textContent = title;
        if (loadingSub   && sub)   loadingSub.textContent   = sub;
    }

    // ─── Core Excel Processing ────────────────────────────────────────────────
    async function processExcel(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = () => reject(new Error('Gagal membaca file.'));
            reader.onload  = async (e) => {
                try {
                    // STEP 1 — Parse Excel
                    setStep(1, 'active');
                    setProgress(20, null, 1, 'Membaca file Excel...', 'Mem-parsing struktur workbook');

                    const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
                    if (!wb.SheetNames.length) throw new Error('File Excel tidak memiliki sheet.');

                    const sheetName = wb.SheetNames[0];
                    const ws        = wb.Sheets[sheetName];
                    const raw       = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
                    if (!raw.length) throw new Error('Sheet pertama tidak memiliki data.');

                    // STEP 2 — Clean
                    setProgress(40, 1, 2, 'Membersihkan data...', 'Mendeteksi baris & kolom kosong');
                    await sleep(80);

                    const { headers, rows } = cleanData(raw);
                    if (!headers.length) throw new Error('Tidak ada kolom valid setelah pembersihan.');
                    if (!rows.length)    throw new Error('Tidak ada baris data setelah pembersihan.');

                    // STEP 3 — AI Analyze
                    setProgress(60, 2, 3, 'Analisis AI berjalan...', 'Mendeteksi tipe data & menentukan layout optimal');
                    await sleep(80);

                    const analysis = analyzeColumns(headers, rows);

                    // STEP 4 — Build PDF
                    setProgress(80, 3, 4, 'Membuat PDF...', 'Menyusun dokumen akhir');
                    await sleep(80);

                    const mode  = printModeSelect?.value ?? 'autofit';
                    const theme = getThemeColor(themeSelect?.value ?? 'blue');

                    buildPDF({ file, sheetName, headers, rows, analysis, mode, theme });

                    setProgress(100, 4, null, 'Selesai!', 'Dokumen PDF berhasil dibuat');
                    await sleep(500);
                    hideLoading();
                    resetFileSelection();
                    resolve(true);

                } catch (err) { reject(err); }
            };
            reader.readAsArrayBuffer(file);
        });
    }

    // ─── Step 2: Data Cleaner ─────────────────────────────────────────────────
    function cleanData(raw) {
        // Remove fully empty rows
        let cleaned = raw.filter(row =>
            row.some(c => c !== null && c !== undefined && String(c).trim() !== '')
        );
        if (!cleaned.length) return { headers: [], rows: [] };

        // Find data block: skip leading empty rows to find the header row
        // Heuristic: header row has the most non-empty cells
        let headerRowIdx = 0;
        let maxFilled = 0;
        for (let i = 0; i < Math.min(cleaned.length, 10); i++) {
            const filled = cleaned[i].filter(c => c !== '' && c !== null && c !== undefined).length;
            if (filled > maxFilled) { maxFilled = filled; headerRowIdx = i; }
        }

        const allRows = cleaned.slice(headerRowIdx);

        // Find max columns
        const maxCols = Math.max(...allRows.map(r => r.length));

        // Remove entirely empty columns
        const validCols = [];
        for (let c = 0; c < maxCols; c++) {
            const hasData = allRows.some(r => r[c] !== undefined && r[c] !== null && String(r[c]).trim() !== '');
            if (hasData) validCols.push(c);
        }

        const matrix  = allRows.map(r => validCols.map(c => (r[c] ?? '')));
        const headers = matrix[0].map((v, i) => {
            const s = String(v).trim();
            return s !== '' ? s : `Kolom ${i + 1}`;
        });

        // Sanitize body rows: normalize numbers, clean NaN strings
        const rows = matrix.slice(1).map(row =>
            row.map(cell => {
                if (cell === null || cell === undefined) return '';
                const s = String(cell).trim();
                if (s.toLowerCase() === 'nan' || s.toLowerCase() === 'none') return '';
                // Format large numbers with thousand separator
                if (typeof cell === 'number' && !isNaN(cell)) {
                    if (Number.isInteger(cell)) return cell.toLocaleString('id-ID');
                    return parseFloat(cell.toFixed(4)).toLocaleString('id-ID');
                }
                return s;
            })
        );

        return { headers, rows };
    }

    // ─── Step 3: AI Column Analyzer ───────────────────────────────────────────
    function analyzeColumns(headers, rows) {
        const cols = headers.map((header, idx) => {
            const values   = rows.map(r => String(r[idx] ?? '').trim()).filter(v => v !== '');
            const hLow     = header.toLowerCase();

            // --- Detect type by header name first (high confidence) ---
            if (/\b(no|no\.|nomor|urut|#)\b/.test(hLow))
                return mkCol(idx, header, 'number',   'center', 'narrow');
            if (/\b(id|kode|nim|nik|nip|npsn)\b/.test(hLow))
                return mkCol(idx, header, 'id',       'center', 'narrow');
            if (/\b(tanggal|tgl|date|bulan|tahun|waktu)\b/.test(hLow))
                return mkCol(idx, header, 'date',     'center', 'narrow');
            if (/\b(status|kondisi|kategori|jenis|tipe)\b/.test(hLow))
                return mkCol(idx, header, 'category', 'center', 'auto');
            if (/\b(gaji|harga|total|subtotal|biaya|bayar|nominal|omset|pajak|diskon|netto|bruto|pendapatan)\b/.test(hLow))
                return mkCol(idx, header, 'currency', 'right',  'auto');
            if (/\b(persen|persentase|%|rasio|rate)\b/.test(hLow))
                return mkCol(idx, header, 'percent',  'right',  'narrow');
            if (/\b(nama|name|judul|deskripsi|keterangan|catatan|alamat)\b/.test(hLow))
                return mkCol(idx, header, 'text',     'left',   'wide');

            // --- Detect type by analyzing values ---
            if (!values.length) return mkCol(idx, header, 'text', 'left', 'auto');

            const numericValues  = values.filter(v => !isNaN(v.replace(/[.,\s]/g, '')));
            const numericRatio   = numericValues.length / values.length;
            const avgLen         = values.reduce((s, v) => s + v.length, 0) / values.length;
            const maxLen         = Math.max(...values.map(v => v.length));
            const hasCurrency    = values.some(v => /^[Rr][Pp]/.test(v) || v.includes('IDR'));
            const hasPercent     = values.some(v => v.includes('%'));

            if (hasCurrency)                return mkCol(idx, header, 'currency', 'right',  'auto');
            if (hasPercent)                 return mkCol(idx, header, 'percent',  'right',  'narrow');
            if (numericRatio > 0.85)        return mkCol(idx, header, 'number',   'right',  'auto');
            if (avgLen > 40 || maxLen > 60) return mkCol(idx, header, 'longtext', 'left',   'wide');
            if (avgLen > 15)                return mkCol(idx, header, 'text',     'left',   'auto');
                                            return mkCol(idx, header, 'text',     'left',   'narrow');
        });

        // --- Compute proportional width % ---
        const weights = { narrow: 1, auto: 1.6, wide: 2.8 };
        const total   = cols.reduce((s, c) => s + weights[c.sizeHint], 0);
        cols.forEach(c => {
            c.widthPct = Math.round((weights[c.sizeHint] / total) * 92); // 92% — leave 8% for # column
        });

        return { cols };
    }

    function mkCol(idx, header, type, align, sizeHint) {
        return { idx, header, type, align, sizeHint, widthPct: 10 };
    }

    // ─── Step 4: PDF Builder (3 modes) ────────────────────────────────────────
    function buildPDF({ file, sheetName, headers, rows, analysis, mode, theme }) {
        if (mode === 'card')  return buildCardMode({ file, sheetName, headers, rows, analysis, theme });
        if (mode === 'split') return buildSplitMode({ file, sheetName, headers, rows, analysis, theme });
                              return buildAutofitMode({ file, sheetName, headers, rows, analysis, theme });
    }

    // ── Mode 1: Autofit — cerdas memilih portrait vs landscape, font menyesuaikan ──
    function buildAutofitMode({ file, sheetName, headers, rows, analysis, theme }) {
        const n         = headers.length;
        const portrait  = n <= 5;
        const landscape = n > 5;
        const orient    = portrait ? 'p' : 'l';
        const { jsPDF } = window.jspdf;
        const doc       = new jsPDF({ orientation: orient, unit: 'mm', format: 'a4' });

        const pageW  = doc.internal.pageSize.width;
        const pageH  = doc.internal.pageSize.height;
        const margin = 12;
        const usable = pageW - margin * 2;

        // Smart font: target font size so widest possible col stays readable
        const baseFontSize = n > 18 ? 6.5 : n > 12 ? 7.5 : n > 7 ? 9 : 10.5;

        // Column width distribution based on AI analysis
        const colWidths   = buildColWidths(analysis.cols, usable - 10, n); // -10 for # col
        const colStyles   = buildColStyles(analysis.cols, colWidths);

        // Title header
        addDocHeader(doc, margin, pageW,
            `Dokumen: ${file.name.replace('.xlsx','')}`,
            `Sheet: ${sheetName}  ·  ${headers.length} Kolom  ·  ${rows.length} Baris  ·  [AI Auto-Fit Layout]`,
            theme);

        // Table
        doc.autoTable({
            head:    [['#', ...headers]],
            body:    rows.map((r, i) => [i + 1, ...r]),
            startY:  margin + 14,
            margin:  { top: margin + 14, left: margin, right: margin, bottom: margin + 8 },
            tableWidth: 'auto',
            styles: {
                font:         'helvetica',
                fontSize:     baseFontSize,
                cellPadding:  { top: 2.5, right: 3, bottom: 2.5, left: 3 },
                overflow:     'linebreak',
                valign:       'top',
                lineColor:    [203, 213, 225],
                lineWidth:    0.2,
            },
            headStyles:          { fillColor: theme, textColor: 255, fontStyle: 'bold', fontSize: baseFontSize },
            alternateRowStyles:  { fillColor: [248, 250, 252] },
            columnStyles:        colStyles,
            didDrawPage:         (d) => addPageFooter(doc, d, pageW, pageH, margin),
        });

        doc.save(file.name.replace(/\.xlsx$/i, '_AI_rapi.pdf'));
    }

    // ── Mode 2: Split — font tetap 9.5pt, tabel lebar dipecah per chunk halaman ──
    function buildSplitMode({ file, sheetName, headers, rows, analysis, theme }) {
        if (headers.length <= 7) return buildAutofitMode({ file, sheetName, headers, rows, analysis, theme });

        const { jsPDF }   = window.jspdf;
        const doc         = new jsPDF({ orientation: 'l', unit: 'mm', format: 'a4' });
        const pageW       = doc.internal.pageSize.width;
        const pageH       = doc.internal.pageSize.height;
        const margin      = 12;

        // Pin first 2 cols (ID/Name), chunk the rest by 5
        const PIN_COLS   = Math.min(2, headers.length);
        const pinIdx     = Array.from({ length: PIN_COLS }, (_, i) => i);
        const restIdx    = Array.from({ length: headers.length - PIN_COLS }, (_, i) => i + PIN_COLS);
        const CHUNK      = 5;
        const groups     = [];
        for (let i = 0; i < restIdx.length; i += CHUNK)
            groups.push([...pinIdx, ...restIdx.slice(i, i + CHUNK)]);

        groups.forEach((idxGroup, g) => {
            if (g > 0) doc.addPage();

            const subHeaders = idxGroup.map(i => headers[i]);
            const subRows    = rows.map((r, ri) => [ri + 1, ...idxGroup.map(i => r[i] ?? '')]);
            const subCols    = idxGroup.map(i => analysis.cols[i]);
            const usable     = pageW - margin * 2 - 10;
            const colWidths  = buildColWidths(subCols, usable, subHeaders.length);
            const colStyles  = buildColStyles(subCols, colWidths);

            addDocHeader(doc, margin, pageW,
                `${file.name.replace('.xlsx','')} — Bagian ${g + 1} dari ${groups.length}`,
                `Sheet: ${sheetName}  ·  Kolom yang ditampilkan: ${idxGroup.map(i => headers[i]).join(', ')}  ·  [AI Split Mode]`,
                theme);

            doc.autoTable({
                head:   [['#', ...subHeaders]],
                body:   subRows,
                startY: margin + 14,
                margin: { top: margin + 14, left: margin, right: margin, bottom: margin + 8 },
                styles: {
                    font: 'helvetica', fontSize: 9.5,
                    cellPadding: { top: 2.5, right: 3, bottom: 2.5, left: 3 },
                    overflow: 'linebreak', valign: 'top',
                    lineColor: [203, 213, 225], lineWidth: 0.2,
                },
                headStyles:         { fillColor: theme, textColor: 255, fontStyle: 'bold', fontSize: 9.5 },
                alternateRowStyles: { fillColor: [248, 250, 252] },
                columnStyles:       colStyles,
                didDrawPage:        (d) => addPageFooter(doc, d, pageW, pageH, margin),
            });
        });

        doc.save(file.name.replace(/\.xlsx$/i, '_AI_Split.pdf'));
    }

    // ── Mode 3: Card — setiap baris jadi blok kartu, 100% terbaca tanpa kacamata ──
    function buildCardMode({ file, sheetName, headers, rows, analysis, theme }) {
        const { jsPDF } = window.jspdf;
        const doc       = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
        const pageW     = doc.internal.pageSize.width;
        const pageH     = doc.internal.pageSize.height;
        const margin    = 14;

        addDocHeader(doc, margin, pageW,
            `Laporan Rekap Data: ${file.name.replace('.xlsx','')}`,
            `Sheet: ${sheetName}  ·  Total Record: ${rows.length}  ·  [AI Executive Card Mode]`,
            theme);

        let y = margin + 16;
        const cardInner  = (headers.length * 6.2) + 14;   // auto-size card height
        const cardH      = Math.min(Math.max(cardInner, 30), pageH * 0.45);
        const cardW      = pageW - margin * 2;
        const labelX     = margin + 4;
        const valueX     = margin + 52;
        const maxValueW  = cardW - 52 - 6;

        rows.forEach((row, ri) => {
            if (y + cardH > pageH - margin - 8) {
                addPageFooter(doc, { settings: { margin: { left: margin } } }, pageW, pageH, margin);
                doc.addPage();
                y = margin;
            }

            // Card shadow (simulated by lighter bg behind)
            doc.setFillColor(226, 232, 240);
            doc.roundedRect(margin + 0.8, y + 0.8, cardW, cardH, 3, 3, 'F');

            // Card body
            doc.setFillColor(255, 255, 255);
            doc.setDrawColor(203, 213, 225);
            doc.setLineWidth(0.3);
            doc.roundedRect(margin, y, cardW, cardH, 3, 3, 'FD');

            // Card header stripe
            doc.setFillColor(...theme);
            doc.roundedRect(margin, y, cardW, 8.5, 3, 3, 'F');
            doc.setFillColor(...theme);
            doc.rect(margin, y + 4, cardW, 4.5, 'F'); // fix bottom corners of stripe

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(255, 255, 255);
            doc.text(`DATA RECORD #${ri + 1}`, labelX, y + 6);

            // Fields
            let fy = y + 14;
            headers.forEach((header, ci) => {
                const col = analysis.cols[ci];
                const raw = String(row[ci] ?? '').trim();
                const val = raw === '' ? '—' : raw;

                // Label
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(8);
                doc.setTextColor(100, 116, 139);
                doc.text(header + ':', labelX, fy);

                // Value — with text wrapping
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(9);
                doc.setTextColor(15, 23, 42);

                const isNum = col?.align === 'right';
                const align = isNum ? 'right' : 'left';
                const xPos  = isNum ? (margin + cardW - 4) : valueX;

                const wrapped = doc.splitTextToSize(val, maxValueW);
                doc.text(wrapped[0], xPos, fy, { align });

                fy += 6.2;
            });

            // Thin separator line at bottom
            doc.setDrawColor(226, 232, 240);
            doc.line(margin + 4, y + cardH - 0.5, margin + cardW - 4, y + cardH - 0.5);

            y += cardH + 6;
        });

        addPageFooter(doc, { settings: { margin: { left: margin } } }, pageW, pageH, margin);
        doc.save(file.name.replace(/\.xlsx$/i, '_AI_Cards.pdf'));
    }

    // ─── Helper: AI column width distribution ─────────────────────────────────
    function buildColWidths(cols, usableWidth, numCols) {
        const weights = { narrow: 1, auto: 1.8, wide: 3.2 };
        const totalW  = cols.reduce((s, c) => s + (weights[c.sizeHint] ?? 1.8), 0);
        return cols.map(c => Math.max(12, (weights[c.sizeHint] ?? 1.8) / totalW * usableWidth));
    }

    function buildColStyles(cols, colWidths) {
        const styles = { 0: { halign: 'center', fontStyle: 'bold', cellWidth: 10 } };
        cols.forEach((col, i) => {
            styles[i + 1] = { halign: col.align, cellWidth: colWidths[i] };
        });
        return styles;
    }

    // ─── Helper: Document header ──────────────────────────────────────────────
    function addDocHeader(doc, margin, pageW, title, subtitle, theme) {
        // Thin color bar at top
        doc.setFillColor(...theme);
        doc.rect(margin, margin, pageW - margin * 2, 1.5, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(30, 58, 138);
        doc.text(title, margin, margin + 8);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(subtitle, margin, margin + 13);

        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.3);
        doc.line(margin, margin + 15, pageW - margin, margin + 15);
    }

    // ─── Helper: Page footer ──────────────────────────────────────────────────
    function addPageFooter(doc, data, pageW, pageH, margin) {
        const pg = doc.internal.getNumberOfPages();
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184);
        doc.text(`Halaman ${pg}`, data.settings?.margin?.left ?? margin, pageH - 6);
        doc.text('Diformat oleh AI Smart Layout Engine — galangcs.my.id/app/excel-pdf', pageW - margin, pageH - 6, { align: 'right' });
    }

    // ─── Helper: Theme color ──────────────────────────────────────────────────
    function getThemeColor(name) {
        const themes = {
            blue:    [30, 64, 175],
            emerald: [5, 150, 105],
            purple:  [124, 58, 237],
            slate:   [51, 65, 85],
        };
        return themes[name] ?? themes.blue;
    }

    const sleep = ms => new Promise(r => setTimeout(r, ms));

    function triggerDownload(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a   = Object.assign(document.createElement('a'), { href: url, download: filename });
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }
});
