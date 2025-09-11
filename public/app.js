(function () {
  const partsMaster = new Map();
  // seed mock parts master
  [
    { manufacturerCode: 'ACME', partNumber: 'P-1001', description: 'Seal Kit' },
    { manufacturerCode: 'ACME', partNumber: 'P-1002', description: 'Bearing 6203' },
    { manufacturerCode: 'ACME', partNumber: 'P-1003', description: 'Magneto Coil' },
    { manufacturerCode: 'GLOBEX', partNumber: 'GX-77', description: 'Blade Assembly' },
    { manufacturerCode: 'GLOBEX', partNumber: 'GX-88', description: 'Drive Belt' }
  ].forEach(p => partsMaster.set(keyFor(p.manufacturerCode, p.partNumber), p));

  const models = [
    {
      id: 'M-001',
      manufacturerCode: 'ACME',
      code: 'MOWER-200',
      description: 'Acme Mower 200',
      enforceBOM: true,
      flagNonBOM: false,
      bom: [
        { manufacturerCode: 'ACME', partNumber: 'P-1001', description: 'Seal Kit' },
        { manufacturerCode: 'ACME', partNumber: 'P-1002', description: 'Bearing 6203' }
      ]
    },
    {
      id: 'M-002',
      manufacturerCode: 'GLOBEX',
      code: 'TRIM-500',
      description: 'Globex Trimmer 500',
      enforceBOM: false,
      flagNonBOM: true,
      bom: [
        { manufacturerCode: 'GLOBEX', partNumber: 'GX-77', description: 'Blade Assembly' }
      ]
    }
  ];

  function keyFor(mfr, pn) { return `${mfr}::${pn}`.toUpperCase(); }

  const dom = {};
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function renderModelCards() {
    const grid = dom.modelsGrid;
    grid.innerHTML = '';
    const term = dom.modelSearch.value.trim().toLowerCase();
    models
      .filter(m => !term || m.code.toLowerCase().includes(term) || m.description.toLowerCase().includes(term) || m.manufacturerCode.toLowerCase().includes(term))
      .forEach(m => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
          <h3>${m.code}</h3>
          <p>${m.description}</p>
          <div class="actions">
            <button data-id="${m.id}" class="primary edit-model">Edit</button>
          </div>
        `;
        grid.appendChild(card);
      });
    qsa('.edit-model', grid).forEach(btn => btn.addEventListener('click', onOpenEdit));
  }

  let currentModel = null;
  let bomSort = { key: 'partNumber', dir: 'asc' };

  function onOpenEdit(e) {
    const modelId = e.currentTarget.getAttribute('data-id');
    currentModel = models.find(m => m.id === modelId) || models[0];
    populateEditModal(currentModel);
    showModal(dom.editModal);
  }

  function populateEditModal(model) {
    dom.modelManufacturerCode.value = model.manufacturerCode;
    dom.modelCode.value = model.code;
    dom.modelDescription.value = model.description;
    dom.enforceBOM.checked = !!model.enforceBOM;
    dom.flagNonBOM.checked = !!model.flagNonBOM;
    dom.uploadFeedback.textContent = '';
    renderBOMTable();
  }

  function renderBOMTable() {
    const tbody = qs('tbody', dom.bomTable);
    const term = dom.bomSearch.value.trim().toLowerCase();
    let rows = currentModel.bom.slice();
    if (term) {
      rows = rows.filter(r =>
        r.partNumber.toLowerCase().includes(term) ||
        (r.description || '').toLowerCase().includes(term)
      );
    }
    rows.sort((a, b) => {
      const k = bomSort.key;
      const av = (a[k] || '').toString().toLowerCase();
      const bv = (b[k] || '').toString().toLowerCase();
      if (av < bv) return bomSort.dir === 'asc' ? -1 : 1;
      if (av > bv) return bomSort.dir === 'asc' ? 1 : -1;
      return 0;
    });
    tbody.innerHTML = '';
    rows.forEach((r, idx) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${r.manufacturerCode}</td>
        <td>${r.partNumber}</td>
        <td>${r.description || ''}</td>
        <td class="actions-col">
          <div class="row-actions">
            <button class="danger" data-idx="${idx}">Delete</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
    // bind delete
    qsa('button.danger', tbody).forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-idx'));
        // find actual index in currentModel.bom given sort/filter
        const term = dom.bomSearch.value.trim().toLowerCase();
        let view = currentModel.bom.slice();
        if (term) {
          view = view.filter(r => r.partNumber.toLowerCase().includes(term) || (r.description || '').toLowerCase().includes(term));
        }
        view.sort((a, b) => {
          const k = bomSort.key;
          const av = (a[k] || '').toString().toLowerCase();
          const bv = (b[k] || '').toString().toLowerCase();
          if (av < bv) return bomSort.dir === 'asc' ? -1 : 1;
          if (av > bv) return bomSort.dir === 'asc' ? 1 : -1;
          return 0;
        });
        const row = view[idx];
        const originalIndex = currentModel.bom.findIndex(r => r.manufacturerCode === row.manufacturerCode && r.partNumber === row.partNumber);
        if (originalIndex >= 0) currentModel.bom.splice(originalIndex, 1);
        renderBOMTable();
      });
    });
  }

  function showModal(el) { el.classList.add('show'); el.setAttribute('aria-hidden', 'false'); }
  function hideModal(el) { el.classList.remove('show'); el.setAttribute('aria-hidden', 'true'); }

  function bindModalWiring() {
    // close handlers
    qsa('[data-close]').forEach(el => el.addEventListener('click', () => {
      const modal = el.closest('.modal');
      if (modal) hideModal(modal);
    }));
    // sorting
    qsa('th[data-sort]', dom.bomTable).forEach(th => th.addEventListener('click', () => {
      const key = th.getAttribute('data-sort');
      if (bomSort.key === key) {
        bomSort.dir = bomSort.dir === 'asc' ? 'desc' : 'asc';
      } else {
        bomSort.key = key; bomSort.dir = 'asc';
      }
      renderBOMTable();
    }));
    // search
    dom.bomSearch.addEventListener('input', renderBOMTable);
    // toggles
    dom.enforceBOM.addEventListener('change', () => { if (currentModel) currentModel.enforceBOM = dom.enforceBOM.checked; });
    dom.flagNonBOM.addEventListener('change', () => { if (currentModel) currentModel.flagNonBOM = dom.flagNonBOM.checked; });
    // add part
    dom.btnAddPart.addEventListener('click', () => showModal(dom.addPartModal));
    dom.btnConfirmAddPart.addEventListener('click', onConfirmAddPart);
    // save
    dom.btnSave.addEventListener('click', () => { hideModal(dom.editModal); });
    // template
    dom.btnDownloadTemplate.addEventListener('click', downloadTemplate);
    dom.fileUpload.addEventListener('change', handleUpload);
  }

  function onConfirmAddPart() {
    const manufacturerCode = dom.addPartManufacturerCode.value.trim();
    const partNumber = dom.addPartNumber.value.trim();
    if (!manufacturerCode || !partNumber) return;
    const k = keyFor(manufacturerCode, partNumber);
    const master = partsMaster.get(k);
    if (!master) {
      dom.uploadFeedback.textContent = `Part ${manufacturerCode} / ${partNumber} not found in Parts Master.`;
      return;
    }
    if (!currentModel.bom.find(p => keyFor(p.manufacturerCode, p.partNumber) === k)) {
      currentModel.bom.push({ manufacturerCode: master.manufacturerCode, partNumber: master.partNumber, description: master.description });
      renderBOMTable();
    }
    dom.addPartManufacturerCode.value = '';
    dom.addPartNumber.value = '';
    hideModal(dom.addPartModal);
  }

  function downloadTemplate() {
    const csv = 'ManufacturerCode,PartNumber\nACME,P-1001\nACME,P-1002\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'bom_template.csv';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  function handleUpload(evt) {
    const file = evt.target.files && evt.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const { added, missing } = importCsv(text);
      dom.uploadFeedback.textContent = `${added} parts added to BOM. ${missing.length} missing in Parts Master.`;
      if (missing.length) {
        dom.missingPartsList.innerHTML = '';
        missing.forEach(m => {
          const li = document.createElement('li');
          li.textContent = `${m.manufacturerCode} / ${m.partNumber}`;
          dom.missingPartsList.appendChild(li);
        });
        showModal(dom.missingPartsModal);
        dom.btnAddMissingParts.onclick = () => {
          // Add to master, but not to BOM automatically
          missing.forEach(m => {
            const k = keyFor(m.manufacturerCode, m.partNumber);
            partsMaster.set(k, { manufacturerCode: m.manufacturerCode, partNumber: m.partNumber, description: m.description || '' });
          });
          hideModal(dom.missingPartsModal);
        };
      }
      renderBOMTable();
      evt.target.value = '';
    };
    reader.readAsText(file);
  }

  function importCsv(text) {
    // Basic CSV parse: ManufacturerCode,PartNumber[,Description]
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (!lines.length) return { added: 0, missing: [] };
    const header = lines[0].toLowerCase();
    const hasHeader = header.includes('manufacturer') && header.includes('part');
    const rows = lines.slice(hasHeader ? 1 : 0);
    let added = 0;
    const missing = [];
    rows.forEach(row => {
      const cols = row.split(',').map(c => c.trim());
      if (!cols[0] || !cols[1]) return;
      const manufacturerCode = cols[0];
      const partNumber = cols[1];
      const description = cols[2] || '';
      const k = keyFor(manufacturerCode, partNumber);
      const master = partsMaster.get(k);
      if (!master) {
        missing.push({ manufacturerCode, partNumber, description });
        return;
        }
      if (!currentModel.bom.find(p => keyFor(p.manufacturerCode, p.partNumber) === k)) {
        currentModel.bom.push({ manufacturerCode: master.manufacturerCode, partNumber: master.partNumber, description: master.description });
        added += 1;
      }
    });
    return { added, missing };
  }

  function initDomRefs() {
    dom.modelsGrid = qs('#modelsGrid');
    dom.modelSearch = qs('#modelSearch');
    dom.btnSearch = qs('#btnSearch');
    dom.editModal = qs('#editModal');
    dom.modelManufacturerCode = qs('#modelManufacturerCode');
    dom.modelCode = qs('#modelCode');
    dom.modelDescription = qs('#modelDescription');
    dom.enforceBOM = qs('#enforceBOM');
    dom.flagNonBOM = qs('#flagNonBOM');
    dom.bomSearch = qs('#bomSearch');
    dom.bomTable = qs('#bomTable');
    dom.btnAddPart = qs('#btnAddPart');
    dom.btnSave = qs('#btnSave');
    dom.btnDownloadTemplate = qs('#btnDownloadTemplate');
    dom.fileUpload = qs('#fileUpload');
    dom.uploadFeedback = qs('#uploadFeedback');
    // dialogs
    dom.missingPartsModal = qs('#missingPartsModal');
    dom.missingPartsList = qs('#missingPartsList');
    dom.btnAddMissingParts = qs('#btnAddMissingParts');
    dom.addPartModal = qs('#addPartModal');
    dom.addPartManufacturerCode = qs('#addPartManufacturerCode');
    dom.addPartNumber = qs('#addPartNumber');
    dom.btnConfirmAddPart = qs('#btnConfirmAddPart');
  }

  function bindGlobal() {
    dom.btnSearch.addEventListener('click', renderModelCards);
    dom.modelSearch.addEventListener('input', renderModelCards);
  }

  function init() {
    initDomRefs();
    bindGlobal();
    renderModelCards();
    bindModalWiring();
    // auto-open first model to showcase
    const firstEdit = document.querySelector('.edit-model');
    if (firstEdit) firstEdit.click();
  }

  window.BOMApp = { init };
})();

