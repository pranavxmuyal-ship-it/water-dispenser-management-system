/* ==========================================================================
   AquaGuard AI — Page 1: Campus Overview Dashboard
   ========================================================================== */

(function (global) {
  function render() {
    var Storage = global.AquaGuard.Storage;
    var Icons = global.AquaGuard.Icons;
    var esc = Storage.utils.escapeHtml;
    var state = Storage.load();

    var dispensers = state.dispensers || [];
    var incidents = state.incidents || [];
    var team = state.cleaningTeam || [];

    var totalDispensers = dispensers.length;
    var activeLeaks = dispensers.filter(function (d) { return d.status === 'Water Leakage Detected'; }).length;
    var acknowledgedLeaks = dispensers.filter(function (d) { return d.status === 'Acknowledged'; }).length;
    var normalDispensers = dispensers.filter(function (d) { return d.status === 'Normal'; }).length;
    var totalIncidents = incidents.length;
    var availableTeam = team.filter(function (m) { return m.status === 'Available'; }).length;

    var safetyState = 'safe';
    var safetyTitle = 'Campus Water Safety Status: All Floors Safe';
    var safetyDesc = 'All ' + totalDispensers + ' monitored dispensers report dry floor baselines below the ' + state.settings.moistureThreshold + '% threshold.';
    if (activeLeaks > 0) {
      safetyState = 'danger';
      safetyTitle = 'Campus Safety Alert: ' + activeLeaks + ' Active Water Leakage' + (activeLeaks > 1 ? 's' : '') + ' Detected';
      safetyDesc = 'Slip hazard detected! Cleaning team has been alerted automatically. Acknowledge and dispatch immediately.';
    } else if (acknowledgedLeaks > 0) {
      safetyState = 'warning';
      safetyTitle = 'Mitigation In Progress: ' + acknowledgedLeaks + ' Spill' + (acknowledgedLeaks > 1 ? 's' : '') + ' Being Cleared';
      safetyDesc = 'Campus cleaning staff have acknowledged the alert and are drying the affected floor area.';
    }

    var recentIncidents = incidents.slice(0, 6);

    var html =
      '<section class="safety-banner ' + safetyState + '">' +
        '<div class="safety-banner-left">' +
          '<div class="safety-emblem">' + Icons.get(safetyState === 'safe' ? 'shieldCheck' : 'shieldAlert') + '</div>' +
          '<div>' +
            '<div class="safety-title">' + esc(safetyTitle) + '</div>' +
            '<div class="safety-desc">' + esc(safetyDesc) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="safety-banner-actions">' +
          '<button class="btn btn-primary" data-nav-target="monitoring">' + Icons.get('monitoring') + ' Open Live Monitoring</button>' +
          (activeLeaks > 0 || acknowledgedLeaks > 0
            ? '<button class="btn btn-danger" data-nav-target="cleaning-team">Open Cleaning Dispatch</button>'
            : '<button class="btn btn-secondary" data-nav-target="analytics">' + Icons.get('analytics') + ' View Analytics</button>') +
        '</div>' +
      '</section>' +

      '<section class="kpi-grid">' +
        '<div class="kpi-card">' +
          '<div class="kpi-top"><span class="kpi-label">Total Dispensers</span><span class="kpi-icon">' + Icons.get('dispensers') + '</span></div>' +
          '<div class="kpi-value">' + totalDispensers + '</div>' +
          '<div class="kpi-meta">Registered campus units</div>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<div class="kpi-top"><span class="kpi-label">Normal Dispensers</span><span class="kpi-icon">' + Icons.get('checkCircle') + '</span></div>' +
          '<div class="kpi-value" style="color:var(--green-700);">' + normalDispensers + '</div>' +
          '<div class="kpi-meta">Dry floor baseline OK</div>' +
        '</div>' +
        '<div class="kpi-card ' + (activeLeaks > 0 ? 'danger' : '') + '">' +
          '<div class="kpi-top"><span class="kpi-label">Active Leakage Detections</span><span class="kpi-icon ' + (activeLeaks > 0 ? 'red' : '') + '">' + Icons.get('incidents') + '</span></div>' +
          '<div class="kpi-value" style="color:' + (activeLeaks > 0 ? 'var(--red-600)' : 'var(--text-primary)') + ';">' + activeLeaks + '</div>' +
          '<div class="kpi-meta">' + (acknowledgedLeaks > 0 ? acknowledgedLeaks + ' acknowledged' : 'Unacknowledged alerts') + '</div>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<div class="kpi-top"><span class="kpi-label">Total Incidents</span><span class="kpi-icon amber">' + Icons.get('analytics') + '</span></div>' +
          '<div class="kpi-value">' + totalIncidents + '</div>' +
          '<div class="kpi-meta">Historical + active records</div>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<div class="kpi-top"><span class="kpi-label">Cleaning Team Availability</span><span class="kpi-icon">' + Icons.get('cleaning') + '</span></div>' +
          '<div class="kpi-value">' + availableTeam + ' / ' + team.length + '</div>' +
          '<div class="kpi-meta">' + (availableTeam === team.length ? 'All staff ready' : (team.length - availableTeam) + ' on active dispatch') + '</div>' +
        '</div>' +
      '</section>' +

      '<section class="grid grid-overview-split section-gap">' +
        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">Campus Dispenser Status Matrix</h2>' +
              '<p class="card-subtitle">Click any dispenser to inspect live sensor telemetry or simulate leakage</p>' +
            '</div>' +
            '<button class="btn btn-sm btn-secondary" data-nav-target="dispensers">Manage Fleet</button>' +
          '</div>' +
          '<div class="grid grid-cols-2" style="gap:12px;">' +
            dispensers.map(function (d) {
              var isLeak = d.status === 'Water Leakage Detected';
              var isAck = d.status === 'Acknowledged';
              var badgeClass = isLeak ? 'badge-leak' : (isAck ? 'badge-acknowledged' : 'badge-normal');
              var barClass = isLeak ? 'danger' : (isAck ? 'warning' : '');
              return (
                '<button class="dispenser-select-card ' + (isLeak ? 'is-leaking' : '') + '" data-inspect-dispenser="' + esc(d.id) + '">' +
                  '<div class="dispenser-row-top">' +
                    '<span class="dispenser-id-tag">' + esc(d.id) + '</span>' +
                    '<span class="badge ' + badgeClass + '"><span class="pulse-dot ' + (isLeak ? 'red' : (isAck ? 'amber' : 'green')) + '"></span>' + esc(d.status) + '</span>' +
                  '</div>' +
                  '<div class="dispenser-loc-title">' + esc(d.name) + '</div>' +
                  '<div style="font-size:12px;color:var(--text-muted);">' + esc(d.location) + '</div>' +
                  '<div class="moisture-bar-track"><div class="moisture-bar-fill ' + barClass + '" style="width:' + Math.min(100, d.currentReading) + '%;"></div></div>' +
                  '<div class="dispenser-reading-inline">' +
                    '<span>Moisture: <strong>' + d.currentReading + '%</strong></span>' +
                    '<span>Updated ' + Storage.utils.formatTimeOnly(d.lastMonitoredAt) + '</span>' +
                  '</div>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">Recent Leakage Activity</h2>' +
              '<p class="card-subtitle">Latest campus water safety events</p>' +
            '</div>' +
            '<button class="btn btn-sm btn-secondary" data-nav-target="incidents">View All</button>' +
          '</div>' +
          '<div class="activity-list">' +
            (recentIncidents.length === 0
              ? '<div class="empty-state">No incidents recorded yet.</div>'
              : recentIncidents.map(function (inc) {
                  var isOpen = inc.status === 'Active';
                  var badgeCls = inc.status === 'Active' ? 'badge-active' : (inc.status === 'Acknowledged' ? 'badge-acknowledged' : 'badge-resolved');
                  return (
                    '<div class="activity-item ' + (isOpen ? 'danger' : '') + '">' +
                      '<div>' +
                        '<div class="activity-title">' + esc(inc.id) + ' — ' + esc(inc.dispenserName) + '</div>' +
                        '<div class="activity-meta">' + esc(inc.location) + '</div>' +
                        '<div class="activity-meta">Reading: <strong>' + inc.sensorReading + '%</strong> • ' + Storage.utils.formatDateTime(inc.detectedAt) + '</div>' +
                      '</div>' +
                      '<span class="badge ' + badgeCls + '">' + esc(inc.status) + '</span>' +
                    '</div>'
                  );
                }).join('')) +
          '</div>' +
        '</div>' +
      '</section>';

    return html;
  }

  function bind(container) {
    var navBtns = container.querySelectorAll('[data-nav-target]');
    for (var i = 0; i < navBtns.length; i++) {
      navBtns[i].addEventListener('click', function () {
        global.AquaGuard.App.navigate(this.getAttribute('data-nav-target'));
      });
    }

    var dispBtns = container.querySelectorAll('[data-inspect-dispenser]');
    for (var j = 0; j < dispBtns.length; j++) {
      dispBtns[j].addEventListener('click', function () {
        var id = this.getAttribute('data-inspect-dispenser');
        var state = global.AquaGuard.Storage.load();
        state.selectedDispenserId = id;
        global.AquaGuard.Storage.save();
        global.AquaGuard.App.navigate('monitoring');
      });
    }
  }

  global.AquaGuard = global.AquaGuard || {};
  global.AquaGuard.Pages = global.AquaGuard.Pages || {};
  global.AquaGuard.Pages.overview = { render: render, bind: bind };
})(window);
