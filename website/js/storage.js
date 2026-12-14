/* ==========================================================================
   AquaGuard AI — Persistent Storage & Seed Data Module
   Modular StorageAdapter backed by localStorage (swappable for Firebase/API).
   ========================================================================== */

(function (global) {
  var STORAGE_KEY = 'aquaguard_ai_state_v1';

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  function formatTimeOnly(iso) {
    if (!iso) return '--:--:--';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '--:--:--';
    return d.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  function formatDuration(seconds) {
    if (seconds === null || seconds === undefined || isNaN(seconds)) return '—';
    var s = Math.max(0, Math.round(seconds));
    if (s < 60) return s + 's';
    var mins = Math.floor(s / 60);
    var rem = s % 60;
    if (mins < 60) return mins + 'm ' + rem + 's';
    var hrs = Math.floor(mins / 60);
    var remM = mins % 60;
    return hrs + 'h ' + remM + 'm';
  }

  function minutesAgoIso(mins) {
    return new Date(Date.now() - mins * 60000).toISOString();
  }

  function daysAgoIso(days, hourOffset) {
    var d = new Date();
    d.setDate(d.getDate() - days);
    if (typeof hourOffset === 'number') {
      d.setHours(hourOffset, 22, 15, 0);
    }
    return d.toISOString();
  }

  function buildSeedState() {
    var nowIso = new Date().toISOString();

    var dispensers = [
      {
        id: 'AQ-D01',
        name: 'Block A Main Cooler',
        location: 'Academic Block A — Ground Floor Corridor',
        zonePriority: 'High',
        baselineMoisture: 14.2,
        currentReading: 14.6,
        rawAdc: 298,
        status: 'Normal',
        hardwareNodeId: 'ESP32-NODE-A01',
        firmwareVersion: 'v1.4.2-sim',
        lastMonitoredAt: nowIso,
        recentReadings: [13.8, 14.1, 14.0, 14.4, 14.2, 14.5, 14.6],
        lastExplanation: 'Dry floor baseline confirmed (14.6% moisture vs 55% threshold).'
      },
      {
        id: 'AQ-D02',
        name: 'Central Library Hydration Station',
        location: 'Central Library — Level 1 Reading Hall',
        zonePriority: 'High',
        baselineMoisture: 12.5,
        currentReading: 13.1,
        rawAdc: 268,
        status: 'Normal',
        hardwareNodeId: 'ESP32-NODE-L02',
        firmwareVersion: 'v1.4.2-sim',
        lastMonitoredAt: nowIso,
        recentReadings: [12.1, 12.4, 12.7, 12.5, 12.9, 13.0, 13.1],
        lastExplanation: 'Dry floor baseline confirmed (13.1% moisture vs 55% threshold).'
      },
      {
        id: 'AQ-D03',
        name: 'Main Cafeteria Dispenser',
        location: 'Student Cafeteria — East Dining Entrance',
        zonePriority: 'Critical',
        baselineMoisture: 18.0,
        currentReading: 19.2,
        rawAdc: 382,
        status: 'Normal',
        hardwareNodeId: 'ESP32-NODE-C03',
        firmwareVersion: 'v1.4.2-sim',
        lastMonitoredAt: nowIso,
        recentReadings: [17.8, 18.2, 18.5, 18.1, 18.9, 19.0, 19.2],
        lastExplanation: 'Slightly elevated ambient humidity near dining entry (19.2%), safely below 55% threshold.'
      },
      {
        id: 'AQ-D04',
        name: 'Science Lab Wing Unit',
        location: 'Science & Research Wing — 2nd Floor Lobby',
        zonePriority: 'High',
        baselineMoisture: 11.4,
        currentReading: 11.8,
        rawAdc: 242,
        status: 'Normal',
        hardwareNodeId: 'ESP32-NODE-S04',
        firmwareVersion: 'v1.4.2-sim',
        lastMonitoredAt: nowIso,
        recentReadings: [11.2, 11.5, 11.4, 11.6, 11.7, 11.5, 11.8],
        lastExplanation: 'Dry floor baseline confirmed (11.8% moisture vs 55% threshold).'
      },
      {
        id: 'AQ-D05',
        name: 'Engineering Hostel Dispenser',
        location: 'Hostel Block B — Ground Common Area',
        zonePriority: 'Medium',
        baselineMoisture: 15.6,
        currentReading: 15.9,
        rawAdc: 325,
        status: 'Normal',
        hardwareNodeId: 'ESP32-NODE-H05',
        firmwareVersion: 'v1.4.2-sim',
        lastMonitoredAt: nowIso,
        recentReadings: [15.4, 15.8, 15.5, 15.7, 15.6, 15.8, 15.9],
        lastExplanation: 'Dry floor baseline confirmed (15.9% moisture vs 55% threshold).'
      },
      {
        id: 'AQ-D06',
        name: 'Auditorium Foyer Cooler',
        location: 'Main Auditorium — West Staircase Foyer',
        zonePriority: 'Medium',
        baselineMoisture: 13.0,
        currentReading: 13.4,
        rawAdc: 274,
        status: 'Normal',
        hardwareNodeId: 'ESP32-NODE-F06',
        firmwareVersion: 'v1.4.2-sim',
        lastMonitoredAt: nowIso,
        recentReadings: [12.9, 13.1, 13.0, 13.2, 13.3, 13.2, 13.4],
        lastExplanation: 'Dry floor baseline confirmed (13.4% moisture vs 55% threshold).'
      }
    ];

    var cleaningTeam = [
      {
        id: 'CT-01',
        name: 'Ramesh Nair',
        role: 'Lead Floor Safety Technician',
        zone: 'Academic Block A & Library',
        phone: '+91-98XXX-11201',
        status: 'Available',
        assignedIncidentId: null,
        resolvedCount: 14
      },
      {
        id: 'CT-02',
        name: 'Priya Deshmukh',
        role: 'Campus Sanitation Responder',
        zone: 'Cafeteria & Auditorium',
        phone: '+91-98XXX-11202',
        status: 'Available',
        assignedIncidentId: null,
        resolvedCount: 19
      },
      {
        id: 'CT-03',
        name: 'Arjun Verma',
        role: 'Maintenance & Plumbing Staff',
        zone: 'Science Wing & Labs',
        phone: '+91-98XXX-11203',
        status: 'Available',
        assignedIncidentId: null,
        resolvedCount: 11
      },
      {
        id: 'CT-04',
        name: 'Meena Kumari',
        role: 'Hostel Facility Supervisor',
        zone: 'Hostel Blocks',
        phone: '+91-98XXX-11204',
        status: 'Available',
        assignedIncidentId: null,
        resolvedCount: 9
      }
    ];

    // Realistic historical resolved incidents for Analytics & History
    var incidents = [
      {
        id: 'INC-2026-101',
        dispenserId: 'AQ-D03',
        dispenserName: 'Main Cafeteria Dispenser',
        location: 'Student Cafeteria — East Dining Entrance',
        detectedAt: daysAgoIso(1, 13),
        acknowledgedAt: daysAgoIso(1, 13),
        resolvedAt: new Date(new Date(daysAgoIso(1, 13)).getTime() + 195000).toISOString(),
        resolutionTimeSec: 195,
        sensorReading: 84.2,
        peakReading: 86.5,
        thresholdUsed: 55,
        anomalyScore: 0.94,
        severity: 'Critical',
        status: 'Resolved',
        assignedTeamId: 'CT-02',
        assignedTeamName: 'Priya Deshmukh',
        explanation: 'Moisture reading jumped to 84.2% (+66.2% above 18.0% baseline), exceeding 55% threshold in high-traffic dining zone.',
        isSimulated: false
      },
      {
        id: 'INC-2026-102',
        dispenserId: 'AQ-D01',
        dispenserName: 'Block A Main Cooler',
        location: 'Academic Block A — Ground Floor Corridor',
        detectedAt: daysAgoIso(2, 10),
        acknowledgedAt: daysAgoIso(2, 10),
        resolvedAt: new Date(new Date(daysAgoIso(2, 10)).getTime() + 240000).toISOString(),
        resolutionTimeSec: 240,
        sensorReading: 72.8,
        peakReading: 74.1,
        thresholdUsed: 55,
        anomalyScore: 0.87,
        severity: 'High',
        status: 'Resolved',
        assignedTeamId: 'CT-01',
        assignedTeamName: 'Ramesh Nair',
        explanation: 'Sustained spill detected at 72.8% (+58.6% above 14.2% baseline), exceeding 55% threshold.',
        isSimulated: false
      },
      {
        id: 'INC-2026-103',
        dispenserId: 'AQ-D03',
        dispenserName: 'Main Cafeteria Dispenser',
        location: 'Student Cafeteria — East Dining Entrance',
        detectedAt: daysAgoIso(4, 14),
        acknowledgedAt: daysAgoIso(4, 14),
        resolvedAt: new Date(new Date(daysAgoIso(4, 14)).getTime() + 165000).toISOString(),
        resolutionTimeSec: 165,
        sensorReading: 79.4,
        peakReading: 79.4,
        thresholdUsed: 55,
        anomalyScore: 0.91,
        severity: 'Critical',
        status: 'Resolved',
        assignedTeamId: 'CT-02',
        assignedTeamName: 'Priya Deshmukh',
        explanation: 'Overflow spike reached 79.4% (+61.4% above baseline), exceeding 55% threshold.',
        isSimulated: false
      },
      {
        id: 'INC-2026-104',
        dispenserId: 'AQ-D04',
        dispenserName: 'Science Lab Wing Unit',
        location: 'Science & Research Wing — 2nd Floor Lobby',
        detectedAt: daysAgoIso(5, 11),
        acknowledgedAt: daysAgoIso(5, 11),
        resolvedAt: new Date(new Date(daysAgoIso(5, 11)).getTime() + 310000).toISOString(),
        resolutionTimeSec: 310,
        sensorReading: 64.5,
        peakReading: 66.0,
        thresholdUsed: 55,
        anomalyScore: 0.79,
        severity: 'High',
        status: 'Resolved',
        assignedTeamId: 'CT-03',
        assignedTeamName: 'Arjun Verma',
        explanation: 'Gradual valve drip raised floor moisture to 64.5% (+53.1% above 11.4% baseline).',
        isSimulated: false
      },
      {
        id: 'INC-2026-105',
        dispenserId: 'AQ-D02',
        dispenserName: 'Central Library Hydration Station',
        location: 'Central Library — Level 1 Reading Hall',
        detectedAt: daysAgoIso(8, 16),
        acknowledgedAt: daysAgoIso(8, 16),
        resolvedAt: new Date(new Date(daysAgoIso(8, 16)).getTime() + 210000).toISOString(),
        resolutionTimeSec: 210,
        sensorReading: 69.2,
        peakReading: 70.1,
        thresholdUsed: 55,
        anomalyScore: 0.85,
        severity: 'High',
        status: 'Resolved',
        assignedTeamId: 'CT-01',
        assignedTeamName: 'Ramesh Nair',
        explanation: 'Bottle fill spill raised sensor moisture to 69.2% (+56.7% above baseline).',
        isSimulated: false
      },
      {
        id: 'INC-2026-106',
        dispenserId: 'AQ-D05',
        dispenserName: 'Engineering Hostel Dispenser',
        location: 'Hostel Block B — Ground Common Area',
        detectedAt: daysAgoIso(12, 9),
        acknowledgedAt: daysAgoIso(12, 9),
        resolvedAt: new Date(new Date(daysAgoIso(12, 9)).getTime() + 280000).toISOString(),
        resolutionTimeSec: 280,
        sensorReading: 61.3,
        peakReading: 61.3,
        thresholdUsed: 55,
        anomalyScore: 0.76,
        severity: 'Medium',
        status: 'Resolved',
        assignedTeamId: 'CT-04',
        assignedTeamName: 'Meena Kumari',
        explanation: 'Moisture reading reached 61.3% (+45.7% above baseline), exceeding 55% threshold.',
        isSimulated: false
      }
    ];

    var sensorReadings = [];
    dispensers.forEach(function (d) {
      sensorReadings.push({
        id: 'SR-' + d.id + '-INIT',
        dispenserId: d.id,
        moisture: d.currentReading,
        rawAdc: d.rawAdc,
        status: 'Normal',
        timestamp: minutesAgoIso(2),
        note: 'Initial baseline telemetry check'
      });
    });

    var notifications = [
      {
        id: 'NOTIF-101',
        incidentId: 'INC-2026-101',
        dispenserId: 'AQ-D03',
        location: 'Student Cafeteria — East Dining Entrance',
        priority: 'Critical',
        title: 'Resolved: Main Cafeteria Spill Cleared',
        message: 'Priya Deshmukh resolved leakage incident INC-2026-101 in 3m 15s.',
        createdAt: daysAgoIso(1, 13),
        read: true,
        channels: ['In-App']
      }
    ];

    var settings = {
      moistureThreshold: 55,
      spikeDeltaThreshold: 22,
      suppressDuplicates: true,
      mode: 'simulation', // 'simulation' | 'hardware'
      pollingIntervalSec: 4,
      hardwareEndpoint: 'https://api.campus-iot.example/v1/telemetry',
      hardwareApiKeySet: false,
      channels: {
        inApp: true,
        email: false,
        sms: false,
        push: false
      },
      nextIncidentSeq: 107,
      nextDispenserSeq: 7
    };

    return {
      version: 1,
      dispensers: dispensers,
      incidents: incidents,
      sensorReadings: sensorReadings,
      notifications: notifications,
      cleaningTeam: cleaningTeam,
      settings: settings,
      selectedDispenserId: 'AQ-D01'
    };
  }

  var state = null;
  var listeners = [];

  function load() {
    if (state) return state;
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.dispensers) && parsed.settings) {
          state = parsed;
          return state;
        }
      }
    } catch (e) {
      // Fallback to fresh seed if localStorage is unavailable or corrupted
    }
    state = buildSeedState();
    save();
    return state;
  }

  function save() {
    if (!state) return;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore quota errors gracefully
    }
    notifyListeners();
  }

  function notifyListeners() {
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](state);
      } catch (err) {
        console.error('Subscriber error:', err);
      }
    }
  }

  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (l) { return l !== fn; });
    };
  }

  function resetToSeed() {
    state = buildSeedState();
    save();
    return state;
  }

  function exportJSON() {
    return JSON.stringify(load(), null, 2);
  }

  global.AquaGuard = global.AquaGuard || {};
  global.AquaGuard.Storage = {
    load: load,
    save: save,
    subscribe: subscribe,
    resetToSeed: resetToSeed,
    exportJSON: exportJSON,
    utils: {
      escapeHtml: escapeHtml,
      formatDateTime: formatDateTime,
      formatTimeOnly: formatTimeOnly,
      formatDuration: formatDuration
    }
  };
})(window);
