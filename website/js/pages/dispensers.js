/* ==========================================================================
   AquaGuard AI — Page 5: Dispensers & Sensors Management (CRUD)
   Add, edit, remove dispensers, assign locations, and inspect sensor health.
   ========================================================================== */

(function (global) {
  function openDispenserModal(existing) {
    var Storage = global.AquaGuard.Storage;
    var UI = global.AquaGuard.UI;
    var App = global.AquaGuard.App;
    var esc = Storage.utils.escapeHtml;
    var state = Storage.load();
    var isEdit = Boolean(existing);

    var title = isEdit ? 'Edit Dispenser — ' + existing.id : 'Add New Water Dispenser';
    var defaultSeq = state.settings.nextDispenserSeq || (state.dispensers.length + 1);
    var autoId = 'AQ-D' + (defaultSeq < 10 ? '0' + defaultSeq : defaultSeq);

    var formHtml =
      '<form id="dispenser-form" class="form-grid" novalidate>' +
        '<div class="form-group">' +
          '<label class="form-label" for="disp-id">Dispenser ID</label>' +
          '<input id="disp-id" class="input" type="text" value="' + esc(isEdit ? existing.id : autoId) + '" ' + (isEdit ? 'readonly style="background:#f3faf6;"' : '') + ' required />' +
        '</div>' +
        '<div class="form-group">' +
          '<label class="form-label" for="disp-priority">Zone Priority</label>' +
          '<select id="disp-priority" class="select">' +
            ['Critical', 'High', 'Medium'].map(function (p) {
              var sel = (isEdit ? existing.zonePriority : 'High') === p ? 'selected' : '';
              return '<option value="' + p + '" ' + sel + '>' + p + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div class="form-group full">' +
          '<label class="form-label" for="disp-name">Dispenser Name *</label>' +
          '<input id="disp-name" class="input" type="text" placeholder="e.g., Block C Mechanical Wing Cooler" value="' + esc(isEdit ? existing.name : '') + '" required />' +
        '</div>' +
        '<div class="form-group full">' +
          '<label class="form-label" for="disp-location">Assigned Campus Location *</label>' +
          '<input id="disp-location" class="input" type="text" placeholder="e.g., Block C — 1st Floor Near Lecture Hall 4" value="' + esc(isEdit ? existing.location : '') + '" required />' +
        '</div>' +
        '<div class="form-group">' +
          '<label class="form-label" for="disp-node">Hardware Node ID</label>' +
          '<input id="disp-node" class="input" type="text" placeholder="ESP32-NODE-X01" value="' + esc(isEdit ? existing.hardwareNodeId : 'ESP32-NODE-0' + defaultSeq) + '" />' +
        '</div>' +
        '<div class="form-group">' +
          '<label class="form-label" for="disp-baseline">Dry Baseline Moisture (%)</label>' +
          '<input id="disp-baseline" class="input" type="number" min="2" max="40" step="0.5" value="' + esc(isEdit ? existing.baselineMoisture : 14) + '" />' +
        '</div>' +
        '<div id="disp-form-error" class="form-error full hidden"></div>' +
        '<div class="modal-footer full" style="margin-top:6px;">' +
          '<button type="button" class="btn btn-secondary" id="disp-cancel-btn">Cancel</button>' +
          '<button type="submit" class="btn btn-primary">' + (isEdit ? 'Save Changes' : 'Register Dispenser') + '</button>' +
        '</div>' +
      '</form>';

    UI.openModal(title, formHtml);

    var cancelBtn = document.getElementById('disp-cancel-btn');
    if (cancelBtn) cancelBtn.addEventListener('click', UI.closeModal);

    var form = document.getElementById('dispenser-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var idVal = document.getElementById('disp-id').value.trim().toUpperCase();
        var nameVal = document.getElementById('disp-name').value.trim();
        var locVal = document.getElementById('disp-location').value.trim();
        var priorityVal = document.getElementById('disp-priority').value;
        var nodeVal = document.getElementById('disp-node').value.trim() || ('ESP32-' + idVal);
        var baselineVal = parseFloat(document.getElementById('disp-baseline').value);
        var errEl = document.getElementById('disp-form-error');

        if (!idVal || !/^[A-Z0-9-]+$/.test(idVal)) {
          errEl.textContent = 'Please enter a valid Dispenser ID (letters, numbers, hyphens only).';
          errEl.classList.remove('hidden');
          return;
        }
        if (nameVal.length < 3) {
          errEl.textContent = 'Dispenser name must be at least 3 characters.';
          errEl.classList.remove('hidden');
          return;
        }
        if (locVal.length < 4) {
          errEl.textContent = 'Please specify a clear campus location.';
          errEl.classList.remove('hidden');
          return;
        }
        if (isNaN(baselineVal) || baselineVal < 2 || baselineVal > 40) {
          errEl.textContent = 'Dry baseline moisture must be between 2% and 40%.';
          errEl.classList.remove('hidden');
          return;
        }

        if (isEdit) {
          existing.name = nameVal;
          existing.location = locVal;
          existing.zonePriority = priorityVal;
          existing.hardwareNodeId = nodeVal;
          existing.baselineMoisture = baselineVal;
          Storage.save();
          UI.closeModal();
          UI.showToast('Dispenser Updated', existing.id + ' information saved.', 'success');
        } else {
          var duplicate = state.dispensers.some(function (d) { return d.id === idVal; });
          if (duplicate) {
            errEl.textContent = 'Dispenser ID ' + idVal + ' already exists. Choose a unique ID.';
            errEl.classList.remove('hidden');
            return;
          }
          var nowIso = new Date().toISOString();
          state.dispensers.push({
            id: idVal,
            name: nameVal,
            location: locVal,
            zonePriority: priorityVal,
            baselineMoisture: baselineVal,
            currentReading: baselineVal,
            rawAdc: global.AquaGuard.Detection.moistureToRawAdc(baselineVal),
            status: 'Normal',
            hardwareNodeId: nodeVal,
            firmwareVersion: state.settings.mode === 'simulation' ? 'v1.4.2-sim' : 'v1.4.2-hw',
            lastMonitoredAt: nowIso,
            recentReadings: [baselineVal, baselineVal, baselineVal, baselineVal, baselineVal],
            lastExplanation: 'Newly registered unit monitoring dry floor baseline (' + baselineVal + '% moisture).'
          });
          state.settings.nextDispenserSeq = defaultSeq + 1;
          state.selectedDispenserId = idVal;
          Storage.save();
          UI.closeModal();
          UI.showToast('Dispenser Registered', idVal + ' added at ' + locVal + '.', 'success');
        }

        App.renderCurrentPage();
      });
    }
  }

  function confirmRemoveDispenser(dispenser) {
    var Storage = global.AquaGuard.Storage;
    var UI = global.AquaGuard.UI;
    var App = global.AquaGuard.App;
    var esc = Storage.utils.escapeHtml;

    UI.openModal('Remove Dispenser — ' + dispenser.id,
      '<p>Are you sure you want to remove <strong>' + esc(dispenser.name) + '</strong> located at <strong>' + esc(dispenser.location) + '</strong>?</p>' +
      '<p style="font-size:12.5px;color:var(--text-muted);margin-top:8px;">Historical incidents will remain preserved in the audit ledger, and any open incident for this unit will be closed.</p>' +
      '<div class="modal-footer">' +
        '<button type="button" class="btn btn-secondary" id="rm-cancel-btn">Cancel</button>' +
        '<button type="button" class="btn btn-danger" id="rm-confirm-btn">Remove Dispenser</button>' +
      '</div>'
    );

    document.getElementById('rm-cancel-btn').addEventListener('click', UI.closeModal);
    document.getElementById('rm-confirm-btn').addEventListener('click', function () {
      var state = Storage.load();
      var nowIso = new Date().toISOString();
      state.dispensers = state.dispensers.filter(function (d) { return d.id !== dispenser.id; });
      state.incidents.forEach(function (inc) {
        if (inc.dispenserId === dispenser.id && inc.status !== 'Resolved') {
          inc.status = 'Resolved';
          inc.resolvedAt = nowIso;
          inc.resolutionTimeSec = Math.max(1, Math.round((Date.now() - new Date(inc.detectedAt).getTime()) / 1000));
        }
      });
      if (state.selectedDispenserId === dispenser.id) {
        state.selectedDispenserId = state.dispensers[0] ? state.dispensers[0].id : null;
      }
      Storage.save();
      UI.closeModal();
      UI.showToast('Dispenser Removed', dispenser.id + ' removed from active campus monitoring.', 'warning');
      App.renderCurrentPage();
    });
  }

  function render() {
    var Storage = global.AquaGuard.Storage;
    var Icons = global.AquaGuard.Icons;
    var esc = Storage.utils.escapeHtml;
    var state = Storage.load();
    var dispensers = state.dispensers || [];

    return (
      '<section class="card">' +
        '<div class="card-header">' +
          '<div>' +
            '<h2 class="card-title">Dispensers &amp; Sensor Fleet Management</h2>' +
            '<p class="card-subtitle">Register campus water dispensers, assign locations, and monitor individual hardware sensor nodes</p>' +
          '</div>' +
          '<button id="btn-add-dispenser" class="btn btn-primary">' + Icons.get('plus') + ' Add Dispenser</button>' +
        '</div>' +

        (dispensers.length === 0
          ? '<div class="empty-state">No water dispensers registered yet. Click <strong>Add Dispenser</strong> to begin.</div>'
          : '<div class="table-wrap"><table><thead><tr>' +
              '<th>ID</th><th>Dispenser &amp; Location</th><th>Hardware Node</th><th>Zone Priority</th>' +
              '<th>Sensor Reading</th><th>Status</th><th>Last Sync</th><th>Actions</th>' +
            '</tr></thead><tbody>' +
            dispensers.map(function (d) {
              var isLeak = d.status === 'Water Leakage Detected';
              var isAck = d.status === 'Acknowledged';
              var sBadge = isLeak ? 'badge-leak' : (isAck ? 'badge-acknowledged' : 'badge-normal');
              var pBadge = d.zonePriority === 'Critical' ? 'badge-critical' : (d.zonePriority === 'High' ? 'badge-high' : 'badge-medium');
              return (
                '<tr>' +
                  '<td><span class="dispenser-id-tag">' + esc(d.id) + '</span></td>' +
                  '<td><div style="font-weight:700;">' + esc(d.name) + '</div><div style="font-size:12px;color:var(--text-muted);">' + esc(d.location) + '</div></td>' +
                  '<td><code>' + esc(d.hardwareNodeId) + '</code><div style="font-size:11.5px;color:var(--text-muted);">' + esc(d.firmwareVersion || 'v1.4') + '</div></td>' +
                  '<td><span class="badge ' + pBadge + '">' + esc(d.zonePriority) + '</span></td>' +
                  '<td><strong>' + d.currentReading + '%</strong><div style="font-size:11.5px;color:var(--text-muted);">ADC ' + d.rawAdc + ' • Base ' + d.baselineMoisture + '%</div></td>' +
                  '<td><span class="badge ' + sBadge + '">' + esc(d.status) + '</span></td>' +
                  '<td>' + Storage.utils.formatTimeOnly(d.lastMonitoredAt) + '</td>' +
                  '<td><div style="display:flex;gap:6px;">' +
                    '<button class="btn btn-xs btn-secondary" data-monitor-disp="' + esc(d.id) + '">Monitor</button>' +
                    '<button class="btn btn-xs btn-secondary" data-edit-disp="' + esc(d.id) + '">' + Icons.get('edit') + '</button>' +
                    '<button class="btn btn-xs btn-ghost" style="color:var(--red-600);" data-del-disp="' + esc(d.id) + '" aria-label="Remove ' + esc(d.id) + '">' + Icons.get('trash') + '</button>' +
                  '</div></td>' +
                '</tr>'
              );
            }).join('') +
            '</tbody></table></div>') +
      '</section>'
    );
  }

  function bind(container) {
    var Storage = global.AquaGuard.Storage;
    var App = global.AquaGuard.App;
    var state = Storage.load();

    var addBtn = container.querySelector('#btn-add-dispenser');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        openDispenserModal(null);
      });
    }

    var monBtns = container.querySelectorAll('[data-monitor-disp]');
    for (var m = 0; m < monBtns.length; m++) {
      monBtns[m].addEventListener('click', function () {
        state.selectedDispenserId = this.getAttribute('data-monitor-disp');
        Storage.save();
        App.navigate('monitoring');
      });
    }

    var editBtns = container.querySelectorAll('[data-edit-disp]');
    for (var e = 0; e < editBtns.length; e++) {
      editBtns[e].addEventListener('click', function () {
        var id = this.getAttribute('data-edit-disp');
        var disp = state.dispensers.filter(function (d) { return d.id === id; })[0];
        if (disp) openDispenserModal(disp);
      });
    }

    var delBtns = container.querySelectorAll('[data-del-disp]');
    for (var d = 0; d < delBtns.length; d++) {
      delBtns[d].addEventListener('click', function () {
        var id = this.getAttribute('data-del-disp');
        var disp = state.dispensers.filter(function (x) { return x.id === id; })[0];
        if (disp) confirmRemoveDispenser(disp);
      });
    }
  }

  global.AquaGuard = global.AquaGuard || {};
  global.AquaGuard.Pages = global.AquaGuard.Pages || {};
  global.AquaGuard.Pages.dispensers = { render: render, bind: bind };
})(window);
