/**
 * ID Card Builder Engine - Modular & Dynamic Application
 */
(function() {
  'use strict';

  // State Store
  const state = {
    global: {
      schoolName: 'SMA NEGERI 1 GALANG',
      schoolAddress: 'Jl. Pendidikan No. 45, Telp: (021) 555-0199',
      cardType: 'KARTU PESERTA PTS',
      academicYear: '2026/2027',
      semester: 'Ganjil',
      examDate: '10 - 18 Oktober 2026',
      signerTitle: 'Kepala Sekolah,',
      signerName: 'Dr. H. Ahmad Fauzi, M.Pd.',
      signerNip: 'NIP. 19780512 200312 1 004',
      logoUrl: null,
      signatureUrl: null,
      stampUrl: null,
      scheduleEnabled: true,
      scheduleRows: [
        { day: 'Sen, 10/10', time: '07.30 - 09.30', subject: 'Bahasa Indonesia' },
        { day: 'Sen, 10/10', time: '10.00 - 11.30', subject: 'Pendidikan Agama' },
        { day: 'Sel, 11/10', time: '07.30 - 09.30', subject: 'Matematika' },
        { day: 'Sel, 11/10', time: '10.00 - 11.30', subject: 'Bahasa Inggris' }
      ]
    },
    students: [
      { nisn: '0054829102', nama: 'BUDI SANTOSO', kelas: 'XII IPA 1', ruang: 'RUANG 04 / SESI 1', photoUrl: null },
      { nisn: '0054829103', nama: 'SITI AMINAH', kelas: 'XII IPA 1', ruang: 'RUANG 04 / SESI 1', photoUrl: null },
      { nisn: '0054829104', nama: 'ANDI WIJAYA', kelas: 'XII IPS 2', ruang: 'RUANG 02 / SESI 2', photoUrl: null }
    ],
    photos: {}, // filename/key -> Blob / DataURL
    mapping: {
      nisn: 'NISN',
      nama: 'Nama',
      kelas: 'Kelas',
      ruang: 'Ruang'
    },
    excelHeaders: [],
    selectedStudentIndex: 0,
    selectedElement: null,
    qr: {
      enabled: true,
      payloadType: 'nisn', // nisn, nama, url
      urlTemplate: 'https://galangcs.my.id/verify/{nisn}',
      size: 70,
      color: '#000000'
    },
    print: {
      paperSize: 'a4',
      cols: 2,
      rows: 4,
      cropMarks: true
    }
  };

  // DOM Elements Initialization
  document.addEventListener('DOMContentLoaded', () => {
    initTabNavigation();
    initGlobalFormListeners();
    initScheduleListeners();
    initDataImportListeners();
    initDragAndDropCanvas();
    initInspectorControls();
    initQRControls();
    initPrintControls();
    renderStudentSelectOptions();
    renderScheduleInputs();
    updateLivePreview();
  });

  // ----------------------------------------------------
  // 1. Navigation Tabs
  // ----------------------------------------------------
  function initTabNavigation() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

        btn.classList.add('active');
        const targetId = btn.getAttribute('data-tab');
        const targetContent = document.getElementById(targetId);
        if (targetContent) targetContent.classList.add('active');
      });
    });
  }

  // ----------------------------------------------------
  // 2. Modul 1: Global Settings Listeners
  // ----------------------------------------------------
  function initGlobalFormListeners() {
    const bindInput = (id, stateKey, elId, attr = 'textContent', formatFn = v => v) => {
      const input = document.getElementById(id);
      if (!input) return;
      input.addEventListener('input', (e) => {
        state.global[stateKey] = e.target.value;
        const targetEl = document.getElementById(elId);
        if (targetEl) targetEl[attr] = formatFn(e.target.value);
      });
    };

    bindInput('input-school-name', 'schoolName', 'text-school-name');
    bindInput('input-school-address', 'schoolAddress', 'text-school-address');
    bindInput('input-signer-title', 'signerTitle', 'text-signer-title');
    bindInput('input-signer-name', 'signerName', 'text-signer-name');
    bindInput('input-signer-nip', 'signerNip', 'text-signer-nip');

    // Card Type Select
    const typeSelect = document.getElementById('select-card-type');
    const customTypeInput = document.getElementById('input-custom-card-type');
    typeSelect.addEventListener('change', (e) => {
      if (e.target.value === 'custom') {
        customTypeInput.style.display = 'block';
        state.global.cardType = customTypeInput.value || 'KARTU UJIAN';
      } else {
        customTypeInput.style.display = 'none';
        state.global.cardType = e.target.value;
      }
      document.getElementById('text-card-type').textContent = state.global.cardType.toUpperCase();
    });

    customTypeInput.addEventListener('input', (e) => {
      state.global.cardType = e.target.value;
      document.getElementById('text-card-type').textContent = e.target.value.toUpperCase();
    });

    // File Uploads (Logo, Signature, Stamp)
    handleFileUpload('file-logo', (dataUrl) => {
      state.global.logoUrl = dataUrl;
      const img = document.getElementById('img-school-logo');
      img.src = dataUrl;
      img.style.display = 'block';
      showToast('Logo Instansi berhasil diperbarui!', 'success');
    });

    handleFileUpload('file-signature', (dataUrl) => {
      state.global.signatureUrl = dataUrl;
      const img = document.getElementById('img-sig-preview');
      img.src = dataUrl;
      img.style.display = 'block';
      showToast('Tanda Tangan berhasil diunggah!', 'success');
    });

    handleFileUpload('file-stamp', (dataUrl) => {
      state.global.stampUrl = dataUrl;
      const img = document.getElementById('img-stamp-preview');
      img.src = dataUrl;
      img.style.display = 'block';
      showToast('Stempel Sekolah berhasil diunggah!', 'success');
    });
  }

  function initScheduleListeners() {
    const selectEnable = document.getElementById('select-enable-schedule');
    const scheduleEl = document.getElementById('el-schedule');
    const container = document.getElementById('schedule-inputs-container');

    if (selectEnable) {
      selectEnable.addEventListener('change', (e) => {
        state.global.scheduleEnabled = e.target.value === 'yes';
        if (scheduleEl) scheduleEl.style.display = state.global.scheduleEnabled ? 'block' : 'none';
        if (container) container.style.display = state.global.scheduleEnabled ? 'block' : 'none';
        updateLivePreview();
      });
    }

    const addBtn = document.getElementById('btn-add-schedule-row');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        state.global.scheduleRows.push({ day: 'Sen, 10/10', time: '08.00 - 09.30', subject: 'Mata Pelajaran' });
        renderScheduleInputs();
        updateLivePreview();
      });
    }
  }

  function renderScheduleInputs() {
    const list = document.getElementById('schedule-rows-list');
    if (!list) return;

    list.innerHTML = state.global.scheduleRows.map((row, idx) => `
      <div class="form-row mb-1 align-items-center" data-idx="${idx}">
        <input type="text" class="form-input schedule-input-day" value="${row.day}" placeholder="Hari/Tgl" style="font-size: 11px; padding: 4px;">
        <input type="text" class="form-input schedule-input-time" value="${row.time}" placeholder="Waktu" style="font-size: 11px; padding: 4px;">
        <input type="text" class="form-input schedule-input-subject" value="${row.subject}" placeholder="Mapel" style="font-size: 11px; padding: 4px;">
        <button class="btn btn-secondary btn-sm remove-schedule-btn" style="padding: 2px 6px; font-size: 10px; color: #ef4444;"><i class="fa-solid fa-trash"></i></button>
      </div>
    `).join('');

    list.querySelectorAll('.form-row').forEach(rowDiv => {
      const idx = parseInt(rowDiv.getAttribute('data-idx'), 10);
      const dayInput = rowDiv.querySelector('.schedule-input-day');
      const timeInput = rowDiv.querySelector('.schedule-input-time');
      const subjectInput = rowDiv.querySelector('.schedule-input-subject');
      const removeBtn = rowDiv.querySelector('.remove-schedule-btn');

      dayInput.addEventListener('input', (e) => {
        state.global.scheduleRows[idx].day = e.target.value;
        updateLivePreview();
      });

      timeInput.addEventListener('input', (e) => {
        state.global.scheduleRows[idx].time = e.target.value;
        updateLivePreview();
      });

      subjectInput.addEventListener('input', (e) => {
        state.global.scheduleRows[idx].subject = e.target.value;
        updateLivePreview();
      });

      removeBtn.addEventListener('click', () => {
        state.global.scheduleRows.splice(idx, 1);
        renderScheduleInputs();
        updateLivePreview();
      });
    });
  }

  function handleFileUpload(inputId, callback) {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => callback(event.target.result);
        reader.readAsDataURL(file);
      }
    });
  }

  // ----------------------------------------------------
  // 3. Modul 2: Dynamic Excel & Photo Import
  // ----------------------------------------------------
  function initDataImportListeners() {
    const fileExcel = document.getElementById('file-excel');
    fileExcel.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const data = new Uint8Array(evt.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

          if (jsonData.length < 2) {
            showToast('File Excel kosong atau format tidak valid!', 'danger');
            return;
          }

          state.excelHeaders = jsonData[0];
          const rows = jsonData.slice(1);

          state.students = rows.map(r => {
            const rowObj = {};
            state.excelHeaders.forEach((h, idx) => {
              rowObj[h] = r[idx] !== undefined ? String(r[idx]).trim() : '';
            });
            return {
              raw: rowObj,
              nisn: rowObj['NISN'] || rowObj['nisn'] || rowObj['NIM'] || r[0] || '',
              nama: rowObj['Nama'] || rowObj['nama'] || rowObj['NAMA'] || r[1] || '',
              kelas: rowObj['Kelas'] || rowObj['kelas'] || r[2] || '',
              ruang: rowObj['Ruang'] || rowObj['ruang'] || r[3] || '',
              photoUrl: null
            };
          }).filter(s => s.nama || s.nisn);

          renderMappingUI();
          renderStudentTable();
          renderStudentSelectOptions();
          matchPhotosWithStudents();
          updateLivePreview();
          showToast(`Berhasil mengimpor ${state.students.length} data siswa dari Excel!`, 'success');
        } catch (err) {
          console.error(err);
          showToast('Gagal membaca file Excel. Pastikan format .xlsx / .csv valid!', 'danger');
        }
      };
      reader.readAsArrayBuffer(file);
    });

    // Bulk Photo Folder Upload
    const filePhotos = document.getElementById('file-photos');
    filePhotos.addEventListener('change', (e) => {
      const files = Array.from(e.target.files);
      if (files.length === 0) return;

      let loadedCount = 0;
      files.forEach(f => {
        const reader = new FileReader();
        reader.onload = (evt) => {
          // Key photo by filename without extension
          const cleanName = f.name.replace(/\.[^/.]+$/, "").trim().toLowerCase();
          state.photos[cleanName] = evt.target.result;
          loadedCount++;
          if (loadedCount === files.length) {
            matchPhotosWithStudents();
            updateLivePreview();
            showToast(`Berhasil memuat ${files.length} foto siswa!`, 'success');
          }
        };
        reader.readAsDataURL(f);
      });
    });

    document.getElementById('select-photo-match-by').addEventListener('change', () => {
      matchPhotosWithStudents();
      updateLivePreview();
    });

    document.getElementById('btn-add-dummy-data').addEventListener('click', () => {
      state.students = [
        { nisn: '0054829101', nama: 'BUDI SANTOSO', kelas: 'XII IPA 1', ruang: 'RUANG 01 / SESI 1', photoUrl: null },
        { nisn: '0054829102', nama: 'SITI AMINAH', kelas: 'XII IPA 1', ruang: 'RUANG 01 / SESI 1', photoUrl: null },
        { nisn: '0054829103', nama: 'ANDI WIJAYA', kelas: 'XII IPS 2', ruang: 'RUANG 02 / SESI 2', photoUrl: null },
        { nisn: '0054829104', nama: 'CITRA DEWI', kelas: 'XII IPS 2', ruang: 'RUANG 02 / SESI 2', photoUrl: null }
      ];
      renderStudentTable();
      renderStudentSelectOptions();
      updateLivePreview();
      showToast('Contoh data siswa berhasil dimuat!', 'success');
    });
  }

  function renderMappingUI() {
    const container = document.getElementById('mapping-container');
    const list = document.getElementById('mapping-fields-list');
    container.style.display = 'block';
    list.innerHTML = '';

    const cardFields = [
      { key: 'nisn', label: 'Field NISN' },
      { key: 'nama', label: 'Field Nama' },
      { key: 'kelas', label: 'Field Kelas' },
      { key: 'ruang', label: 'Field Ruang' }
    ];

    cardFields.forEach(field => {
      const div = document.createElement('div');
      div.className = 'form-group mb-2';
      div.innerHTML = `
        <label class="form-sublabel">${field.label}:</label>
        <select class="form-select mapping-select" data-field="${field.key}">
          ${state.excelHeaders.map(h => `<option value="${h}" ${h.toLowerCase().includes(field.key) ? 'selected' : ''}>${h}</option>`).join('')}
        </select>
      `;
      list.appendChild(div);
    });

    list.querySelectorAll('.mapping-select').forEach(select => {
      select.addEventListener('change', (e) => {
        const fieldKey = e.target.getAttribute('data-field');
        const selectedCol = e.target.value;
        state.mapping[fieldKey] = selectedCol;

        // Re-map students
        state.students.forEach(s => {
          if (s.raw) s[fieldKey] = s.raw[selectedCol] || '';
        });

        renderStudentTable();
        updateLivePreview();
      });
    });
  }

  function matchPhotosWithStudents() {
    const matchBy = document.getElementById('select-photo-match-by').value;
    let missingCount = 0;

    state.students.forEach(student => {
      const searchKey = String(student[matchBy] || '').trim().toLowerCase();
      if (searchKey && state.photos[searchKey]) {
        student.photoUrl = state.photos[searchKey];
      } else {
        missingCount++;
      }
    });

    const badge = document.getElementById('photo-warning-badge');
    const badgeText = document.getElementById('photo-warning-text');

    if (missingCount > 0 && Object.keys(state.photos).length > 0) {
      badge.style.display = 'flex';
      badgeText.textContent = `Peringatan: ${missingCount} siswa tidak memiliki foto (diganti siluet placeholder).`;
    } else {
      badge.style.display = 'none';
    }

    renderStudentTable();
  }

  function renderStudentTable() {
    const tbody = document.getElementById('student-table-body');
    document.getElementById('student-count').textContent = state.students.length;

    if (state.students.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-dim);">Tidak ada data siswa.</td></tr>';
      return;
    }

    tbody.innerHTML = state.students.map((s, idx) => `
      <tr class="${state.selectedStudentIndex === idx ? 'table-active' : ''}" data-index="${idx}">
        <td>${idx + 1}</td>
        <td>${s.nisn || '-'}</td>
        <td><strong>${s.nama || '-'}</strong></td>
        <td>${s.kelas || '-'}</td>
        <td>${s.ruang || '-'}</td>
        <td>${s.photoUrl ? '<i class="fa-solid fa-check text-success"></i>' : '<i class="fa-solid fa-xmark text-muted"></i>'}</td>
      </tr>
    `).join('');

    tbody.querySelectorAll('tr').forEach(tr => {
      tr.addEventListener('click', () => {
        const idx = parseInt(tr.getAttribute('data-index'), 10);
        state.selectedStudentIndex = idx;
        document.getElementById('select-live-student').value = idx;
        renderStudentTable();
        updateLivePreview();
      });
    });
  }

  function renderStudentSelectOptions() {
    const select = document.getElementById('select-live-student');
    select.innerHTML = state.students.map((s, idx) => `
      <option value="${idx}">#${idx + 1} - ${s.nama || 'Siswa'} (${s.nisn})</option>
    `).join('');

    select.addEventListener('change', (e) => {
      state.selectedStudentIndex = parseInt(e.target.value, 10);
      renderStudentTable();
      updateLivePreview();
    });
  }

  // ----------------------------------------------------
  // 4. Modul 3: Drag & Drop Interactive Canvas Editor
  // ----------------------------------------------------
  function initDragAndDropCanvas() {
    const canvas = document.getElementById('id-card-canvas');
    let activeElement = null;
    let startX = 0, startY = 0, initialLeft = 0, initialTop = 0;

    const elements = canvas.querySelectorAll('.canvas-element');
    elements.forEach(el => {
      el.addEventListener('mousedown', startDrag);
      el.addEventListener('touchstart', startDrag, { passive: false });
    });

    function startDrag(e) {
      activeElement = e.currentTarget;
      selectElement(activeElement);

      const clientX = e.type.startsWith('touch') ? e.touches[0].clientX : e.clientX;
      const clientY = e.type.startsWith('touch') ? e.touches[0].clientY : e.clientY;

      startX = clientX;
      startY = clientY;

      initialLeft = parseInt(activeElement.style.left || '0', 10);
      initialTop = parseInt(activeElement.style.top || '0', 10);

      document.addEventListener('mousemove', onDrag);
      document.addEventListener('touchmove', onDrag, { passive: false });
      document.addEventListener('mouseup', stopDrag);
      document.addEventListener('touchend', stopDrag);
    }

    function onDrag(e) {
      if (!activeElement) return;
      if (e.cancelable) e.preventDefault();

      const clientX = e.type.startsWith('touch') ? e.touches[0].clientX : e.clientX;
      const clientY = e.type.startsWith('touch') ? e.touches[0].clientY : e.clientY;

      const deltaX = clientX - startX;
      const deltaY = clientY - startY;

      activeElement.style.left = `${initialLeft + deltaX}px`;
      activeElement.style.top = `${initialTop + deltaY}px`;
    }

    function stopDrag() {
      activeElement = null;
      document.removeEventListener('mousemove', onDrag);
      document.removeEventListener('touchmove', onDrag);
      document.removeEventListener('mouseup', stopDrag);
      document.removeEventListener('touchend', stopDrag);
    }

    // Orientation toggle
    document.getElementById('btn-orient-portrait').addEventListener('click', () => {
      canvas.classList.remove('landscape');
      showToast('Orientasi kartu diubah ke Potret!', 'info');
    });

    document.getElementById('btn-orient-landscape').addEventListener('click', () => {
      canvas.classList.add('landscape');
      showToast('Orientasi kartu diubah ke Lansekap!', 'info');
    });

    // Custom Background Upload
    handleFileUpload('file-bg', (dataUrl) => {
      const bgImg = document.getElementById('canvas-bg-img');
      bgImg.src = dataUrl;
      bgImg.style.display = 'block';
      showToast('Background kartu berhasil diubah!', 'success');
    });
  }

  function selectElement(el) {
    document.querySelectorAll('.canvas-element').forEach(item => item.classList.remove('selected'));
    el.classList.add('selected');
    state.selectedElement = el;

    document.getElementById('selected-element-name').textContent = el.id.replace('el-', '').toUpperCase();

    // Populate Inspector controls
    const textEl = el.querySelector('.element-text');
    if (textEl) {
      const computed = window.getComputedStyle(textEl);
      document.getElementById('prop-font-size').value = parseInt(computed.fontSize, 10) || 12;
      document.getElementById('prop-font-weight').value = computed.fontWeight || '400';
    }
  }

  function initInspectorControls() {
    const fontSizeInput = document.getElementById('prop-font-size');
    fontSizeInput.addEventListener('input', (e) => {
      if (!state.selectedElement) return;
      const textEls = state.selectedElement.querySelectorAll('.element-text');
      textEls.forEach(t => t.style.fontSize = `${e.target.value}px`);
    });

    const textColorInput = document.getElementById('prop-text-color');
    textColorInput.addEventListener('input', (e) => {
      if (!state.selectedElement) return;
      const textEls = state.selectedElement.querySelectorAll('.element-text');
      textEls.forEach(t => t.style.color = e.target.value);
    });

    const fontWeightSelect = document.getElementById('prop-font-weight');
    fontWeightSelect.addEventListener('change', (e) => {
      if (!state.selectedElement) return;
      const textEls = state.selectedElement.querySelectorAll('.element-text');
      textEls.forEach(t => t.style.fontWeight = e.target.value);
    });

    document.querySelectorAll('.align-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!state.selectedElement) return;
        const align = btn.getAttribute('data-align');
        state.selectedElement.style.textAlign = align;
      });
    });
  }

  // ----------------------------------------------------
  // 5. Modul 4: QR Code Controls & Generation
  // ----------------------------------------------------
  function initQRControls() {
    const selectEnable = document.getElementById('select-enable-qr');
    const elQr = document.getElementById('el-qr');

    selectEnable.addEventListener('change', (e) => {
      state.qr.enabled = e.target.value === 'yes';
      elQr.style.display = state.qr.enabled ? 'block' : 'none';
      updateLivePreview();
    });

    document.getElementById('select-qr-payload-type').addEventListener('change', (e) => {
      state.qr.payloadType = e.target.value;
      const templateInput = document.getElementById('input-qr-url-template');
      templateInput.style.display = e.target.value === 'url' ? 'block' : 'none';
      updateLivePreview();
    });

    document.getElementById('input-qr-url-template').addEventListener('input', (e) => {
      state.qr.urlTemplate = e.target.value;
      updateLivePreview();
    });

    document.getElementById('input-qr-size').addEventListener('input', (e) => {
      state.qr.size = parseInt(e.target.value, 10) || 70;
      const qrBox = document.getElementById('qr-code-box');
      qrBox.style.width = `${state.qr.size}px`;
      qrBox.style.height = `${state.qr.size}px`;
      updateLivePreview();
    });
  }

  function generateQRCodeForStudent(student) {
    const qrContainer = document.getElementById('qr-code-box');
    qrContainer.innerHTML = '';

    if (!state.qr.enabled || !student) return;

    let payload = student.nisn || '00000000';
    if (state.qr.payloadType === 'nama') {
      payload = student.nama || 'SISWA';
    } else if (state.qr.payloadType === 'url') {
      payload = state.qr.urlTemplate.replace('{nisn}', student.nisn || '');
    }

    try {
      new QRCode(qrContainer, {
        text: payload,
        width: state.qr.size,
        height: state.qr.size,
        colorDark: state.qr.color,
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.M
      });
    } catch (e) {
      console.error('QR Generation Error:', e);
    }
  }

  // ----------------------------------------------------
  // 6. Modul 5: Print Layouting & PDF Export Engine
  // ----------------------------------------------------
  function initPrintControls() {
    const modal = document.getElementById('print-modal');
    const openBtn = document.getElementById('btn-open-print-modal');
    const closeBtn = document.getElementById('btn-close-print-modal');
    const generatePdfBtn = document.getElementById('btn-generate-pdf');
    const startPdfExportBtn = document.getElementById('btn-start-pdf-export');

    openBtn.addEventListener('click', openPrintPreviewModal);
    generatePdfBtn.addEventListener('click', openPrintPreviewModal);
    closeBtn.addEventListener('click', () => modal.classList.remove('active'));

    startPdfExportBtn.addEventListener('click', exportBulkPDF);
  }

  function openPrintPreviewModal() {
    const modal = document.getElementById('print-modal');
    const container = document.getElementById('paper-sheet-container');
    modal.classList.add('active');

    state.print.paperSize = document.getElementById('select-paper-size').value;
    state.print.cols = parseInt(document.getElementById('input-grid-cols').value, 10) || 2;
    state.print.rows = parseInt(document.getElementById('input-grid-rows').value, 10) || 4;
    state.print.cropMarks = document.getElementById('select-crop-marks').value === 'yes';

    container.className = `paper-sheet ${state.print.paperSize}`;
    container.style.gridTemplateColumns = `repeat(${state.print.cols}, 1fr)`;

    document.getElementById('print-modal-subtitle').textContent = `Format ${state.print.paperSize.toUpperCase()} • ${state.print.cols * state.print.rows} Kartu per Halaman`;

    // Render Grid items preview
    container.innerHTML = '';
    const cardsPerPage = state.print.cols * state.print.rows;
    const previewStudents = state.students.slice(0, cardsPerPage);

    previewStudents.forEach((student, idx) => {
      const cardDiv = document.createElement('div');
      cardDiv.className = 'grid-card-item';
      cardDiv.style.border = state.print.cropMarks ? '1px dashed #94a3b8' : 'none';
      cardDiv.innerHTML = `<div style="padding: 10px; font-size: 11px;">
        <strong>#${idx + 1} - ${student.nama}</strong><br>
        <span style="color:#64748b;">NISN: ${student.nisn} | ${student.kelas}</span>
      </div>`;
      container.appendChild(cardDiv);
    });
  }

  async function exportBulkPDF() {
    const { jsPDF } = window.jspdf;
    showToast('Memulai pembuatan file PDF massal...', 'info');

    const cardCanvasEl = document.getElementById('id-card-canvas');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: state.print.paperSize === 'f4' ? [215, 330] : 'a4'
    });

    const cardsPerPage = state.print.cols * state.print.rows;
    const totalStudents = state.students.length;
    let cardCount = 0;

    for (let i = 0; i < totalStudents; i++) {
      // Temporarily set live preview to student[i] to render canvas
      state.selectedStudentIndex = i;
      updateLivePreview();

      // Render DOM canvas to image data
      const canvasImg = await html2canvas(cardCanvasEl, { scale: 2, useCORS: true });
      const imgData = canvasImg.toDataURL('image/jpeg', 0.95);

      const pageIndex = Math.floor(cardCount / cardsPerPage);
      const posOnPage = cardCount % cardsPerPage;

      if (cardCount > 0 && posOnPage === 0) {
        pdf.addPage();
      }

      const col = posOnPage % state.print.cols;
      const row = Math.floor(posOnPage / state.print.cols);

      // Card dimensions in mm (standard credit card 85.6 x 54 mm)
      const isLandscape = cardCanvasEl.classList.contains('landscape');
      const cardW = isLandscape ? 85.6 : 54;
      const cardH = isLandscape ? 54 : 85.6;

      const marginX = 10;
      const marginY = 10;
      const gap = 4;

      const x = marginX + col * (cardW + gap);
      const y = marginY + row * (cardH + gap);

      pdf.addImage(imgData, 'JPEG', x, y, cardW, cardH);

      if (state.print.cropMarks) {
        pdf.setDrawColor(180, 180, 180);
        pdf.setLineDashPattern([1, 1], 0);
        pdf.rect(x, y, cardW, cardH);
      }

      cardCount++;
    }

    pdf.save(`Kartu_ID_Massal_${state.global.schoolName.replace(/\s+/g, '_')}.pdf`);
    document.getElementById('print-modal').classList.remove('active');
    showToast('File PDF Massal Berhasil Diunduh!', 'success');
  }

  // ----------------------------------------------------
  // 7. Update Live Canvas Renderer
  // ----------------------------------------------------
  function updateLivePreview() {
    const student = state.students[state.selectedStudentIndex] || {
      nisn: '0054829102', nama: 'BUDI SANTOSO', kelas: 'XII IPA 1', ruang: 'RUANG 04 / SESI 1'
    };

    document.getElementById('text-school-name').textContent = state.global.schoolName;
    document.getElementById('text-school-address').textContent = state.global.schoolAddress;
    document.getElementById('text-card-type').textContent = state.global.cardType.toUpperCase();
    document.getElementById('text-signer-title').textContent = state.global.signerTitle;
    document.getElementById('text-signer-name').textContent = state.global.signerName;
    document.getElementById('text-signer-nip').textContent = state.global.signerNip;

    // Student fields
    document.getElementById('text-student-name').textContent = student.nama || '-';
    document.getElementById('text-student-nisn').textContent = student.nisn || '-';
    document.getElementById('text-student-class').textContent = student.kelas || '-';
    document.getElementById('text-student-room').textContent = student.ruang || '-';

    // Student Photo
    const photoImg = document.getElementById('img-student-photo');
    if (student.photoUrl) {
      photoImg.src = student.photoUrl;
    } else {
      photoImg.src = 'https://api.iconify.design/lucide:user.svg?color=%2394a3b8';
    }

    // Schedule Table Canvas Render
    const scheduleEl = document.getElementById('el-schedule');
    const scheduleTbody = document.getElementById('canvas-schedule-tbody');
    if (scheduleEl && scheduleTbody) {
      scheduleEl.style.display = state.global.scheduleEnabled ? 'block' : 'none';
      scheduleTbody.innerHTML = state.global.scheduleRows.map(row => `
        <tr>
          <td>${row.day}</td>
          <td>${row.time}</td>
          <td><strong>${row.subject}</strong></td>
        </tr>
      `).join('');
    }

    generateQRCodeForStudent(student);
  }

  // ----------------------------------------------------
  // Toast Helper
  // ----------------------------------------------------
  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fa-solid fa-circle-info"></i> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

})();
