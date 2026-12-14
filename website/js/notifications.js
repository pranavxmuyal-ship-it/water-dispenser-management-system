/* ==========================================================================
   AquaGuard AI — Cleaning Team Notification & Incident Workflow Service
   Supports working In-App notifications and modular adapter stubs for
   Email, SMS, and Push integration.
   ========================================================================== */

(function (global) {
  function getActiveChannels(settings) {
    var channels = ['In-App'];
    if (settings && settings.channels) {
      if (settings.channels.email) channels.push('Email (Simulated Adapter)');
      if (settings.channels.sms) channels.push('SMS (Simulated Adapter)');
      if (settings.channels.push) channels.push('Push (Simulated Adapter)');
    }
    return channels;
  }

  // Modular adapter registry for future external integrations
  var NotificationAdapters = {
    inApp: {
      name: 'In-App Real-Time Feed',
      implemented: true,
      send: function (payload, state) {
        state.notifications.unshift(payload);
        if (state.notifications.length > 80) {
          state.notifications.length = 80;
        }
      }
    },
    email: {
      name: 'Email Webhook / SMTP Adapter',
      implemented: false,
      send: function () {
        // Integration hook: POST to backend /api/notify/email
        return { queued: false, reason: 'External email provider not configured in prototype mode' };
      }
    },
    sms: {
      name: 'SMS Gateway Adapter (Twilio / MSG91)',
      implemented: false,
      send: function () {
        // Integration hook: POST to backend /api/notify/sms
        return { queued: false, reason: 'External SMS gateway not configured in prototype mode' };
      }
    },
    push: {
      name: 'Web Push / FCM Adapter',
      implemented: false,
      send: function () {
        // Integration hook: POST to Firebase Cloud Messaging
        return { queued: false, reason: 'External push service not configured in prototype mode' };
      }
    }
  };

  function dispatchLeakNotification(incident, dispenser, assignee) {
    var Storage = global.AquaGuard.Storage;
    var state = Storage.load();
    var channels = getActiveChannels(state.settings);

    var notif = {
      id: 'NOTIF-' + Date.now() + '-' + Math.floor(Math.random() * 100),
      incidentId: incident.id,
      dispenserId: dispenser.id,
      location: dispenser.location,
      priority: incident.severity,
      title: 'Water Leakage Alert — ' + dispenser.name,
      message:
        'Moisture reached ' + incident.sensorReading + '% at ' + dispenser.location +
        '. Assigned to ' + (assignee ? assignee.name : 'Campus On-Call Team') + '.',
      createdAt: incident.detectedAt,
      read: false,
      channels: channels
    };

    NotificationAdapters.inApp.send(notif, state);

    if (global.AquaGuard.UI && typeof global.AquaGuard.UI.showToast === 'function') {
      global.AquaGuard.UI.showToast(
        'Leakage Alert: ' + dispenser.id,
        dispenser.location + ' (' + incident.sensorReading + '% moisture)',
        'error'
      );
    }

    return notif;
  }

  function acknowledgeIncident(incidentId) {
    var Storage = global.AquaGuard.Storage;
    var state = Storage.load();
    var nowIso = new Date().toISOString();
    var target = null;

    for (var i = 0; i < state.incidents.length; i++) {
      if (state.incidents[i].id === incidentId) {
        target = state.incidents[i];
        break;
      }
    }
    if (!target || target.status !== 'Active') return null;

    target.status = 'Acknowledged';
    target.acknowledgedAt = nowIso;

    // Update dispenser status
    state.dispensers.forEach(function (d) {
      if (d.id === target.dispenserId) {
        d.status = 'Acknowledged';
      }
    });

    // Update cleaning team member
    state.cleaningTeam.forEach(function (m) {
      if (m.id === target.assignedTeamId || m.assignedIncidentId === target.id) {
        m.status = 'Responding';
        m.assignedIncidentId = target.id;
      }
    });

    // Mark related notifications read & log acknowledgment notification
    state.notifications.forEach(function (n) {
      if (n.incidentId === target.id) n.read = true;
    });

    NotificationAdapters.inApp.send({
      id: 'NOTIF-' + Date.now(),
      incidentId: target.id,
      dispenserId: target.dispenserId,
      location: target.location,
      priority: 'Medium',
      title: 'Incident Acknowledged — ' + target.id,
      message: (target.assignedTeamName || 'Cleaning staff') + ' is en route to ' + target.location + '.',
      createdAt: nowIso,
      read: false,
      channels: ['In-App']
    }, state);

    Storage.save();
    return target;
  }

  function resolveIncident(incidentId) {
    var Storage = global.AquaGuard.Storage;
    var Detection = global.AquaGuard.Detection;
    var state = Storage.load();
    var nowIso = new Date().toISOString();
    var target = null;

    for (var i = 0; i < state.incidents.length; i++) {
      if (state.incidents[i].id === incidentId) {
        target = state.incidents[i];
        break;
      }
    }
    if (!target || target.status === 'Resolved') return null;

    var detectedMs = new Date(target.detectedAt).getTime();
    var resolvedMs = Date.now();
    var elapsedSec = Math.max(1, Math.round((resolvedMs - detectedMs) / 1000));

    target.status = 'Resolved';
    target.acknowledgedAt = target.acknowledgedAt || nowIso;
    target.resolvedAt = nowIso;
    target.resolutionTimeSec = elapsedSec;

    // Restore dispenser sensor reading to clean baseline
    state.dispensers.forEach(function (d) {
      if (d.id === target.dispenserId) {
        var cleanReading = Math.round(((Number(d.baselineMoisture) || 14) + 0.3) * 10) / 10;
        d.currentReading = cleanReading;
        d.rawAdc = Detection ? Detection.moistureToRawAdc(cleanReading) : 290;
        d.status = 'Normal';
        d.lastMonitoredAt = nowIso;
        d.lastExplanation = 'Floor dried & verified after incident ' + target.id + ' resolution (' + cleanReading + '% moisture).';
        if (Array.isArray(d.recentReadings)) {
          d.recentReadings.push(cleanReading);
          if (d.recentReadings.length > 14) d.recentReadings.shift();
        }
      }
    });

    // Free assigned cleaning team member and increment resolved count
    state.cleaningTeam.forEach(function (m) {
      if (m.id === target.assignedTeamId || m.assignedIncidentId === target.id) {
        m.status = 'Available';
        m.assignedIncidentId = null;
        m.resolvedCount = (m.resolvedCount || 0) + 1;
      }
    });

    state.notifications.forEach(function (n) {
      if (n.incidentId === target.id) n.read = true;
    });

    NotificationAdapters.inApp.send({
      id: 'NOTIF-' + Date.now(),
      incidentId: target.id,
      dispenserId: target.dispenserId,
      location: target.location,
      priority: 'Info',
      title: 'Incident Resolved — ' + target.id,
      message:
        'Spill cleared at ' + target.location + ' in ' +
        Storage.utils.formatDuration(elapsedSec) + '.',
      createdAt: nowIso,
      read: false,
      channels: ['In-App']
    }, state);

    Storage.save();
    return target;
  }

  function markAllRead() {
    var Storage = global.AquaGuard.Storage;
    var state = Storage.load();
    state.notifications.forEach(function (n) {
      n.read = true;
    });
    Storage.save();
  }

  global.AquaGuard = global.AquaGuard || {};
  global.AquaGuard.Notifications = {
    adapters: NotificationAdapters,
    dispatchLeakNotification: dispatchLeakNotification,
    acknowledgeIncident: acknowledgeIncident,
    resolveIncident: resolveIncident,
    markAllRead: markAllRead
  };
})(window);
