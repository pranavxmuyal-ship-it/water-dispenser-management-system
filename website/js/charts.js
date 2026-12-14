/* ==========================================================================
   AquaGuard AI — Interactive Offline-Safe SVG Chart Library
   Renders bar charts, trend line/area charts, donut charts, and sparklines.
   ========================================================================== */

(function (global) {
  function esc(s) {
    return global.AquaGuard.Storage.utils.escapeHtml(s);
  }

  function renderSparkline(values, threshold, isLeak) {
    if (!Array.isArray(values) || values.length < 2) {
      return '<div class="empty-state">Collecting samples...</div>';
    }
    var w = 420;
    var h = 92;
    var padX = 8;
    var padY = 10;
    var maxV = Math.max(100, Math.max.apply(null, values));
    var minV = 0;

    var points = values.map(function (v, idx) {
      var x = padX + (idx / (values.length - 1)) * (w - padX * 2);
      var y = h - padY - ((v - minV) / (maxV - minV)) * (h - padY * 2);
      return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
    });

    var linePath = points.map(function (p, i) {
      return (i === 0 ? 'M' : 'L') + p[0] + ' ' + p[1];
    }).join(' ');

    var areaPath = linePath + ' L' + points[points.length - 1][0] + ' ' + (h - padY) + ' L' + points[0][0] + ' ' + (h - padY) + ' Z';
    var thY = h - padY - ((threshold - minV) / (maxV - minV)) * (h - padY * 2);
    var stroke = isLeak ? '#dc2626' : '#059669';
    var fill = isLeak ? 'rgba(220, 38, 38, 0.14)' : 'rgba(16, 185, 129, 0.14)';

    var lastPt = points[points.length - 1];
    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-label="Sensor moisture trend">' +
      '<line x1="' + padX + '" y1="' + thY + '" x2="' + (w - padX) + '" y2="' + thY + '" stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="4 4"/>' +
      '<text x="' + (w - padX - 2) + '" y="' + Math.max(11, thY - 4) + '" text-anchor="end" font-size="10" fill="#b45309" font-weight="600">Threshold ' + threshold + '%</text>' +
      '<path d="' + areaPath + '" fill="' + fill + '"/>' +
      '<path d="' + linePath + '" fill="none" stroke="' + stroke + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="' + lastPt[0] + '" cy="' + lastPt[1] + '" r="4" fill="' + stroke + '" stroke="#ffffff" stroke-width="1.5"/>' +
      '</svg>'
    );
  }

  function renderBarChart(containerId, items, options) {
    var container = document.getElementById(containerId);
    if (!container) return;
    options = options || {};

    if (!items || items.length === 0) {
      container.innerHTML = '<div class="empty-state">No incident data available yet.</div>';
      return;
    }

    var maxVal = Math.max(1, Math.max.apply(null, items.map(function (i) { return i.value; })));
    var html = '<div style="display:flex;flex-direction:column;gap:12px;">';
    items.forEach(function (item) {
      var pct = Math.round((item.value / maxVal) * 100);
      var barColor = item.activeCount > 0 ? 'linear-gradient(90deg,#ef4444,#dc2626)' : 'linear-gradient(90deg,#34d399,#059669)';
      html +=
        '<div style="display:flex;flex-direction:column;gap:5px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:12.5px;">' +
        '<span style="font-weight:600;color:#10241b;">' + esc(item.label) + '</span>' +
        '<span style="font-weight:700;color:#047857;">' + item.value + ' incident' + (item.value === 1 ? '' : 's') +
        (item.activeCount > 0 ? ' <span style="color:#dc2626;">(' + item.activeCount + ' active)</span>' : '') + '</span>' +
        '</div>' +
        '<div class="moisture-bar-track" style="height:10px;">' +
        '<div style="height:100%;width:' + pct + '%;border-radius:999px;background:' + barColor + ';transition:width 0.35s ease;"></div>' +
        '</div>' +
        '</div>';
    });
    html += '</div>';
    container.innerHTML = html;
  }

  function renderTrendChart(containerId, series) {
    var container = document.getElementById(containerId);
    if (!container) return;
    if (!series || series.length === 0) {
      container.innerHTML = '<div class="empty-state">No trend data available.</div>';
      return;
    }

    var w = 620;
    var h = 230;
    var padL = 36;
    var padR = 18;
    var padT = 18;
    var padB = 34;
    var plotW = w - padL - padR;
    var plotH = h - padT - padB;
    var maxVal = Math.max(3, Math.max.apply(null, series.map(function (s) { return s.value; })));

    var gridLines = '';
    for (var g = 0; g <= 3; g++) {
      var val = Math.round((maxVal * g) / 3);
      var y = padT + plotH - (g / 3) * plotH;
      gridLines += '<line x1="' + padL + '" y1="' + y + '" x2="' + (w - padR) + '" y2="' + y + '" stroke="#e2f0e8" stroke-width="1"/>';
      gridLines += '<text x="' + (padL - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="#6b8579">' + val + '</text>';
    }

    var pts = series.map(function (s, idx) {
      var x = series.length === 1 ? padL + plotW / 2 : padL + (idx / (series.length - 1)) * plotW;
      var y = padT + plotH - (s.value / maxVal) * plotH;
      return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, label: s.label, value: s.value };
    });

    var lineD = pts.map(function (p, i) { return (i === 0 ? 'M' : 'L') + p.x + ' ' + p.y; }).join(' ');
    var areaD = lineD + ' L' + pts[pts.length - 1].x + ' ' + (padT + plotH) + ' L' + pts[0].x + ' ' + (padT + plotH) + ' Z';

    var dots = pts.map(function (p, idx) {
      return (
        '<g class="trend-pt" data-idx="' + idx + '" style="cursor:pointer;">' +
        '<circle cx="' + p.x + '" cy="' + p.y + '" r="12" fill="transparent"/>' +
        '<circle cx="' + p.x + '" cy="' + p.y + '" r="4.5" fill="#059669" stroke="#ffffff" stroke-width="2"/>' +
        '<text x="' + p.x + '" y="' + (h - 10) + '" text-anchor="middle" font-size="11" fill="#435e52">' + esc(p.label) + '</text>' +
        '</g>'
      );
    }).join('');

    container.innerHTML =
      '<div class="chart-container">' +
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Incident trend chart">' +
      '<defs><linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#10b981" stop-opacity="0.28"/>' +
      '<stop offset="100%" stop-color="#10b981" stop-opacity="0.02"/>' +
      '</linearGradient></defs>' +
      gridLines +
      '<path d="' + areaD + '" fill="url(#trendGrad)"/>' +
      '<path d="' + lineD + '" fill="none" stroke="#059669" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      dots +
      '</svg>' +
      '<div class="chart-tooltip hidden" id="' + containerId + '-tip"></div>' +
      '</div>';

    var tip = document.getElementById(containerId + '-tip');
    var ptEls = container.querySelectorAll('.trend-pt');
    for (var i = 0; i < ptEls.length; i++) {
      (function (el) {
        el.addEventListener('mouseenter', function () {
          var idx = Number(el.getAttribute('data-idx'));
          var p = pts[idx];
          if (!tip || !p) return;
          tip.innerHTML = '<strong>' + esc(p.label) + '</strong>: ' + p.value + ' incident' + (p.value === 1 ? '' : 's');
          tip.style.left = Math.min(82, Math.max(4, (p.x / w) * 100 - 8)) + '%';
          tip.style.top = Math.max(4, (p.y / h) * 100 - 18) + '%';
          tip.classList.remove('hidden');
        });
        el.addEventListener('mouseleave', function () {
          if (tip) tip.classList.add('hidden');
        });
      })(ptEls[i]);
    }
  }

  function renderDonutChart(containerId, segments) {
    var container = document.getElementById(containerId);
    if (!container) return;
    var total = segments.reduce(function (sum, s) { return sum + s.value; }, 0);
    if (total === 0) {
      container.innerHTML = '<div class="empty-state">No incidents recorded.</div>';
      return;
    }

    var r = 52;
    var c = 2 * Math.PI * r;
    var offset = 0;
    var circles = segments.map(function (s) {
      var len = (s.value / total) * c;
      var el =
        '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="' + s.color + '" stroke-width="18" ' +
        'stroke-dasharray="' + len + ' ' + (c - len) + '" stroke-dashoffset="' + (-offset) + '" transform="rotate(-90 70 70)"/>';
      offset += len;
      return el;
    }).join('');

    var legend = segments.map(function (s) {
      var pct = Math.round((s.value / total) * 100);
      return (
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:13px;">' +
        '<span style="display:inline-flex;align-items:center;gap:8px;">' +
        '<span style="width:10px;height:10px;border-radius:3px;background:' + s.color + ';display:inline-block;"></span>' +
        esc(s.label) + '</span>' +
        '<strong>' + s.value + ' (' + pct + '%)</strong>' +
        '</div>'
      );
    }).join('');

    container.innerHTML =
      '<div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap;">' +
      '<svg width="140" height="140" viewBox="0 0 140 140">' +
      circles +
      '<text x="70" y="67" text-anchor="middle" font-size="22" font-weight="800" fill="#10241b">' + total + '</text>' +
      '<text x="70" y="85" text-anchor="middle" font-size="11" fill="#6b8579">Incidents</text>' +
      '</svg>' +
      '<div style="flex:1;min-width:170px;display:flex;flex-direction:column;gap:10px;">' + legend + '</div>' +
      '</div>';
  }

  global.AquaGuard = global.AquaGuard || {};
  global.AquaGuard.Charts = {
    renderSparkline: renderSparkline,
    renderBarChart: renderBarChart,
    renderTrendChart: renderTrendChart,
    renderDonutChart: renderDonutChart
  };
})(window);
