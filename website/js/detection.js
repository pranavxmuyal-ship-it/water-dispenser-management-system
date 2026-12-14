/* ==========================================================================
   AquaGuard AI — Transparent AI-Assisted Detection Engine
   Combines configurable moisture threshold, baseline spike delta, and
   duplicate-incident suppression with human-readable alert explanations.
   ========================================================================== */

(function (global) {
  function clamp(num, min, max) {
    return Math.max(min, Math.min(max, num));
  }

  function round1(num) {
    return Math.round(num * 10) / 10;
  }

  function moistureToRawAdc(moisturePercent) {
    // Simulated 12-bit capacitive/resistive ADC mapping (0-4095)
    return Math.round(clamp(moisturePercent * 38 + 45, 50, 4095));
  }

  function computeAnomalyScore(moisture, baseline, threshold, zonePriority) {
    var thresholdExcess = clamp((moisture - threshold) / Math.max(1, 100 - threshold), 0, 1);
    var delta = Math.max(0, moisture - baseline);
    var spikeFactor = clamp(delta / 70, 0, 1);
    var zoneWeight = zonePriority === 'Critical' ? 0.12 : (zonePriority === 'High' ? 0.07 : 0.02);
    var score = 0.52 * thresholdExcess + 0.36 * spikeFactor + zoneWeight + (moisture >= threshold ? 0.15 : 0);
    return Math.round(clamp(score, 0.05, 0.99) * 100) / 100;
  }

  function determineSeverity(moisture, threshold, zonePriority) {
    if (moisture >= 80 || (zonePriority === 'Critical' && moisture >= threshold + 10)) {
      return 'Critical';
    }
    if (moisture >= threshold + 10 || zonePriority === 'High') {
      return 'High';
    }
    return 'Medium';
  }

  function evaluateReading(dispenser, moisturePercent, settings, incidents) {
    var threshold = Number(settings.moistureThreshold) || 55;
    var spikeDeltaThreshold = Number(settings.spikeDeltaThreshold) || 22;
    var baseline = Number(dispenser.baselineMoisture) || 14;
    var delta = round1(moisturePercent - baseline);
    var anomalyScore = computeAnomalyScore(moisturePercent, baseline, threshold, dispenser.zonePriority);
    var thresholdExceeded = moisturePercent >= threshold;
    var rapidSpike = delta >= spikeDeltaThreshold;

    var activeIncident = null;
    for (var i = 0; i < incidents.length; i++) {
      var inc = incidents[i];
      if (inc.dispenserId === dispenser.id && (inc.status === 'Active' || inc.status === 'Acknowledged')) {
        activeIncident = inc;
        break;
      }
    }

    var severity = determineSeverity(moisturePercent, threshold, dispenser.zonePriority);
    var explanation = '';
    var shouldCreateIncident = false;

    if (thresholdExceeded) {
      if (activeIncident && settings.suppressDuplicates !== false) {
        explanation =
          'Alert maintained (duplicate suppressed): Moisture reading is ' +
          round1(moisturePercent) + '% (+' + delta + '% vs ' + baseline + '% baseline), ' +
          'exceeding the ' + threshold + '% threshold (Anomaly Score: ' + anomalyScore.toFixed(2) + '). ' +
          'Active incident ' + activeIncident.id + ' is already tracking this leak.';
      } else {
        shouldCreateIncident = true;
        explanation =
          'Leakage alert triggered: Moisture jumped to ' + round1(moisturePercent) + '% ' +
          '(+' + delta + '% above ' + baseline + '% dry baseline), crossing the ' + threshold + '% threshold' +
          (rapidSpike ? ' with a rapid spill spike' : '') +
          '. AI-assisted anomaly score: ' + anomalyScore.toFixed(2) + ' (' + severity + ' priority).';
      }
    } else {
      explanation =
        'Normal reading: Moisture at ' + round1(moisturePercent) + '% is safely below the ' +
        threshold + '% threshold (delta +' + Math.max(0, delta) + '% vs baseline, score ' + anomalyScore.toFixed(2) + ').';
    }

    return {
      moisture: round1(moisturePercent),
      rawAdc: moistureToRawAdc(moisturePercent),
      baseline: baseline,
      delta: delta,
      threshold: threshold,
      anomalyScore: anomalyScore,
      thresholdExceeded: thresholdExceeded,
      rapidSpike: rapidSpike,
      severity: severity,
      activeIncident: activeIncident,
      shouldCreateIncident: shouldCreateIncident,
      explanation: explanation
    };
  }

  function processTelemetrySample(dispenserId, moisturePercent, options) {
    options = options || {};
    var Storage = global.AquaGuard.Storage;
    var Notifications = global.AquaGuard.Notifications;
    var state = Storage.load();

    var dispenser = null;
    for (var i = 0; i < state.dispensers.length; i++) {
      if (state.dispensers[i].id === dispenserId) {
        dispenser = state.dispensers[i];
        break;
      }
    }
    if (!dispenser) return null;

    var nowIso = new Date().toISOString();
    var evalResult = evaluateReading(dispenser, moisturePercent, state.settings, state.incidents);

    dispenser.currentReading = evalResult.moisture;
    dispenser.rawAdc = evalResult.rawAdc;
    dispenser.lastMonitoredAt = nowIso;
    dispenser.lastExplanation = evalResult.explanation;

    if (!Array.isArray(dispenser.recentReadings)) {
      dispenser.recentReadings = [];
    }
    dispenser.recentReadings.push(evalResult.moisture);
    if (dispenser.recentReadings.length > 14) {
      dispenser.recentReadings.shift();
    }

    if (evalResult.thresholdExceeded) {
      if (evalResult.activeIncident && evalResult.activeIncident.status === 'Acknowledged') {
        dispenser.status = 'Acknowledged';
      } else {
        dispenser.status = 'Water Leakage Detected';
      }
    } else if (!evalResult.activeIncident) {
      dispenser.status = 'Normal';
    }

    // Record sensor reading log (keep latest 120 samples)
    state.sensorReadings.unshift({
      id: 'SR-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      dispenserId: dispenser.id,
      moisture: evalResult.moisture,
      rawAdc: evalResult.rawAdc,
      status: dispenser.status,
      timestamp: nowIso,
      note: options.note || (evalResult.thresholdExceeded ? 'Leakage threshold exceeded' : 'Periodic telemetry')
    });
    if (state.sensorReadings.length > 120) {
      state.sensorReadings.length = 120;
    }

    var createdIncident = null;
    if (evalResult.shouldCreateIncident) {
      var seq = state.settings.nextIncidentSeq || 107;
      state.settings.nextIncidentSeq = seq + 1;
      var incidentId = 'INC-2026-' + seq;

      // Pick best available cleaning team member
      var assignee = pickAvailableResponder(state.cleaningTeam, dispenser.location);

      createdIncident = {
        id: incidentId,
        dispenserId: dispenser.id,
        dispenserName: dispenser.name,
        location: dispenser.location,
        detectedAt: nowIso,
        acknowledgedAt: null,
        resolvedAt: null,
        resolutionTimeSec: null,
        sensorReading: evalResult.moisture,
        peakReading: evalResult.moisture,
        thresholdUsed: evalResult.threshold,
        anomalyScore: evalResult.anomalyScore,
        severity: evalResult.severity,
        status: 'Active',
        assignedTeamId: assignee ? assignee.id : null,
        assignedTeamName: assignee ? assignee.name : 'Campus On-Call Team',
        explanation: evalResult.explanation,
        isSimulated: Boolean(options.isSimulated)
      };

      state.incidents.unshift(createdIncident);

      if (assignee) {
        assignee.status = 'Alerted';
        assignee.assignedIncidentId = incidentId;
      }

      if (Notifications && typeof Notifications.dispatchLeakNotification === 'function') {
        Notifications.dispatchLeakNotification(createdIncident, dispenser, assignee);
      }
    } else if (evalResult.activeIncident) {
      // Update peak reading for ongoing active incident without duplicating alert
      if (evalResult.moisture > evalResult.activeIncident.peakReading) {
        evalResult.activeIncident.peakReading = evalResult.moisture;
      }
      evalResult.activeIncident.sensorReading = evalResult.moisture;
    }

    Storage.save();
    return {
      evaluation: evalResult,
      incident: createdIncident,
      dispenser: dispenser
    };
  }

  function pickAvailableResponder(team, location) {
    if (!Array.isArray(team) || team.length === 0) return null;
    // Prefer available member whose zone keyword matches location
    var available = team.filter(function (m) { return m.status === 'Available'; });
    var pool = available.length > 0 ? available : team;
    var locLower = (location || '').toLowerCase();
    for (var i = 0; i < pool.length; i++) {
      var zoneTokens = (pool[i].zone || '').toLowerCase().split(/[\s,&]+/);
      for (var j = 0; j < zoneTokens.length; j++) {
        if (zoneTokens[j].length > 3 && locLower.indexOf(zoneTokens[j]) !== -1) {
          return pool[i];
        }
      }
    }
    return pool[0];
  }

  function simulateLeakage(dispenserId) {
    var state = global.AquaGuard.Storage.load();
    var threshold = Number(state.settings.moistureThreshold) || 55;
    var targetMoisture = Math.min(96.5, Math.max(threshold + 24, 79) + Math.random() * 14);
    return processTelemetrySample(dispenserId, targetMoisture, {
      isSimulated: true,
      note: 'Simulated Water Leakage Triggered'
    });
  }

  function resetSimulation(dispenserId) {
    var Storage = global.AquaGuard.Storage;
    var state = Storage.load();
    var nowIso = new Date().toISOString();
    var resetCount = 0;

    state.dispensers.forEach(function (d) {
      if (!dispenserId || d.id === dispenserId) {
        var baseline = Number(d.baselineMoisture) || 14;
        var cleanVal = round1(baseline + (Math.random() * 0.8 - 0.3));
        d.currentReading = cleanVal;
        d.rawAdc = moistureToRawAdc(cleanVal);
        d.status = 'Normal';
        d.lastMonitoredAt = nowIso;
        d.recentReadings = [cleanVal - 0.2, cleanVal + 0.1, cleanVal, cleanVal - 0.1, cleanVal];
        d.lastExplanation = 'Simulation reset: Floor sensor restored to dry baseline (' + cleanVal + '% moisture).';
        resetCount++;
      }
    });

    // Resolve any open incidents for the reset dispenser(s)
    state.incidents.forEach(function (inc) {
      if ((!dispenserId || inc.dispenserId === dispenserId) && (inc.status === 'Active' || inc.status === 'Acknowledged')) {
        var elapsed = Math.max(1, Math.round((Date.now() - new Date(inc.detectedAt).getTime()) / 1000));
        inc.status = 'Resolved';
        inc.acknowledgedAt = inc.acknowledgedAt || nowIso;
        inc.resolvedAt = nowIso;
        inc.resolutionTimeSec = elapsed;
        inc.explanation = inc.explanation + ' (Cleared via Simulation Reset.)';
      }
    });

    // Free any cleaning team members whose assigned incident was just closed
    state.cleaningTeam.forEach(function (member) {
      if (member.assignedIncidentId) {
        var stillOpen = state.incidents.some(function (inc) {
          return inc.id === member.assignedIncidentId && (inc.status === 'Active' || inc.status === 'Acknowledged');
        });
        if (!stillOpen) {
          member.status = 'Available';
          member.assignedIncidentId = null;
        }
      }
    });

    Storage.save();
    return resetCount;
  }

  function tickSimulationTelemetry() {
    var Storage = global.AquaGuard.Storage;
    var state = Storage.load();
    if (state.settings.mode !== 'simulation') return;

    var nowIso = new Date().toISOString();
    state.dispensers.forEach(function (d) {
      var hasOpenLeak = state.incidents.some(function (inc) {
        return inc.dispenserId === d.id && (inc.status === 'Active' || inc.status === 'Acknowledged');
      });
      var nextVal;
      if (hasOpenLeak || d.status !== 'Normal') {
        // Fluctuate gently around high wet reading while leak persists
        nextVal = clamp(d.currentReading + (Math.random() * 2.2 - 1.0), state.settings.moistureThreshold + 8, 97.5);
      } else {
        // Fluctuate realistically around dry baseline without crossing threshold
        var base = Number(d.baselineMoisture) || 14;
        nextVal = clamp(base + (Math.random() * 2.4 - 1.1), 6, Math.min(35, state.settings.moistureThreshold - 10));
      }
      nextVal = round1(nextVal);
      d.currentReading = nextVal;
      d.rawAdc = moistureToRawAdc(nextVal);
      d.lastMonitoredAt = nowIso;
      if (!Array.isArray(d.recentReadings)) d.recentReadings = [];
      d.recentReadings.push(nextVal);
      if (d.recentReadings.length > 14) d.recentReadings.shift();
    });

    Storage.save();
  }

  global.AquaGuard = global.AquaGuard || {};
  global.AquaGuard.Detection = {
    evaluateReading: evaluateReading,
    processTelemetrySample: processTelemetrySample,
    simulateLeakage: simulateLeakage,
    resetSimulation: resetSimulation,
    tickSimulationTelemetry: tickSimulationTelemetry,
    moistureToRawAdc: moistureToRawAdc
  };
})(window);
