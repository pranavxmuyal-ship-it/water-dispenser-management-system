# AquaGuard AI — Smart Water Leakage Detection & Alert System

**AquaGuard AI** is an AI-assisted smart campus IoT monitoring prototype designed to detect water dispenser leaks early, eliminate floor slip hazards, dispatch campus cleaning staff, and track incident resolution analytics.

---

## Quick Start (macOS / Safari / Chrome)

Because AquaGuard AI uses modular vanilla HTML5, CSS3, and ES5/ES6 JavaScript with zero external CDN dependencies, you can run it offline in seconds:

### Option 1: Local Web Server (Recommended)
```bash
cd /Users/pranav/Desktop/pranavvvv
python3 -m http.server 8080
```
Then open **Safari** (or Chrome) and visit:
```text
http://localhost:8080
```

### Option 2: Direct File Open in Safari
Double-click `index.html` in Finder (or run `open -a Safari index.html`). The scripts use ordered `<script defer>` loading rather than ES modules so Safari loads everything cleanly over `file://` as well.

---

## Demonstration Walkthrough (College Project Presentation)

1. **Overview**: View all 6 registered campus water dispensers, normal vs. active leak counts, cleaning team availability, recent activity, and campus safety status banner.
2. **Select a Dispenser**: Click any dispenser card or open **Live Monitoring** from the sidebar.
3. **Simulate Leakage**: Click **SIMULATE WATER LEAKAGE**.
   - Generates a reading above the configured moisture threshold (default `55%`).
   - Switches status to **Water Leakage Detected** with a red warning banner.
   - Automatically creates a new incident (while suppressing duplicates for ongoing active leaks).
   - Updates dashboard KPIs and dispatches an in-app notification to the **Cleaning Team**.
4. **Alerts & Incidents**: Filter incidents by **All**, **Active**, **Acknowledged**, or **Resolved**, and inspect the transparent AI-assisted detection explanation.
5. **Cleaning Team Dispatch**: Open **Cleaning Team**, click **Acknowledge Alert**, then **Mark as Resolved** to record resolution time and restore the dispenser floor reading to normal.
6. **Analytics**: Inspect dynamic KPIs, incidents by location, and interactive Daily/Weekly trend charts.
7. **Dispensers & Sensors**: Add, edit, and remove dispensers with input validation.
8. **Settings**: Tune moisture threshold / spike delta, test ESP32 JSON telemetry payloads, export JSON backups, or reset the demo dataset.

---

## Architecture & Future Hardware Integration

- `js/storage.js`: Persistent `localStorage` adapter (`aquaguard_ai_state_v1`), structured so Firebase Realtime Database, Firestore, or a REST backend can replace `Storage.load` / `Storage.save`.
- `js/detection.js`: Transparent **AI-Assisted Detection Prototype** combining configurable moisture threshold, baseline spike delta, zone priority weighting, and duplicate-incident suppression.
- `js/notifications.js`: Working in-app notification engine with modular adapter hooks (`Email`, `SMS`, `Push`) ready for backend integration.
- `js/charts.js`: Custom offline-safe interactive SVG charts.
- **Hardware Integration Mode (Settings)**: Clearly separated from Simulation Mode. Physical ESP32/Arduino sensors are **not** connected unless wired to a backend API posting JSON telemetry packets; includes an interactive JSON payload tester and ESP32 Arduino sketch reference.
