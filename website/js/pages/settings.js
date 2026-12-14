/* ==========================================================================
   AquaGuard AI — Page 7: System Settings, AI Thresholds & Hardware Integration
   Separates Simulation Mode vs Hardware Integration Mode (ESP32/Arduino).
   ========================================================================== */

(function (global) {
  function render() {
    var Storage = global.AquaGuard.Storage;
    var Icons = global.AquaGuard.Icons;
    var esc = Storage.utils.escapeHtml;
    var state = Storage.load();
    var s = state.settings;
    var firstDisp = state.dispensers[0] ? state.dispensers[0].id : 'AQ-D01';

    var samplePayload = JSON.stringify({
      deviceId: 'ESP32-NODE-A01',
      dispenserId: firstDisp,
      moisturePercent: 78.4,
      rawAdc: 3024,
      wifiRssi: -58,
      timestamp: new Date().toISOString()
    }, null, 2);

    var arduinoCode =
      '// AquaGuard AI — ESP32 Water Sensor Telemetry Sketch (Future Hardware Mode)\n' +
      '#include <WiFi.h>\n#include <HTTPClient.h>\n\n' +
      'const int WATER_SENSOR_PIN = 34; // Analog capacitive/resistive sensor\n' +
      'const char* API_ENDPOINT = "' + s.hardwareEndpoint + '";\n\n' +
      'void sendTelemetry() {\n' +
      '  int rawAdc = analogRead(WATER_SENSOR_PIN);\n' +
      '  float moisturePct = map(rawAdc, 0, 4095, 0, 100);\n' +
      '  HTTPClient http;\n' +
      '  http.begin(API_ENDPOINT);\n' +
      '  http.addHeader("Content-Type", "application/json");\n' +
      '  String json = "{\\"dispenserId\\":\\"' + firstDisp + '\\",\\"moisturePercent\\":" + String(moisturePct, 1) + ",\\"rawAdc\\":" + String(rawAdc) + "}";\n' +
      '  http.POST(json);\n' +
      '  http.end();\n' +
      '}';

    return (
      '<section class="grid grid-cols-2">' +
        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">AI-Assisted Detection Parameters</h2>' +
              '<p class="card-subtitle">Transparent rule + anomaly scoring prototype configuration</p>' +
            '</div>' +
          '</div>' +
          '<form id="settings-detection-form" class="form-grid">' +
            '<div class="form-group">' +
              '<label class="form-label" for="set-threshold">Moisture Alert Threshold (%)</label>' +
              '<input id="set-threshold" class="input" type="number" min="25" max="90" value="' + esc(s.moistureThreshold) + '" required />' +
            '</div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="set-spike">Rapid Spike Delta (%)</label>' +
              '<input id="set-spike" class="input" type="number" min="10" max="60" value="' + esc(s.spikeDeltaThreshold) + '" required />' +
            '</div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="set-poll">Simulation Refresh Interval (sec)</label>' +
              '<input id="set-poll" class="input" type="number" min="2" max="30" value="' + esc(s.pollingIntervalSec || 4) + '" required />' +
            '</div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="set-dup">Duplicate Incident Suppression</label>' +
              '<select id="set-dup" class="select">' +
                '<option value="true" ' + (s.suppressDuplicates !== false ? 'selected' : '') + '>Enabled (Recommended)</option>' +
                '<option value="false" ' + (s.suppressDuplicates === false ? 'selected' : '') + '>Disabled</option>' +
              '</select>' +
            '</div>' +
            '<div class="form-group full" style="flex-direction:row;justify-content:flex-end;margin-top:4px;">' +
              '<button type="submit" class="btn btn-primary">Save Detection Settings</button>' +
            '</div>' +
          '</form>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">Operation Mode &amp; Data Persistence</h2>' +
              '<p class="card-subtitle">Switch between Simulation Prototype and Hardware API Architecture</p>' +
            '</div>' +
          '</div>' +

          '<div class="form-group" style="margin-bottom:14px;">' +
            '<label class="form-label">Active Telemetry Mode</label>' +
            '<div class="filter-tabs" style="width:100%;justify-content:stretch;">' +
              '<button type="button" class="filter-tab ' + (s.mode === 'simulation' ? 'active' : '') + '" style="flex:1;" data-set-mode="simulation">Sensor Simulation Mode</button>' +
              '<button type="button" class="filter-tab ' + (s.mode === 'hardware' ? 'active' : '') + '" style="flex:1;" data-set-mode="hardware">Hardware Integration Mode</button>' +
            '</div>' +
          '</div>' +

          '<div class="ai-explain-box" style="margin-top:0;margin-bottom:16px;">' +
            '<div class="ai-explain-header">Hardware Status Disclosure</div>' +
            '<div class="ai-explain-body">' +
              (s.mode === 'simulation'
                ? 'Currently running in <strong>Simulation Mode</strong> with realistic synthetic telemetry persisted in browser <code>localStorage</code>. Physical ESP32/Arduino sensors are not attached.'
                : 'Currently viewing <strong>Hardware Integration Mode</strong>. Live physical sensors are not yet connected until an ESP32/Arduino node posts JSON payloads to your backend API endpoint.') +
            '</div>' +
          '</div>' +

          '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
            '<button type="button" id="btn-export-json" class="btn btn-secondary">Export Data Backup (JSON)</button>' +
            '<button type="button" id="btn-reset-all-data" class="btn btn-danger">' + Icons.get('refresh') + ' Reset Demo Dataset</button>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="grid grid-cols-2 section-gap">' +
        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">Hardware Payload Tester (ESP32 / Arduino JSON)</h2>' +
              '<p class="card-subtitle">Test how incoming Wi-Fi sensor packets trigger AquaGuard AI detection</p>' +
            '</div>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="hw-endpoint-input">Target Backend Ingestion Endpoint</label>' +
            '<input id="hw-endpoint-input" class="input" type="url" value="' + esc(s.hardwareEndpoint) + '" />' +
          '</div>' +
          '<div class="form-group" style="margin-top:12px;">' +
            '<label class="form-label" for="hw-json-payload">Simulated ESP32 JSON Packet</label>' +
            '<textarea id="hw-json-payload" class="textarea" rows="8" style="font-family:ui-monospace,Menlo,monospace;font-size:12px;">' + esc(samplePayload) + '</textarea>' +
          '</div>' +
          '<div style="display:flex;justify-content:flex-end;margin-top:12px;">' +
            '<button type="button" id="btn-ingest-payload" class="btn btn-primary">' + Icons.get('cpu') + ' Ingest Test Hardware Packet</button>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">ESP32 / Arduino Integration Reference</h2>' +
              '<p class="card-subtitle">Ready-to-wire microcontroller firmware &amp; database abstraction</p>' +
            '</div>' +
          '</div>' +
          '<div class="code-block">' + esc(arduinoCode) + '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function bind(container) {
    var Storage = global.AquaGuard.Storage;
    var Detection = global.AquaGuard.Detection;
    var App = global.AquaGuard.App;
    var UI = global.AquaGuard.UI;

    var form = container.querySelector('#settings-detection-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var th = parseFloat(document.getElementById('set-threshold').value);
        var sp = parseFloat(document.getElementById('set-spike').value);
        var poll = parseInt(document.getElementById('set-poll').value, 10);
        var dup = document.getElementById('set-dup').value === 'true';

        if (isNaN(th) || th < 25 || th > 90) {
          UI.showToast('Validation Error', 'Threshold must be between 25% and 90%.', 'error');
          return;
        }
        if (isNaN(sp) || sp < 10 || sp > 60) {
          UI.showToast('Validation Error', 'Spike delta must be between 10% and 60%.', 'error');
          return;
        }
        if (isNaN(poll) || poll < 2 || poll > 30) {
          UI.showToast('Validation Error', 'Refresh interval must be between 2 and 30 seconds.', 'error');
          return;
        }

        var state = Storage.load();
        state.settings.moistureThreshold = th;
        state.settings.spikeDeltaThreshold = sp;
        state.settings.pollingIntervalSec = poll;
        state.settings.suppressDuplicates = dup;
        Storage.save();
        App.restartTelemetryLoop();
        UI.showToast('Settings Saved', 'Detection threshold set to ' + th + '%.', 'success');
        App.renderCurrentPage();
      });
    }

    var modeBtns = container.querySelectorAll('[data-set-mode]');
    for (var i = 0; i < modeBtns.length; i++) {
      modeBtns[i].addEventListener('click', function () {
        var mode = this.getAttribute('data-set-mode');
        var state = Storage.load();
        state.settings.mode = mode;
        Storage.save();
        UI.showToast('Mode Switched', mode === 'simulation' ? 'Simulation Mode active.' : 'Hardware Integration Mode selected (awaiting backend API).', 'success');
        App.renderCurrentPage();
      });
    }

    var ingestBtn = container.querySelector('#btn-ingest-payload');
    if (ingestBtn) {
      ingestBtn.addEventListener('click', function () {
        var raw = document.getElementById('hw-json-payload').value;
        var ep = document.getElementById('hw-endpoint-input').value.trim();
        var state = Storage.load();
        if (ep) state.settings.hardwareEndpoint = ep;
        try {
          var pkt = JSON.parse(raw);
          if (!pkt.dispenserId || typeof pkt.moisturePercent !== 'number') {
            UI.showToast('Invalid Payload', 'JSON must include dispenserId and numeric moisturePercent.', 'error');
            return;
          }
          var res = Detection.processTelemetrySample(pkt.dispenserId, pkt.moisturePercent, {
            isSimulated: true,
            note: 'Test Hardware JSON Packet (' + (pkt.deviceId || 'ESP32') + ')'
          });
          if (!res) {
            UI.showToast('Unknown Dispenser', 'Dispenser ID ' + pkt.dispenserId + ' was not found.', 'error');
            return;
          }
          UI.showToast('Packet Processed', pkt.dispenserId + ' updated to ' + res.evaluation.moisture + '%.', 'success');
          App.renderCurrentPage();
        } catch (err) {
          UI.showToast('JSON Parse Error', 'Please check your JSON syntax.', 'error');
        }
      });
    }

    var exportBtn = container.querySelector('#btn-export-json');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var dataStr = Storage.exportJSON();
        var blob = new Blob([dataStr], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'aquaguard-ai-backup.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        UI.showToast('Backup Exported', 'Downloaded aquaguard-ai-backup.json.', 'success');
      });
    }

    var resetBtn = container.querySelector('#btn-reset-all-data');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        UI.openModal('Reset Demo Dataset?',
          '<p>This restores all 6 default campus dispensers, clears test alerts, and reloads the clean historical baseline.</p>' +
          '<div class="modal-footer">' +
            '<button class="btn btn-secondary" id="reset-cancel">Cancel</button>' +
            '<button class="btn btn-danger" id="reset-confirm">Reset Dataset</button>' +
          '</div>'
        );
        document.getElementById('reset-cancel').addEventListener('click', UI.closeModal);
        document.getElementById('reset-confirm').addEventListener('click', function () {
          Storage.resetToSeed();
          UI.closeModal();
          UI.showToast('Dataset Reset', 'AquaGuard AI restored to initial campus demo state.', 'success');
          App.renderCurrentPage();
        });
      });
    }
  }

  global.AquaGuard = global.AquaGuard || {};
  global.AquaGuard.Pages = global.AquaGuard.Pages || {};
  global.AquaGuard.Pages.settings = { render: render, bind: bind };
})(window);
