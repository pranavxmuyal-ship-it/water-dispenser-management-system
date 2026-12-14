/* ==========================================================================
   AquaGuard AI — Page 4: Analytics Dashboard
   Dynamic KPIs, Incidents by Location, Daily & Weekly Trends, Resolution Stats.
   ========================================================================== */

(function (global) {
  var trendMode = 'daily'; // 'daily' | 'weekly'

  function computeDailySeries(incidents) {
    var series = [];
    var now = new Date();
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now);
      d.setDate(now.getDate() - i);
      var key = d.toISOString().slice(0, 10);
      var label = d.toLocaleDateString(undefined, { weekday: 'short' });
      var count = incidents.filter(function (inc) {
        return inc.detectedAt && inc.detectedAt.slice(0, 10) === key;
      }).length;
      series.push({ label: label, value: count });
    }
    return series;
  }

  function computeWeeklySeries(incidents) {
    var series = [];
    var now = new Date();
    for (var w = 5; w >= 0; w--) {
      var end = new Date(now);
      end.setDate(now.getDate() - w * 7);
      var start = new Date(end);
      start.setDate(end.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);

      var count = incidents.filter(function (inc) {
        var t = new Date(inc.detectedAt).getTime();
        return t >= start.getTime() && t <= end.getTime();
      }).length;

      var label = w === 0 ? 'This Wk' : (w + 'w ago');
      series.push({ label: label, value: count });
    }
    return series;
  }

  function render() {
    var Storage = global.AquaGuard.Storage;
    var Icons = global.AquaGuard.Icons;
    var state = Storage.load();
    var incidents = state.incidents || [];

    var total = incidents.length;
    var resolved = incidents.filter(function (i) { return i.status === 'Resolved'; });
    var pending = incidents.filter(function (i) { return i.status === 'Active' || i.status === 'Acknowledged'; });

    var avgSec = 0;
    var timedResolved = resolved.filter(function (i) { return typeof i.resolutionTimeSec === 'number'; });
    if (timedResolved.length > 0) {
      var sum = timedResolved.reduce(function (acc, i) { return acc + i.resolutionTimeSec; }, 0);
      avgSec = Math.round(sum / timedResolved.length);
    }

    return (
      '<section class="grid grid-cols-4">' +
        '<div class="kpi-card">' +
          '<div class="kpi-top"><span class="kpi-label">Total Leakage Incidents</span><span class="kpi-icon">' + Icons.get('analytics') + '</span></div>' +
          '<div class="kpi-value">' + total + '</div>' +
          '<div class="kpi-meta">Across all campus zones</div>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<div class="kpi-top"><span class="kpi-label">Resolved Incidents</span><span class="kpi-icon">' + Icons.get('checkCircle') + '</span></div>' +
          '<div class="kpi-value" style="color:var(--green-700);">' + resolved.length + '</div>' +
          '<div class="kpi-meta">' + (total ? Math.round((resolved.length / total) * 100) : 100) + '% resolution rate</div>' +
        '</div>' +
        '<div class="kpi-card ' + (pending.length > 0 ? 'danger' : '') + '">' +
          '<div class="kpi-top"><span class="kpi-label">Pending Incidents</span><span class="kpi-icon ' + (pending.length > 0 ? 'red' : '') + '">' + Icons.get('incidents') + '</span></div>' +
          '<div class="kpi-value" style="color:' + (pending.length > 0 ? 'var(--red-600)' : 'var(--text-primary)') + ';">' + pending.length + '</div>' +
          '<div class="kpi-meta">Active + Acknowledged</div>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<div class="kpi-top"><span class="kpi-label">Average Response Time</span><span class="kpi-icon amber">' + Icons.get('monitoring') + '</span></div>' +
          '<div class="kpi-value">' + (avgSec ? Storage.utils.formatDuration(avgSec) : '—') + '</div>' +
          '<div class="kpi-meta">Mean time to dry floor</div>' +
        '</div>' +
      '</section>' +

      '<section class="grid grid-cols-2 section-gap">' +
        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">' + (trendMode === 'daily' ? 'Daily Incident Trend (Last 7 Days)' : 'Weekly Incident Trend (Last 6 Weeks)') + '</h2>' +
              '<p class="card-subtitle">Hover data points to inspect exact counts</p>' +
            '</div>' +
            '<div class="filter-tabs">' +
              '<button class="filter-tab ' + (trendMode === 'daily' ? 'active' : '') + '" data-trend-mode="daily">Daily</button>' +
              '<button class="filter-tab ' + (trendMode === 'weekly' ? 'active' : '') + '" data-trend-mode="weekly">Weekly</button>' +
            '</div>' +
          '</div>' +
          '<div id="chart-incident-trend"></div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">Leakage Incidents by Location</h2>' +
              '<p class="card-subtitle">Hotspot campus dispensers ranked by frequency</p>' +
            '</div>' +
          '</div>' +
          '<div id="chart-incidents-location"></div>' +
        '</div>' +
      '</section>' +

      '<section class="grid grid-cols-2 section-gap">' +
        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">Incident Status Distribution</h2>' +
              '<p class="card-subtitle">Active vs Acknowledged vs Resolved</p>' +
            '</div>' +
          '</div>' +
          '<div id="chart-status-donut"></div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">Incident Severity Breakdown</h2>' +
              '<p class="card-subtitle">AI-assisted priority classification</p>' +
            '</div>' +
          '</div>' +
          '<div id="chart-severity-donut"></div>' +
        '</div>' +
      '</section>'
    );
  }

  function bind(container) {
    var Storage = global.AquaGuard.Storage;
    var Charts = global.AquaGuard.Charts;
    var App = global.AquaGuard.App;
    var state = Storage.load();
    var incidents = state.incidents || [];

    var modeBtns = container.querySelectorAll('[data-trend-mode]');
    for (var i = 0; i < modeBtns.length; i++) {
      modeBtns[i].addEventListener('click', function () {
        trendMode = this.getAttribute('data-trend-mode');
        App.renderCurrentPage();
      });
    }

    var trendSeries = trendMode === 'daily' ? computeDailySeries(incidents) : computeWeeklySeries(incidents);
    Charts.renderTrendChart('chart-incident-trend', trendSeries);

    // Location aggregation
    var locMap = {};
    incidents.forEach(function (inc) {
      var key = inc.dispenserName || inc.location;
      if (!locMap[key]) {
        locMap[key] = { label: key, value: 0, activeCount: 0 };
      }
      locMap[key].value += 1;
      if (inc.status === 'Active' || inc.status === 'Acknowledged') {
        locMap[key].activeCount += 1;
      }
    });
    var locItems = Object.keys(locMap).map(function (k) { return locMap[k]; });
    locItems.sort(function (a, b) { return b.value - a.value; });
    Charts.renderBarChart('chart-incidents-location', locItems);

    Charts.renderDonutChart('chart-status-donut', [
      { label: 'Resolved', value: incidents.filter(function (i) { return i.status === 'Resolved'; }).length, color: '#059669' },
      { label: 'Acknowledged', value: incidents.filter(function (i) { return i.status === 'Acknowledged'; }).length, color: '#d97706' },
      { label: 'Active', value: incidents.filter(function (i) { return i.status === 'Active'; }).length, color: '#dc2626' }
    ]);

    Charts.renderDonutChart('chart-severity-donut', [
      { label: 'Critical', value: incidents.filter(function (i) { return i.severity === 'Critical'; }).length, color: '#dc2626' },
      { label: 'High', value: incidents.filter(function (i) { return i.severity === 'High'; }).length, color: '#f59e0b' },
      { label: 'Medium', value: incidents.filter(function (i) { return i.severity === 'Medium'; }).length, color: '#10b981' }
    ]);
  }

  global.AquaGuard = global.AquaGuard || {};
  global.AquaGuard.Pages = global.AquaGuard.Pages || {};
  global.AquaGuard.Pages.analytics = { render: render, bind: bind };
})(window);
