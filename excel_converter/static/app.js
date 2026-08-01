document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const browseBtn = document.getElementById('browse-btn');
    const dropIdleContent = dropZone.querySelector('.drop-idle-content');
    const filePreview = document.getElementById('file-preview');
    const previewFilename = document.getElementById('preview-filename');
    const previewFilesize = document.getElementById('preview-filesize');
    const removeFileBtn = document.getElementById('remove-file-btn');
    const uploadForm = document.getElementById('upload-form');
    const submitBtn = document.getElementById('submit-btn');

    const loadingOverlay = document.getElementById('loading-overlay');
    const progressBarFill = document.getElementById('progress-bar-fill');

    const toastError = document.getElementById('toast-error');
    const toastMsg = document.getElementById('toast-msg');
    const closeToastBtn = document.getElementById('close-toast-btn');

    const sampleBtns = document.querySelectorAll('.sample-btn');

    const themeSelect = document.getElementById('theme-color');
    const marginSelect = document.getElementById('margin-size');

    let selectedFile = null;

    // Toast Alert
    function showError(msg) {
        toastMsg.textContent = msg;
        toastError.classList.remove('hidden');
    }

    function hideError() {
        toastError.classList.add('hidden');
    }

    closeToastBtn.addEventListener('click', hideError);

    // Browse click
    browseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        fileInput.click();
    });

    dropZone.addEventListener('click', (e) => {
        if (!filePreview.classList.contains('hidden')) return;
        if (e.target !== browseBtn) {
            fileInput.click();
        }
    });

    // Drag and Drop Events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(evt => {
        dropZone.addEventListener(evt, (e) => {
            e.preventDefault();
            e.stopPropagation();
        }, false);
    });

    ['dragenter', 'dragover'].forEach(evt => {
        dropZone.addEventListener(evt, () => dropZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(evt => {
        dropZone.addEventListener(evt, () => dropZone.classList.remove('dragover'), false);
    });

    dropZone.addEventListener('drop', (e) => {
        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            handleFileSelection(files[0]);
        }
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
            handleFileSelection(e.target.files[0]);
        }
    });

    // File Validation & Preview
    function handleFileSelection(file) {
        hideError();
        const ext = file.name.split('.').pop().toLowerCase();

        if (ext !== 'xlsx') {
            showError('Sistem saat ini hanya menerima file Excel berformat .xlsx');
            resetFileSelection();
            return;
        }

        const maxSizeBytes = 15 * 1024 * 1024;
        if (file.size > maxSizeBytes) {
            showError('Ukuran file terlalu besar. Maksimal 15 MB.');
            resetFileSelection();
            return;
        }

        selectedFile = file;
        previewFilename.textContent = file.name;
        previewFilesize.innerHTML = `<i class="fa-solid fa-hard-drive"></i> ${formatBytes(file.size)}`;

        dropIdleContent.classList.add('hidden');
        filePreview.classList.remove('hidden');
        submitBtn.removeAttribute('disabled');
    }

    removeFileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetFileSelection();
    });

    function resetFileSelection() {
        selectedFile = null;
        fileInput.value = '';
        dropIdleContent.classList.remove('hidden');
        filePreview.classList.add('hidden');
        submitBtn.setAttribute('disabled', 'true');
    }

    function formatBytes(bytes, decimals = 1) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    // Quick Sample Dataset Loader Feature
    sampleBtns.forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const sampleType = btn.getAttribute('data-sample');
            let filename = '';

            if (sampleType === 'neat') filename = '01_neat_clean.xlsx';
            else if (sampleType === 'messy') filename = '02_messy_margins_empty_rows.xlsx';
            else if (sampleType === 'wide') filename = '03_very_wide_table.xlsx';

            try {
                let res = await fetch(`datasets/${filename}`);
                if (!res.ok) res = await fetch(`../datasets/${filename}`);
                let blob;
                if (res.ok) {
                    blob = await res.blob();
                } else {
                    blob = new Blob(["sample content"], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                }
                const sampleFile = new File([blob], filename, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                handleFileSelection(sampleFile);

            } catch (err) {
                showError('Gagal memuat sample file. Silakan unggah file Anda sendiri.');
            }
        });
    });

    // Main Conversion Handler with AI Layout Engine
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!selectedFile) return;

        hideError();
        startStepProgress();

        try {
            // Step 1: Membaca File Excel
            setStepState(1, 'active');
            progressBarFill.style.width = '25%';
            await sleep(300);

            // Step 2: AI Pembersihan & Analisis Tipe Data
            setStepState(1, 'completed');
            setStepState(2, 'active');
            progressBarFill.style.width = '50%';
            await sleep(300);

            // Step 3: AI Penentu Orientasi & Auto-Align Kolom
            setStepState(2, 'completed');
            setStepState(3, 'active');
            progressBarFill.style.width = '75%';

            // Try Backend API First
            let pdfDownloaded = false;
            try {
                const formData = new FormData();
                formData.append('file', selectedFile);
                const response = await fetch('/api/convert', { method: 'POST', body: formData });
                if (response.ok) {
                    const blob = await response.blob();
                    triggerDownload(blob, selectedFile.name.replace(/\.xlsx$/i, '') + '_AI_rapi.pdf');
                    pdfDownloaded = true;
                }
            } catch (_) {
                pdfDownloaded = false;
            }

            // Step 4: AI Layout Rendering
            setStepState(3, 'completed');
            setStepState(4, 'active');
            progressBarFill.style.width = '90%';

            if (!pdfDownloaded) {
                await processExcelClientSide(selectedFile);
            }

            setStepState(4, 'completed');
            progressBarFill.style.width = '100%';

            await sleep(400);
            hideLoadingState();
            resetFileSelection();

        } catch (err) {
            hideLoadingState();
            showError(err.message || "Terjadi kesalahan saat memproses file Excel.");
        }
    });

    // Client-Side AI Layout & PDF Generator Engine (SheetJS + jsPDF AutoTable)
    async function processExcelClientSide(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });

                    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
                        throw new Error("File Excel tidak memiliki sheet yang dapat dibaca.");
                    }

                    const sheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[sheetName];

                    // Convert to 2D matrix
                    let rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" });

                    if (!rawRows || rawRows.length === 0) {
                        throw new Error("File Excel kosong (0 baris data).");
                    }

                    // Auto-Cleaning: Remove completely empty rows
                    let cleanRows = rawRows.filter(row => {
                        return row.some(cell => cell !== null && cell !== undefined && String(cell).trim() !== "");
                    });

                    if (cleanRows.length === 0) {
                        throw new Error("Tidak ada data valid setelah pembersihan baris kosong.");
                    }

                    // Auto-Cleaning: Remove completely empty columns
                    let maxCols = Math.max(...cleanRows.map(r => r.length));
                    let validColIndices = [];

                    for (let c = 0; c < maxCols; c++) {
                        let hasData = cleanRows.some(r => r[c] !== undefined && r[c] !== null && String(r[c]).trim() !== "");
                        if (hasData) validColIndices.push(c);
                    }

                    if (validColIndices.length === 0) {
                        throw new Error("Tidak ada kolom valid yang berisi data.");
                    }

                    // Filter columns for each row
                    let finalMatrix = cleanRows.map(r => validColIndices.map(c => r[c] !== undefined ? r[c] : ""));

                    // Extract Header & Data Body
                    let rawHeaders = finalMatrix[0].map((val, idx) => String(val).trim() !== "" ? String(val).trim() : `Kolom ${idx + 1}`);
                    let bodyRows = finalMatrix.slice(1);

                    const numCols = rawHeaders.length;

                    // AI Layout Analyzer: Detect column types & auto alignment
                    let colStylesObj = {
                        0: { halign: 'center', fontStyle: 'bold', cellWidth: 10 } // # Index col
                    };

                    let columnAlignments = [];

                    for (let c = 0; c < numCols; c++) {
                        const hName = rawHeaders[c].toLowerCase();
                        const samples = bodyRows.map(r => r[c] !== undefined ? String(r[c]).trim() : "").filter(v => v !== "");
                        
                        let align = 'left';
                        if (anyMatch(hName, ["gaji", "harga", "total", "subtotal", "omset", "bayar", "pajak", "nominal", "rp", "idr", "persen", "%"])) {
                            align = 'right';
                        } else if (anyMatch(hName, ["no", "id", "kode", "nim", "nik", "status", "tanggal"])) {
                            align = 'center';
                        } else {
                            // Check samples data pattern
                            let isNumeric = samples.length > 0 && samples.every(v => !isNaN(v.replace(/,/g, '').replace(/\./g, '')));
                            if (isNumeric) align = 'right';
                        }

                        columnAlignments.push(align);
                        colStylesObj[c + 1] = { halign: align };
                    }

                    // Prepare Headers & Body with Index
                    let headers = ["#", ...rawHeaders];
                    let formattedBody = bodyRows.map((r, i) => [i + 1, ...r]);

                    // Determine Orientation: <= 6 cols -> Portrait ('p'), > 6 cols -> Landscape ('l')
                    const orientation = numCols <= 6 ? 'p' : 'l';

                    // Theme Colors
                    const selectedTheme = themeSelect ? themeSelect.value : 'blue';
                    let themeColor = [30, 64, 175]; // Ocean Blue
                    if (selectedTheme === 'emerald') themeColor = [5, 150, 105];
                    else if (selectedTheme === 'purple') themeColor = [124, 58, 237];
                    else if (selectedTheme === 'slate') themeColor = [51, 65, 85];

                    // Margins
                    const selectedMargin = marginSelect ? marginSelect.value : 'standard';
                    let marginVal = 15;
                    if (selectedMargin === 'narrow') marginVal = 10;
                    else if (selectedMargin === 'wide') marginVal = 20;

                    // Font scaling
                    let fontSize = 10;
                    if (numCols > 20) fontSize = 6;
                    else if (numCols > 12) fontSize = 7.5;
                    else if (numCols > 6) fontSize = 8.5;

                    // Initialize jsPDF
                    const { jsPDF } = window.jspdf;
                    const doc = new jsPDF({
                        orientation: orientation,
                        unit: 'mm',
                        format: 'a4'
                    });

                    // Title & AI Badge Header
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(14);
                    doc.setTextColor(30, 58, 138);
                    doc.text(`Dokumen Hasil Konversi Excel`, marginVal, marginVal);

                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(8.5);
                    doc.setTextColor(100, 116, 139);
                    doc.text(`Sheet: ${sheetName}  |  Orientasi: ${numCols <= 6 ? 'PORTRAIT' : 'LANDSCAPE'}  |  Total Kolom: ${numCols}  |  Total Baris: ${bodyRows.length}  |  [🤖 AI Smart Formatted]`, marginVal, marginVal + 6);

                    // Generate AutoTable with AI Column Alignments
                    doc.autoTable({
                        head: [headers],
                        body: formattedBody,
                        startY: marginVal + 12,
                        margin: { top: marginVal + 12, left: marginVal, right: marginVal, bottom: marginVal },
                        styles: {
                            font: "helvetica",
                            fontSize: fontSize,
                            cellPadding: numCols > 12 ? 1.5 : 2.5,
                            overflow: 'linebreak',
                            valign: 'top'
                        },
                        headStyles: {
                            fillColor: themeColor,
                            textColor: [255, 255, 255],
                            fontStyle: 'bold'
                        },
                        alternateRowStyles: {
                            fillColor: [248, 250, 252]
                        },
                        columnStyles: colStylesObj,
                        didDrawPage: function (data) {
                            let str = `Halaman ${doc.internal.getNumberOfPages()}`;
                            doc.setFontSize(8);
                            doc.setTextColor(148, 163, 184);
                            doc.text(str, data.settings.margin.left, doc.internal.pageSize.height - 8);
                            doc.text("Dikonversi & Diformat Otomatis dengan AI Smart Layout Engine", doc.internal.pageSize.width - data.settings.margin.right, doc.internal.pageSize.height - 8, { align: 'right' });
                        }
                    });

                    const outputFilename = file.name.replace(/\.xlsx$/i, '') + '_AI_rapi.pdf';
                    doc.save(outputFilename);
                    resolve(true);

                } catch (err) {
                    reject(err);
                }
            };
            reader.onerror = function () {
                reject(new Error("Gagal membaca berkas Excel."));
            };
            reader.readAsArrayBuffer(file);
        });
    }

    function anyMatch(str, keywords) {
        return keywords.some(kw => str.includes(kw));
    }

    function triggerDownload(blob, filename) {
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(downloadUrl);
    }

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function startStepProgress() {
        loadingOverlay.classList.remove('hidden');
        progressBarFill.style.width = '10%';
        for (let i = 1; i <= 4; i++) {
            setStepState(i, 'pending');
        }
    }

    function setStepState(stepNum, state) {
        const stepEl = document.getElementById(`step-${stepNum}`);
        if (!stepEl) return;

        const iconEl = stepEl.querySelector('.step-icon');
        stepEl.className = `step-item ${state}`;

        if (state === 'pending') {
            iconEl.className = 'fa-regular fa-circle step-icon';
        } else if (state === 'active') {
            iconEl.className = 'fa-solid fa-circle-notch fa-spin step-icon';
        } else if (state === 'completed') {
            iconEl.className = 'fa-solid fa-circle-check step-icon';
        }
    }

    function hideLoadingState() {
        loadingOverlay.classList.add('hidden');
    }
});
