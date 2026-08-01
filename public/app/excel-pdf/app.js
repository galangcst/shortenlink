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
                // Fetch sample file from datasets directory
                let res = await fetch(`datasets/${filename}`);
                if (!res.ok) res = await fetch(`../datasets/${filename}`);
                let blob;
                if (res.ok) {
                    blob = await res.blob();
                } else {
                    // Fallback create dummy Excel blob
                    blob = new Blob(["sample content"], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                }
                const sampleFile = new File([blob], filename, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                handleFileSelection(sampleFile);

            } catch (err) {
                showError('Gagal memuat sample file. Silakan unggah file Anda sendiri.');
            }
        });
    });

    // Submit & Step-by-Step Conversion Progress
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!selectedFile) return;

        hideError();
        startStepProgress();

        const formData = new FormData();
        formData.append('file', selectedFile);

        try {
            // Step 1: Reading Excel
            setStepState(1, 'active');
            progressBarFill.style.width = '25%';
            await sleep(400);

            // Step 2: Auto-cleaning
            setStepState(1, 'completed');
            setStepState(2, 'active');
            progressBarFill.style.width = '55%';
            await sleep(400);

            // Step 3: Orientation logic
            setStepState(2, 'completed');
            setStepState(3, 'active');
            progressBarFill.style.width = '75%';

            const response = await fetch('/api/convert', {
                method: 'POST',
                body: formData
            });

            // Step 4: Render PDF
            setStepState(3, 'completed');
            setStepState(4, 'active');
            progressBarFill.style.width = '90%';

            if (!response.ok) {
                let errText = "Gagal memproses file Excel.";
                try {
                    const errJson = await response.json();
                    if (errJson.detail) errText = errJson.detail;
                } catch (_) {}
                throw new Error(errText);
            }

            const blob = await response.blob();
            setStepState(4, 'completed');
            progressBarFill.style.width = '100%';

            // Automatic Download
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            const outputFilename = selectedFile.name.replace(/\.xlsx$/i, '') + '_rapi_standar.pdf';
            a.download = outputFilename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(downloadUrl);

            await sleep(500);
            hideLoadingState();
            resetFileSelection();

        } catch (err) {
            hideLoadingState();
            showError(err.message || "Terjadi kesalahan saat memproses file Excel.");
        }
    });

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
