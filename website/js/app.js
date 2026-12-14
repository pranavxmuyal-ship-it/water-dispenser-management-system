/* ==========================================================================
   AquaGuard AI — Application Controller, Router, UI Shell & Live Polling
   ========================================================================== */

(function (global) {
  var PAGE_META = {
    overview: {
      title: 'Campus Overview',
      subtitle: 'Real-time dispenser telemetry & campus floor safety status'
    },
    monitoring: {
      title: 'Live Water Leakage Monitoring',
      subtitle: 'Inspect individual sensors, run leakage simulations & view AI explanations'
    },
    incidents: {
      title: 'Alerts & Incident Management',
      subtitle: 'Filter active, acknowledged & resolved campus leakage incidents'
    },
    analytics: {
      title: 'Leakage Analytics',
      subtitle: 'Response metrics, location hotspots, daily & weekly incident trends'
    },
    dispensers: {
      title: 'Dispensers & Sensors',
      subtitle: 'Register dispensers, assign campus locations & inspect sensor nodes'
    },
    'cleaning-team': {
      title: 'Cleaning Team Dispatch',
      subtitle: 'Real-time alert queue, acknowledgments & resolution time tracking'
    },
    settings: {
      title: 'Settings & Hardware Integration',
      subtitle: 'AI detection thresholds, ESP32/Arduino API mode & persistent storage'
    }
  };

  var currentPage = 'overview';
  var telemetryTimer = null;

  // UI Helper Surface (Toasts, Modal, Loading Bar, Notification Drawer)
  var UI = {
    showLoading: function (durationMs) {
      var bar = document.getElementById('loading-bar');
      if (!bar) return;
      bar.classList.remove('hidden');
      setTimeout(function () {
        bar.classList.add('hidden');
      }, durationMs || 240);
    },
    showToast: function (title, message, variant) {
      var container = document.getElementById('toast-container');
      if (!container) return;
      var Storage = global.AquaGuard.Storage;
      var esc = Storage.utils.escapeHtml;
      var el = document.createElement('div');
      el.className = 'toast ' + (variant || 'success');
      el.innerHTML =
        '<div>' +
          '<div class="toast-title">' + esc(title) + '</div>' +
          '<div class="toast-msg">' + esc(message) + '</div>' +
        '</div>' +
        '<button class="icon-btn" aria-label="Dismiss" style="width:26px;height:26px;">&times;</button>';
      el.querySelector('button').addEventListener('click', function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      });
      container.appendChild(el);
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 4500);
    },
    openModal: function (title, bodyHtml) {
      var backdrop = document.getElementById('modal-backdrop');
      var titleEl = document.getElementById('modal-title');
      var bodyEl = document.getElementById('modal-body');
      if (!backdrop || !titleEl || !bodyEl) return;
      titleEl.textContent = title;
      bodyEl.innerHTML = bodyHtml;
      backdrop.classList.remove('hidden');
    },
    closeModal: function () {
      var backdrop = document.getElementById('modal-backdrop');
      if (backdrop) backdrop.classList.add('hidden');
    }
  };

  function updateChrome() {
    var Storage = global.AquaGuard.Storage;
    var esc = Storage.utils.escapeHtml;
    var state = Storage.load();

    var activeCount = state.incidents.filter(function (i) { return i.status === 'Active'; }).length;
    var ackCount = state.incidents.filter(function (i) { return i.status === 'Acknowledged'; }).length;
    var openCount = activeCount + ackCount;
    var unreadNotifs = state.notifications.filter(function (n) { return !n.read; }).length;

    // Update sidebar badges
    var monBadge = document.getElementById('nav-badge-monitoring');
    var incBadge = document.getElementById('nav-badge-incidents');
    var clnBadge = document.getElementById('nav-badge-cleaning');
    [
      [monBadge, activeCount],
      [incBadge, openCount],
      [clnBadge, openCount]
    ].forEach(function (pair) {
      if (!pair[0]) return;
      pair[0].textContent = pair[1];
      if (pair[1] > 0) pair[0].classList.remove('hidden');
      else pair[0].classList.add('hidden');
    });

    // Update mode pill
    var modePill = document.getElementById('sidebar-mode-pill');
    var modeLabel = document.getElementById('sidebar-mode-label');
    if (modePill && modeLabel) {
      if (state.settings.mode === 'hardware') {
        modePill.classList.add('hardware');
        modeLabel.textContent = 'Hardware API Mode';
      } else {
        modePill.classList.remove('hardware');
        modeLabel.textContent = 'Simulation Mode Active';
      }
    }

    // Update topbar safety pill
    var safetyPill = document.getElementById('topbar-safety-pill');
    var safetyText = document.getElementById('topbar-safety-text');
    if (safetyPill && safetyText) {
      safetyPill.classList.remove('safe', 'warning', 'danger');
      var dot = safetyPill.querySelector('.pulse-dot');
      if (dot) dot.classList.remove('green', 'amber', 'red');

      if (activeCount > 0) {
        safetyPill.classList.add('danger');
        if (dot) dot.classList.add('red');
        safetyText.textContent = activeCount + ' Active Leak' + (activeCount > 1 ? 's' : '');
      } else if (ackCount > 0) {
        safetyPill.classList.add('warning');
        if (dot) dot.classList.add('amber');
        safetyText.textContent = 'Cleanup In Progress';
      } else {
        safetyPill.classList.add('safe');
        if (dot) dot.classList.add('green');
        safetyText.textContent = 'Campus Safe';
      }
    }

    // Update global alert banner
    var globalBanner = document.getElementById('global-alert-banner');
    var globalMsg = document.getElementById('global-alert-message');
    if (globalBanner && globalMsg) {
      if (activeCount > 0) {
        var firstActive = state.incidents.filter(function (i) { return i.status === 'Active'; })[0];
        globalMsg.textContent = firstActive
          ? firstActive.location + ' (' + firstActive.sensorReading + '% moisture) — Cleaning team notified.'
          : 'Immediate cleaning dispatch required.';
        globalBanner.classList.remove('hidden');
      } else {
        globalBanner.classList.add('hidden');
      }
    }

    // Update sync clock
    var syncEl = document.getElementById('last-sync-time');
    if (syncEl) {
      syncEl.textContent = Storage.utils.formatTimeOnly(new Date().toISOString());
    }

    // Update notification bell count
    var bellCount = document.getElementById('notif-bell-count');
    if (bellCount) {
      bellCount.textContent = unreadNotifs;
      if (unreadNotifs > 0) bellCount.classList.remove('hidden');
      else bellCount.classList.add('hidden');
    }

    // Update notification drawer list if open
    var drawer = document.getElementById('notif-drawer');
    var drawerList = document.getElementById('notif-drawer-list');
    if (drawer && drawerList && !drawer.classList.contains('hidden')) {
      if (state.notifications.length === 0) {
        drawerList.innerHTML = '<div class="empty-state">No notifications yet.</div>';
      } else {
        drawerList.innerHTML = state.notifications.map(function (n) {
          var prioCls = n.priority === 'Critical' ? 'priority-critical' : '';
          var unreadCls = n.read ? '' : 'unread';
          return (
            '<div class="notif-card ' + unreadCls + ' ' + prioCls + '">' +
              '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">' +
                '<strong style="font-size:13px;">' + esc(n.title) + '</strong>' +
                '<span class="badge ' + (n.priority === 'Critical' ? 'badge-critical' : 'badge-info') + '">' + esc(n.priority) + '</span>' +
              '</div>' +
              '<div style="font-size:12.5px;color:var(--text-secondary);">' + esc(n.message) + '</div>' +
              '<div style="font-size:11.5px;color:var(--text-muted);">' + Storage.utils.formatDateTime(n.createdAt) + '</div>' +
            '</div>'
          );
        }).join('');
      }
    }
  }

  function renderCurrentPage() {
    var pageDef = global.AquaGuard.Pages[currentPage];
    var container = document.getElementById('page-content');
    var titleEl = document.getElementById('page-title');
    var subEl = document.getElementById('page-subtitle');
    if (!pageDef || !container) return;

    var meta = PAGE_META[currentPage] || { title: 'AquaGuard AI', subtitle: '' };
    if (titleEl) titleEl.textContent = meta.title;
    if (subEl) subEl.textContent = meta.subtitle;

    // Highlight active nav item
    var navItems = document.querySelectorAll('.nav-item');
    for (var i = 0; i < navItems.length; i++) {
      var target = navItems[i].getAttribute('data-page');
      if (target === currentPage) navItems[i].classList.add('active');
      else navItems[i].classList.remove('active');
    }

    container.innerHTML = pageDef.render();
    if (typeof pageDef.bind === 'function') {
      pageDef.bind(container);
    }
    updateChrome();
  }

  function navigate(pageKey) {
    if (!PAGE_META[pageKey]) pageKey = 'overview';
    currentPage = pageKey;
    if (global.location.hash !== '#' + pageKey) {
      try {
        global.history.replaceState(null, '', '#' + pageKey);
      } catch (e) {
        global.location.hash = pageKey;
      }
    }
    closeMobileSidebar();
    UI.showLoading(180);
    renderCurrentPage();
  }

  function openMobileSidebar() {
    var sb = document.getElementById('sidebar');
    var bd = document.getElementById('sidebar-backdrop');
    if (sb) sb.classList.add('open');
    if (bd) bd.classList.add('open');
  }

  function closeMobileSidebar() {
    var sb = document.getElementById('sidebar');
    var bd = document.getElementById('sidebar-backdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.remove('open');
  }

  function openNotifDrawer() {
    var drawer = document.getElementById('notif-drawer');
    var bd = document.getElementById('notif-drawer-backdrop');
    if (drawer) drawer.classList.remove('hidden');
    if (bd) bd.classList.remove('hidden');
    updateChrome();
  }

  function closeNotifDrawer() {
    var drawer = document.getElementById('notif-drawer');
    var bd = document.getElementById('notif-drawer-backdrop');
    if (drawer) drawer.classList.add('hidden');
    if (bd) bd.classList.add('hidden');
  }

  function restartTelemetryLoop() {
    if (telemetryTimer) clearInterval(telemetryTimer);
    var state = global.AquaGuard.Storage.load();
    var sec = Math.max(2, Number(state.settings.pollingIntervalSec) || 4);
    telemetryTimer = setInterval(function () {
      // Avoid disrupting active typing inside inputs/modals
      var modalOpen = !document.getElementById('modal-backdrop').classList.contains('hidden');
      var activeTag = document.activeElement ? document.activeElement.tagName : '';
      var isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

      global.AquaGuard.Detection.tickSimulationTelemetry();

      if (!modalOpen && !isTyping && (currentPage === 'overview' || currentPage === 'monitoring' || currentPage === 'dispensers')) {
        renderCurrentPage();
      } else {
        updateChrome();
      }
    }, sec * 1000);
  }

  function init() {
    global.AquaGuard.Icons.hydrateNavIcons();
    global.AquaGuard.Storage.load();

    // Sidebar navigation listeners
    var navItems = document.querySelectorAll('.nav-item');
    for (var i = 0; i < navItems.length; i++) {
      navItems[i].addEventListener('click', function () {
        navigate(this.getAttribute('data-page'));
      });
    }

    // Mobile menu
    var mobileBtn = document.getElementById('mobile-menu-btn');
    var closeSbBtn = document.getElementById('sidebar-close-btn');
    var sbBackdrop = document.getElementById('sidebar-backdrop');
    if (mobileBtn) mobileBtn.addEventListener('click', openMobileSidebar);
    if (closeSbBtn) closeSbBtn.addEventListener('click', closeMobileSidebar);
    if (sbBackdrop) sbBackdrop.addEventListener('click', closeMobileSidebar);

    // Notification drawer
    var bellBtn = document.getElementById('notif-bell-btn');
    var closeNotifBtn = document.getElementById('close-notif-drawer');
    var notifBd = document.getElementById('notif-drawer-backdrop');
    var markReadBtn = document.getElementById('mark-all-read-btn');
    if (bellBtn) bellBtn.addEventListener('click', openNotifDrawer);
    if (closeNotifBtn) closeNotifBtn.addEventListener('click', closeNotifDrawer);
    if (notifBd) notifBd.addEventListener('click', closeNotifDrawer);
    if (markReadBtn) {
      markReadBtn.addEventListener('click', function () {
        global.AquaGuard.Notifications.markAllRead();
        updateChrome();
      });
    }

    // Global alert banner dispatch shortcut
    var alertViewBtn = document.getElementById('global-alert-view-btn');
    if (alertViewBtn) {
      alertViewBtn.addEventListener('click', function () {
        navigate('cleaning-team');
      });
    }

    // Modal close handlers
    var modalCloseBtn = document.getElementById('modal-close-btn');
    var modalBackdrop = document.getElementById('modal-backdrop');
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', UI.closeModal);
    if (modalBackdrop) {
      modalBackdrop.addEventListener('click', function (e) {
        if (e.target === modalBackdrop) UI.closeModal();
      });
    }

    // Live elapsed timer updater every second on cleaning-team page
    setInterval(function () {
      var els = document.querySelectorAll('[data-live-elapsed]');
      for (var k = 0; k < els.length; k++) {
        var iso = els[k].getAttribute('data-live-elapsed');
        var sec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
        els[k].textContent = global.AquaGuard.Storage.utils.formatDuration(sec);
      }
    }, 1000);

    var initialHash = (global.location.hash || '').replace('#', '');
    navigate(PAGE_META[initialHash] ? initialHash : 'overview');
    restartTelemetryLoop();
  }

  global.AquaGuard = global.AquaGuard || {};
  global.AquaGuard.UI = UI;
  global.AquaGuard.App = {
    navigate: navigate,
    renderCurrentPage: renderCurrentPage,
    restartTelemetryLoop: restartTelemetryLoop
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
