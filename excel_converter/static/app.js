document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const browseBtn = document.getElementById('browse-btn');
    const dropContent = dropZone.querySelector('.drop-zone-content');
    const filePreview = document.getElementById('file-preview');
    const previewFilename = document.getElementById('preview-filename');
    const previewFilesize = document.getElementById('preview-filesize');
    const removeFileBtn = document.getElementById('remove-file-btn');
    const uploadForm = document.getElementById('upload-form');
    const submitBtn = document.getElementById('submit-btn');

    const loadingOverlay = document.getElementById('loading-overlay');
    const loadingTitle = document.getElementById('loading-title');
    const loadingSub = document.getElementById('loading-sub');
    const progressBarFill = document.getElementById('progress-bar-fill');

    const toastError = document.getElementById('toast-error');
    const toastMsg = document.getElementById('toast-msg');
    const closeToastBtn = document.getElementById('close-toast-btn');

    let selectedFile = null;

    // Toast helper
    function showError(message) {
        toastMsg.textContent = message;
        toastError.classList.remove('hidden');
    }

    function hideError() {
        toastError.classList.add('hidden');
    }

    closeToastBtn.addEventListener('click', hideError);

    // Browse click
    browseBtn.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('click', (e) => {
        if (!filePreview.classList.contains('hidden')) return;
        if (e.target !== browseBtn) {
            fileInput.click();
        }
    });

    // Drag and Drop events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
    });

    dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files && files.length > 0) {
            handleFileSelection(files[0]);
        }
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
            handleFileSelection(e.target.files[0]);
        }
    });

    // Phase 5: File Validation Logic (.xlsx only, max 15MB)
    function handleFileSelection(file) {
        hideError();
        const ext = file.name.split('.').pop().toLowerCase();
        
        if (ext !== 'xlsx') {
            showError('Sistem saat ini hanya menerima file .xlsx');
            resetFileSelection();
            return;
        }

        const maxSizeBytes = 15 * 1024 * 1024; // 15MB
        if (file.size > maxSizeBytes) {
            showError('Ukuran file terlalu besar. Maksimal 15 MB.');
            resetFileSelection();
            return;
        }

        selectedFile = file;
        previewFilename.textContent = file.name;
        previewFilesize.textContent = formatBytes(file.size);

        dropContent.classList.add('hidden');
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
        dropContent.classList.remove('hidden');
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

    // Phase 4: Submit Form & Loading State & Automatic Download
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!selectedFile) return;

        hideError();
        showLoadingState();

        const formData = new FormData();
        formData.append('file', selectedFile);

        try {
            updateProgress(30, "Mendeteksi orientasi & merapikan data...");

            const response = await fetch('/api/convert', {
                method: 'POST',
                body: formData
            });

            updateProgress(70, "Menyusun dokumen PDF baku...");

            if (!response.ok) {
                let errText = "Gagal memproses file Excel.";
                try {
                    const errJson = await response.json();
                    if (errJson.detail) errText = errJson.detail;
                } catch (_) {}
                throw new Error(errText);
            }

            updateProgress(90, "Menyiapkan unduhan PDF...");
            const blob = await response.blob();

            // Automatic Download Trigger
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            
            // Name: original_name.pdf
            const outputFilename = selectedFile.name.replace(/\.xlsx$/i, '') + '_rapi.pdf';
            a.download = outputFilename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(downloadUrl);

            updateProgress(100, "Selesai!");

            setTimeout(() => {
                hideLoadingState();
                resetFileSelection();
            }, 600);

        } catch (err) {
            hideLoadingState();
            showError(err.message || "Terjadi kesalahan saat mengonversi file.");
        }
    });

    let progressInterval = null;

    function showLoadingState() {
        loadingOverlay.classList.remove('hidden');
        progressBarFill.style.width = '10%';
        loadingTitle.textContent = "Sedang merapikan data Anda...";
        loadingSub.textContent = "Menghapus baris & kolom NaN berantakan...";

        let curProgress = 10;
        progressInterval = setInterval(() => {
            if (curProgress < 85) {
                curProgress += 5;
                progressBarFill.style.width = curProgress + '%';
            }
        }, 300);
    }

    function updateProgress(percent, title) {
        progressBarFill.style.width = percent + '%';
        if (title) loadingTitle.textContent = title;
    }

    function hideLoadingState() {
        if (progressInterval) clearInterval(progressInterval);
        loadingOverlay.classList.add('hidden');
    }
});
