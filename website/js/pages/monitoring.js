/* ==========================================================================
   AquaGuard AI — Page 2: Live Water Leakage Monitoring
   Individual dispenser telemetry, SIMULATE WATER LEAKAGE & Reset Simulation.
   ========================================================================== */

(function (global) {
  function render() {
    var Storage = global.AquaGuard.Storage;
    var Icons = global.AquaGuard.Icons;
    var Charts = global.AquaGuard.Charts;
    var esc = Storage.utils.escapeHtml;
    var state = Storage.load();

    var dispensers = state.dispensers || [];
    if (dispensers.length === 0) {
      return '<div class="card empty-state">No dispensers registered. Add one in Dispensers &amp; Sensors.</div>';
    }

    var selected = dispensers.filter(function (d) { return d.id === state.selectedDispenserId; })[0] || dispensers[0];
    state.selectedDispenserId = selected.id;

    var threshold = Number(state.settings.moistureThreshold) || 55;
    var isLeak = selected.status === 'Water Leakage Detected';
    var isAck = selected.status === 'Acknowledged';
    var activeIncident = state.incidents.filter(function (inc) {
      return inc.dispenserId === selected.id && (inc.status === 'Active' || inc.status === 'Acknowledged');
    })[0];

    var dispenserHistory = state.incidents.filter(function (inc) {
      return inc.dispenserId === selected.id;
    });

    var leftListHtml = dispensers.map(function (d) {
      var dLeak = d.status === 'Water Leakage Detected';
      var dAck = d.status === 'Acknowledged';
      var selCls = d.id === selected.id ? 'selected' : '';
      var leakCls = dLeak ? 'is-leaking' : '';
      var badgeCls = dLeak ? 'badge-leak' : (dAck ? 'badge-acknowledged' : 'badge-normal');
      var barCls = dLeak ? 'danger' : (dAck ? 'warning' : '');
      return (
        '<button class="dispenser-select-card ' + selCls + ' ' + leakCls + '" data-select-dispenser="' + esc(d.id) + '">' +
          '<div class="dispenser-row-top">' +
            '<span class="dispenser-id-tag">' + esc(d.id) + '</span>' +
            '<span class="badge ' + badgeCls + '">' + esc(d.status) + '</span>' +
          '</div>' +
          '<div class="dispenser-loc-title">' + esc(d.name) + '</div>' +
          '<div style="font-size:12px;color:var(--text-muted);">' + esc(d.location) + '</div>' +
          '<div class="moisture-bar-track"><div class="moisture-bar-fill ' + barCls + '" style="width:' + Math.min(100, d.currentReading) + '%;"></div></div>' +
          '<div class="dispenser-reading-inline">' +
            '<span>Reading: <strong>' + d.currentReading + '%</strong></span>' +
            '<span>' + Storage.utils.formatTimeOnly(d.lastMonitoredAt) + '</span>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    var warningHtml = '';
    if (isLeak) {
      warningHtml =
        '<div class="leak-warning-box" role="alert">' +
          '<div>' +
            '<div class="leak-warning-title">' + Icons.get('incidents') + ' WATER LEAKAGE DETECTED — IMMEDIATE ATTENTION REQUIRED</div>' +
            '<div class="leak-warning-text">Sensor reading (' + selected.currentReading + '%) exceeded threshold (' + threshold + '%). ' +
            (activeIncident ? 'Incident <strong>' + esc(activeIncident.id) + '</strong> created and cleaning staff notified.' : '') + '</div>' +
          '</div>' +
          '<button class="btn btn-sm btn-danger" id="btn-jump-cleaning">Go to Cleaning Dispatch</button>' +
        '</div>';
    } else if (isAck) {
      warningHtml =
        '<div class="leak-warning-box" style="background:var(--amber-50);border-color:var(--amber-200);">' +
          '<div>' +
            '<div class="leak-warning-title" style="color:var(--amber-700);">' + Icons.get('cleaning') + ' CLEANUP IN PROGRESS (ACKNOWLEDGED)</div>' +
            '<div class="leak-warning-text" style="color:#78350f;">Incident <strong>' + esc(activeIncident ? activeIncident.id : '') + '</strong> acknowledged by ' + esc(activeIncident ? activeIncident.assignedTeamName : 'cleaning team') + '.</div>' +
          '</div>' +
          '<button class="btn btn-sm btn-warning" id="btn-jump-cleaning">Manage Dispatch</button>' +
        '</div>';
    }

    var badgeClsSelected = isLeak ? 'badge-leak' : (isAck ? 'badge-acknowledged' : 'badge-normal');

    var rightDetailHtml =
      '<div class="card ' + (isLeak ? 'card-alert' : 'card-mint') + '">' +
        warningHtml +
        '<div class="card-header" style="flex-wrap:wrap;">' +
          '<div>' +
            '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
              '<span class="dispenser-id-tag" style="font-size:13px;">' + esc(selected.id) + '</span>' +
              '<h2 class="card-title" style="font-size:19px;">' + esc(selected.name) + '</h2>' +
              '<span class="badge ' + badgeClsSelected + '"><span class="pulse-dot ' + (isLeak ? 'red' : (isAck ? 'amber' : 'green')) + '"></span>' + esc(selected.status) + '</span>' +
            '</div>' +
            '<p class="card-subtitle" style="margin-top:4px;">Location: <strong>' + esc(selected.location) + '</strong> • Hardware Node: <code>' + esc(selected.hardwareNodeId) + '</code></p>' +
          '</div>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
            '<button id="btn-simulate-leak" class="btn btn-danger btn-lg">' +
              Icons.get('incidents') + ' SIMULATE WATER LEAKAGE' +
            '</button>' +
            '<button id="btn-reset-simulation" class="btn btn-secondary btn-lg">' +
              Icons.get('refresh') + ' Reset Simulation' +
            '</button>' +
          '</div>' +
        '</div>' +

        '<div class="sensor-hero-metrics">' +
          '<div class="sensor-metric-box">' +
            '<div class="sensor-metric-label">Moisture Reading</div>' +
            '<div class="sensor-metric-val" style="color:' + (isLeak ? 'var(--red-600)' : 'var(--green-700)') + ';">' + selected.currentReading + '%</div>' +
          '</div>' +
          '<div class="sensor-metric-box">' +
            '<div class="sensor-metric-label">Raw Sensor ADC</div>' +
            '<div class="sensor-metric-val">' + selected.rawAdc + ' <span style="font-size:12px;font-weight:500;color:var(--text-muted);">/ 4095</span></div>' +
          '</div>' +
          '<div class="sensor-metric-box">' +
            '<div class="sensor-metric-label">Alert Threshold</div>' +
            '<div class="sensor-metric-val">' + threshold + '%</div>' +
          '</div>' +
          '<div class="sensor-metric-box">' +
            '<div class="sensor-metric-label">Last Monitored</div>' +
            '<div class="sensor-metric-val" style="font-size:15px;">' + Storage.utils.formatTimeOnly(selected.lastMonitoredAt) + '</div>' +
          '</div>' +
        '</div>' +

        '<div style="background:#ffffff;border:1px solid var(--border-light);border-radius:12px;padding:14px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
            '<strong style="font-size:13px;">Live Moisture Telemetry Waveform</strong>' +
            '<span style="font-size:12px;color:var(--text-muted);">Mode: ' + (state.settings.mode === 'simulation' ? 'Simulation Prototype' : 'Hardware API') + '</span>' +
          '</div>' +
          Charts.renderSparkline(selected.recentReadings, threshold, isLeak) +
        '</div>' +

        '<div class="ai-explain-box">' +
          '<div class="ai-explain-header">' +
            '<span>' + Icons.get('cpu') + ' AI-Assisted Detection Analysis (Threshold + Spike Anomaly Prototype)</span>' +
            '<span class="badge badge-info">Zone Priority: ' + esc(selected.zonePriority) + '</span>' +
          '</div>' +
          '<div class="ai-explain-body">' + esc(selected.lastExplanation || 'Monitoring dry floor baseline.') + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="card section-gap">' +
        '<div class="card-header">' +
          '<div>' +
            '<h3 class="card-title">Leakage Detection History — ' + esc(selected.id) + '</h3>' +
            '<p class="card-subtitle">All recorded incidents for ' + esc(selected.location) + '</p>' +
          '</div>' +
        '</div>' +
        (dispenserHistory.length === 0
          ? '<div class="empty-state">No leakage incidents recorded for this dispenser yet. Click <strong>SIMULATE WATER LEAKAGE</strong> above to test detection.</div>'
          : '<div class="table-wrap"><table><thead><tr>' +
              '<th>Incident ID</th><th>Detected At</th><th>Reading</th><th>Severity</th><th>Status</th><th>Resolution Time</th>' +
            '</tr></thead><tbody>' +
            dispenserHistory.map(function (inc) {
              var sBadge = inc.status === 'Active' ? 'badge-active' : (inc.status === 'Acknowledged' ? 'badge-acknowledged' : 'badge-resolved');
              var sevBadge = inc.severity === 'Critical' ? 'badge-critical' : (inc.severity === 'High' ? 'badge-high' : 'badge-medium');
              return (
                '<tr>' +
                  '<td><strong>' + esc(inc.id) + '</strong></td>' +
                  '<td>' + Storage.utils.formatDateTime(inc.detectedAt) + '</td>' +
                  '<td>' + inc.sensorReading + '% (Peak ' + (inc.peakReading || inc.sensorReading) + '%)</td>' +
                  '<td><span class="badge ' + sevBadge + '">' + esc(inc.severity) + '</span></td>' +
                  '<td><span class="badge ' + sBadge + '">' + esc(inc.status) + '</span></td>' +
                  '<td>' + Storage.utils.formatDuration(inc.resolutionTimeSec) + '</td>' +
                '</tr>'
              );
            }).join('') +
            '</tbody></table></div>') +
      '</div>';

    return (
      '<section class="grid grid-monitoring-split">' +
        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">Monitored Dispensers</h2>' +
              '<p class="card-subtitle">Select a unit to inspect</p>' +
            '</div>' +
          '</div>' +
          '<div class="dispenser-list-stack">' + leftListHtml + '</div>' +
        '</div>' +
        '<div>' + rightDetailHtml + '</div>' +
      '</section>'
    );
  }

  function bind(container) {
    var Storage = global.AquaGuard.Storage;
    var Detection = global.AquaGuard.Detection;
    var App = global.AquaGuard.App;
    var UI = global.AquaGuard.UI;

    var selectBtns = container.querySelectorAll('[data-select-dispenser]');
    for (var i = 0; i < selectBtns.length; i++) {
      selectBtns[i].addEventListener('click', function () {
        var id = this.getAttribute('data-select-dispenser');
        var state = Storage.load();
        state.selectedDispenserId = id;
        Storage.save();
        App.renderCurrentPage();
      });
    }

    var simBtn = container.querySelector('#btn-simulate-leak');
    if (simBtn) {
      simBtn.addEventListener('click', function () {
        var state = Storage.load();
        UI.showLoading(260);
        var result = Detection.simulateLeakage(state.selectedDispenserId);
        if (result && !result.incident && result.evaluation.activeIncident) {
          UI.showToast(
            'Duplicate Alert Suppressed',
            'Incident ' + result.evaluation.activeIncident.id + ' is already active for ' + result.dispenser.id + '. Peak reading updated.',
            'warning'
          );
        }
        App.renderCurrentPage();
      });
    }

    var resetBtn = container.querySelector('#btn-reset-simulation');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        var state = Storage.load();
        UI.showLoading(220);
        Detection.resetSimulation(state.selectedDispenserId);
        UI.showToast('Simulation Reset', 'Dispenser ' + state.selectedDispenserId + ' restored to normal dry floor baseline.', 'success');
        App.renderCurrentPage();
      });
    }

    var jumpBtn = container.querySelector('#btn-jump-cleaning');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', function () {
        App.navigate('cleaning-team');
      });
    }
  }

  global.AquaGuard = global.AquaGuard || {};
  global.AquaGuard.Pages = global.AquaGuard.Pages || {};
  global.AquaGuard.Pages.monitoring = { render: render, bind: bind };
})(window);
