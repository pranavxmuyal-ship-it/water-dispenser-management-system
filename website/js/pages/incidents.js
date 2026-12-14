/* ==========================================================================
   AquaGuard AI — Page 3: Alerts & Incident Management
   Filterable incident ledger with Acknowledge, Resolve, and AI explanation.
   ========================================================================== */

(function (global) {
  var currentFilter = 'All';
  var searchQuery = '';

  function render() {
    var Storage = global.AquaGuard.Storage;
    var esc = Storage.utils.escapeHtml;
    var state = Storage.load();
    var incidents = state.incidents || [];

    var counts = {
      All: incidents.length,
      Active: incidents.filter(function (i) { return i.status === 'Active'; }).length,
      Acknowledged: incidents.filter(function (i) { return i.status === 'Acknowledged'; }).length,
      Resolved: incidents.filter(function (i) { return i.status === 'Resolved'; }).length
    };

    var filtered = incidents.filter(function (inc) {
      var statusOk = currentFilter === 'All' || inc.status === currentFilter;
      var q = searchQuery.trim().toLowerCase();
      var searchOk = !q ||
        inc.id.toLowerCase().indexOf(q) !== -1 ||
        inc.location.toLowerCase().indexOf(q) !== -1 ||
        inc.dispenserName.toLowerCase().indexOf(q) !== -1 ||
        (inc.assignedTeamName || '').toLowerCase().indexOf(q) !== -1;
      return statusOk && searchOk;
    });

    var tabs = ['All', 'Active', 'Acknowledged', 'Resolved'].map(function (tab) {
      var label = tab === 'All' ? 'All Incidents' : tab + ' Incidents';
      return (
        '<button class="filter-tab ' + (currentFilter === tab ? 'active' : '') + '" data-incident-filter="' + tab + '">' +
          label + ' (' + counts[tab] + ')' +
        '</button>'
      );
    }).join('');

    return (
      '<section class="card">' +
        '<div class="card-header">' +
          '<div>' +
            '<h2 class="card-title">Alerts &amp; Incident Management</h2>' +
            '<p class="card-subtitle">Track campus leakage detections from alert generation through cleanup resolution</p>' +
          '</div>' +
        '</div>' +

        '<div class="filter-bar">' +
          '<div class="filter-tabs" role="tablist">' + tabs + '</div>' +
          '<input id="incident-search" class="input" style="max-width:280px;" type="search" placeholder="Search ID, location, or staff..." value="' + esc(searchQuery) + '" />' +
        '</div>' +

        (filtered.length === 0
          ? '<div class="empty-state">No incidents match the selected filter.</div>'
          : '<div class="table-wrap"><table><thead><tr>' +
              '<th>Incident ID</th><th>Dispenser Location</th><th>Detection Date &amp; Time</th>' +
              '<th>Sensor Reading</th><th>Severity</th><th>Status</th><th>Assigned Team</th><th>Resolution Time</th><th>Actions</th>' +
            '</tr></thead><tbody>' +
            filtered.map(function (inc) {
              var sBadge = inc.status === 'Active' ? 'badge-active' : (inc.status === 'Acknowledged' ? 'badge-acknowledged' : 'badge-resolved');
              var sevBadge = inc.severity === 'Critical' ? 'badge-critical' : (inc.severity === 'High' ? 'badge-high' : 'badge-medium');
              return (
                '<tr>' +
                  '<td><strong>' + esc(inc.id) + '</strong></td>' +
                  '<td><div style="font-weight:600;">' + esc(inc.dispenserName) + '</div><div style="font-size:12px;color:var(--text-muted);">' + esc(inc.location) + '</div></td>' +
                  '<td>' + Storage.utils.formatDateTime(inc.detectedAt) + '</td>' +
                  '<td><strong>' + inc.sensorReading + '%</strong><div style="font-size:11.5px;color:var(--text-muted);">Threshold ' + inc.thresholdUsed + '%</div></td>' +
                  '<td><span class="badge ' + sevBadge + '">' + esc(inc.severity) + '</span></td>' +
                  '<td><span class="badge ' + sBadge + '">' + esc(inc.status) + '</span></td>' +
                  '<td>' + esc(inc.assignedTeamName || 'Unassigned') + '</td>' +
                  '<td>' + Storage.utils.formatDuration(inc.resolutionTimeSec) + '</td>' +
                  '<td><div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                    (inc.status === 'Active'
                      ? '<button class="btn btn-xs btn-warning" data-ack-inc="' + esc(inc.id) + '">Acknowledge</button>'
                      : '') +
                    (inc.status !== 'Resolved'
                      ? '<button class="btn btn-xs btn-primary" data-resolve-inc="' + esc(inc.id) + '">Mark Resolved</button>'
                      : '') +
                    '<button class="btn btn-xs btn-secondary" data-inspect-inc="' + esc(inc.id) + '">Details</button>' +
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
    var Notifications = global.AquaGuard.Notifications;
    var App = global.AquaGuard.App;
    var UI = global.AquaGuard.UI;
    var esc = Storage.utils.escapeHtml;

    var filterBtns = container.querySelectorAll('[data-incident-filter]');
    for (var i = 0; i < filterBtns.length; i++) {
      filterBtns[i].addEventListener('click', function () {
        currentFilter = this.getAttribute('data-incident-filter');
        App.renderCurrentPage();
      });
    }

    var searchInput = container.querySelector('#incident-search');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        searchQuery = this.value;
        App.renderCurrentPage();
        var nextInput = document.getElementById('incident-search');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(searchQuery.length, searchQuery.length);
        }
      });
    }

    var ackBtns = container.querySelectorAll('[data-ack-inc]');
    for (var a = 0; a < ackBtns.length; a++) {
      ackBtns[a].addEventListener('click', function () {
        var id = this.getAttribute('data-ack-inc');
        Notifications.acknowledgeIncident(id);
        UI.showToast('Incident Acknowledged', id + ' marked as Acknowledged.', 'warning');
        App.renderCurrentPage();
      });
    }

    var resBtns = container.querySelectorAll('[data-resolve-inc]');
    for (var r = 0; r < resBtns.length; r++) {
      resBtns[r].addEventListener('click', function () {
        var id = this.getAttribute('data-resolve-inc');
        var res = Notifications.resolveIncident(id);
        if (res) {
          UI.showToast('Incident Resolved', id + ' cleared in ' + Storage.utils.formatDuration(res.resolutionTimeSec) + '.', 'success');
        }
        App.renderCurrentPage();
      });
    }

    var detBtns = container.querySelectorAll('[data-inspect-inc]');
    for (var d = 0; d < detBtns.length; d++) {
      detBtns[d].addEventListener('click', function () {
        var id = this.getAttribute('data-inspect-inc');
        var state = Storage.load();
        var inc = state.incidents.filter(function (x) { return x.id === id; })[0];
        if (!inc) return;
        UI.openModal('Incident Telemetry & AI Explanation — ' + inc.id,
          '<div style="display:flex;flex-direction:column;gap:12px;">' +
            '<div><strong>Location:</strong> ' + esc(inc.location) + ' (' + esc(inc.dispenserId) + ')</div>' +
            '<div><strong>Detected:</strong> ' + Storage.utils.formatDateTime(inc.detectedAt) + '</div>' +
            '<div><strong>Acknowledged:</strong> ' + Storage.utils.formatDateTime(inc.acknowledgedAt) + '</div>' +
            '<div><strong>Resolved:</strong> ' + Storage.utils.formatDateTime(inc.resolvedAt) + ' (' + Storage.utils.formatDuration(inc.resolutionTimeSec) + ')</div>' +
            '<div><strong>Peak Reading:</strong> ' + (inc.peakReading || inc.sensorReading) + '% (Threshold: ' + inc.thresholdUsed + '%)</div>' +
            '<div><strong>Anomaly Score:</strong> ' + (inc.anomalyScore || '—') + ' • <strong>Severity:</strong> ' + esc(inc.severity) + '</div>' +
            '<div class="ai-explain-box"><div class="ai-explain-header">Detection Explanation</div><div class="ai-explain-body">' + esc(inc.explanation) + '</div></div>' +
          '</div>'
        );
      });
    }
  }

  global.AquaGuard = global.AquaGuard || {};
  global.AquaGuard.Pages = global.AquaGuard.Pages || {};
  global.AquaGuard.Pages.incidents = { render: render, bind: bind };
})(window);
