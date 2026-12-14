/* ==========================================================================
   AquaGuard AI — Page 6: Cleaning Team Notification & Dispatch Console
   Real-time alerts, Acknowledge & Mark as Resolved, resolution time tracking.
   ========================================================================== */

(function (global) {
  function render() {
    var Storage = global.AquaGuard.Storage;
    var Icons = global.AquaGuard.Icons;
    var esc = Storage.utils.escapeHtml;
    var state = Storage.load();

    var openIncidents = state.incidents.filter(function (i) {
      return i.status === 'Active' || i.status === 'Acknowledged';
    });
    var recentResolved = state.incidents.filter(function (i) {
      return i.status === 'Resolved';
    }).slice(0, 6);

    var team = state.cleaningTeam || [];
    var availCount = team.filter(function (m) { return m.status === 'Available'; }).length;

    return (
      '<section class="grid grid-cols-3">' +
        '<div class="kpi-card ' + (openIncidents.length > 0 ? 'danger' : '') + '">' +
          '<div class="kpi-top"><span class="kpi-label">Active Dispatch Queue</span><span class="kpi-icon ' + (openIncidents.length > 0 ? 'red' : '') + '">' + Icons.get('incidents') + '</span></div>' +
          '<div class="kpi-value">' + openIncidents.length + '</div>' +
          '<div class="kpi-meta">' + (openIncidents.length === 0 ? 'No pending floor hazards' : 'Requires cleaning confirmation') + '</div>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<div class="kpi-top"><span class="kpi-label">Staff Availability</span><span class="kpi-icon">' + Icons.get('cleaning') + '</span></div>' +
          '<div class="kpi-value">' + availCount + ' / ' + team.length + '</div>' +
          '<div class="kpi-meta">Campus janitorial &amp; safety team</div>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<div class="kpi-top"><span class="kpi-label">Notification Gateway</span><span class="kpi-icon">' + Icons.get('checkCircle') + '</span></div>' +
          '<div class="kpi-value" style="font-size:18px;color:var(--green-700);">In-App Live</div>' +
          '<div class="kpi-meta">Email / SMS / Push adapters modularized</div>' +
        '</div>' +
      '</section>' +

      '<section class="card section-gap">' +
        '<div class="card-header">' +
          '<div>' +
            '<h2 class="card-title">Live Cleaning Team Alert Queue</h2>' +
            '<p class="card-subtitle">Automatically populated when water leakage exceeds threshold. Acknowledge dispatch and mark resolved once dried.</p>' +
          '</div>' +
        '</div>' +

        (openIncidents.length === 0
          ? '<div class="empty-state">All clear! No active or acknowledged leakage alerts awaiting cleanup. Trigger a test in <strong>Live Monitoring</strong> to demonstrate the dispatch workflow.</div>'
          : '<div style="display:flex;flex-direction:column;gap:14px;">' +
            openIncidents.map(function (inc) {
              var isAct = inc.status === 'Active';
              var elapsedSec = Math.max(0, Math.round((Date.now() - new Date(inc.detectedAt).getTime()) / 1000));
              var sevBadge = inc.severity === 'Critical' ? 'badge-critical' : (inc.severity === 'High' ? 'badge-high' : 'badge-medium');
              return (
                '<div class="card ' + (isAct ? 'card-alert' : '') + '" style="padding:18px;">' +
                  '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;">' +
                    '<div style="flex:1;min-width:250px;">' +
                      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
                        '<span class="dispenser-id-tag">' + esc(inc.id) + '</span>' +
                        '<span class="badge ' + (isAct ? 'badge-active' : 'badge-acknowledged') + '">' + esc(inc.status) + '</span>' +
                        '<span class="badge ' + sevBadge + '">Priority: ' + esc(inc.severity) + '</span>' +
                      '</div>' +
                      '<h3 style="font-size:16px;font-weight:750;">' + esc(inc.location) + '</h3>' +
                      '<div style="font-size:13px;color:var(--text-secondary);margin-top:4px;">' +
                        'Dispenser: <strong>' + esc(inc.dispenserName) + '</strong> (' + esc(inc.dispenserId) + ') • Moisture: <strong style="color:var(--red-600);">' + inc.sensorReading + '%</strong>' +
                      '</div>' +
                      '<div style="font-size:12.5px;color:var(--text-muted);margin-top:4px;">' +
                        'Detected: <strong>' + Storage.utils.formatDateTime(inc.detectedAt) + '</strong> • ' +
                        'Elapsed: <strong data-live-elapsed="' + esc(inc.detectedAt) + '">' + Storage.utils.formatDuration(elapsedSec) + '</strong> • ' +
                        'Assigned: <strong>' + esc(inc.assignedTeamName) + '</strong>' +
                      '</div>' +
                    '</div>' +
                    '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">' +
                      (isAct
                        ? '<button class="btn btn-warning" data-team-ack="' + esc(inc.id) + '">Acknowledge Alert</button>'
                        : '') +
                      '<button class="btn btn-primary" data-team-resolve="' + esc(inc.id) + '">' + Icons.get('checkCircle') + ' Mark as Resolved</button>' +
                    '</div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
            '</div>') +
      '</section>' +

      '<section class="grid grid-cols-2 section-gap">' +
        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">Cleaning Team Roster</h2>' +
              '<p class="card-subtitle">Live availability &amp; completed incident clearances</p>' +
            '</div>' +
          '</div>' +
          '<div class="activity-list">' +
            team.map(function (m) {
              var badgeCls = m.status === 'Available' ? 'badge-available' : (m.status === 'Responding' ? 'badge-responding' : 'badge-active');
              return (
                '<div class="activity-item">' +
                  '<div>' +
                    '<div class="activity-title">' + esc(m.name) + ' <span style="font-weight:500;color:var(--text-muted);">(' + esc(m.id) + ')</span></div>' +
                    '<div class="activity-meta">' + esc(m.role) + ' • Zone: ' + esc(m.zone) + '</div>' +
                    '<div class="activity-meta">Cleared incidents: <strong>' + (m.resolvedCount || 0) + '</strong>' + (m.assignedIncidentId ? ' • Active Task: <strong>' + esc(m.assignedIncidentId) + '</strong>' : '') + '</div>' +
                  '</div>' +
                  '<span class="badge ' + badgeCls + '">' + esc(m.status) + '</span>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">Recent Resolution Log &amp; Channels</h2>' +
              '<p class="card-subtitle">Measured cleanup turnaround times &amp; notification adapters</p>' +
            '</div>' +
          '</div>' +
          '<div class="activity-list" style="margin-bottom:16px;">' +
            (recentResolved.length === 0
              ? '<div class="empty-state">No resolved dispatches yet.</div>'
              : recentResolved.map(function (inc) {
                  return (
                    '<div class="activity-item">' +
                      '<div>' +
                        '<div class="activity-title">' + esc(inc.id) + ' — ' + esc(inc.dispenserName) + '</div>' +
                        '<div class="activity-meta">' + esc(inc.assignedTeamName) + ' • Cleared ' + Storage.utils.formatDateTime(inc.resolvedAt) + '</div>' +
                      '</div>' +
                      '<span class="badge badge-resolved">' + Storage.utils.formatDuration(inc.resolutionTimeSec) + '</span>' +
                    '</div>'
                  );
                }).join('')) +
          '</div>' +

          '<div class="ai-explain-box" style="margin-top:0;">' +
            '<div class="ai-explain-header">Extensible Notification Architecture</div>' +
            '<div class="ai-explain-body">' +
              '<strong>In-App Dispatch:</strong> Active (working real-time alerts).<br/>' +
              '<strong>Email / SMS / Push Adapters:</strong> Structured hooks ready in <code>js/notifications.js</code> for future SMTP, Twilio, or FCM backend integration.' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function bind(container) {
    var Storage = global.AquaGuard.Storage;
    var Notifications = global.AquaGuard.Notifications;
    var App = global.AquaGuard.App;
    var UI = global.AquaGuard.UI;

    var ackBtns = container.querySelectorAll('[data-team-ack]');
    for (var i = 0; i < ackBtns.length; i++) {
      ackBtns[i].addEventListener('click', function () {
        var id = this.getAttribute('data-team-ack');
        Notifications.acknowledgeIncident(id);
        UI.showToast('Dispatch Acknowledged', 'Staff marked as responding to ' + id + '.', 'warning');
        App.renderCurrentPage();
      });
    }

    var resBtns = container.querySelectorAll('[data-team-resolve]');
    for (var r = 0; r < resBtns.length; r++) {
      resBtns[r].addEventListener('click', function () {
        var id = this.getAttribute('data-team-resolve');
        var res = Notifications.resolveIncident(id);
        if (res) {
          UI.showToast('Spill Marked Resolved', id + ' resolved in ' + Storage.utils.formatDuration(res.resolutionTimeSec) + '. Sensor restored to Normal.', 'success');
        }
        App.renderCurrentPage();
      });
    }
  }

  global.AquaGuard = global.AquaGuard || {};
  global.AquaGuard.Pages = global.AquaGuard.Pages || {};
  global.AquaGuard.Pages['cleaning-team'] = { render: render, bind: bind };
})(window);
