/* ============================================================
   CardiOrbit - dashboard rendering
   Plain DOM + template strings. No framework, no build step.
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit;

  var TIERS = [
    { n: 1, key: 'emergency_alerts', name: 'Emergency', cls: 'p1', color: 'RED', sub: 'immediate response' },
    { n: 2, key: 'urgent_medical_alerts', name: 'Urgent assessment', cls: 'p2', color: 'ORANGE', sub: 'clinician now' },
    { n: 3, key: 'environmental_alerts', name: 'Prompt assessment', cls: 'p3', color: 'YELLOW', sub: 'environmental / clinical risk' },
    { n: 4, key: 'monitoring_alerts', name: 'Monitoring', cls: 'p4', color: 'BLUE', sub: 'review and repeat' },
    { n: 5, key: 'informational_alerts', name: 'Informational', cls: 'p5', color: 'GREY', sub: 'data quality' }
  ];

  var state = {
    scenarioId: 'nominal',
    overrides: {},
    drift: false,
    driftInputs: null,
    showJson: false
  };

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function num(v, digits) {
    if (v === null || v === undefined || v === '') { return '--'; }
    if (typeof v !== 'number' || !isFinite(v)) { return esc(v); }
    var f = Math.pow(10, digits === undefined ? 0 : digits);
    return String(Math.round(v * f) / f);
  }

  function boolText(v) { return v === true ? 'TRUE' : (v === false ? 'FALSE' : '--'); }

  /* ---------------- data ---------------- */

  function scenario() { return C.scenarios.byId(state.scenarioId); }

  function inputs() {
    var base = {};
    var sc = scenario();
    Object.keys(sc.inputs).forEach(function (k) { base[k] = sc.inputs[k]; });
    if (state.drift && state.driftInputs) {
      Object.keys(state.driftInputs).forEach(function (k) { base[k] = state.driftInputs[k]; });
    }
    return base;
  }

  function run() {
    return C.orchestrator.runPipeline(inputs(), state.overrides);
  }

  /* ---------------- scenario rail ---------------- */

  function renderRail() {
    var html = '';
    C.scenarios.all.forEach(function (sc) {
      var current = sc.id === state.scenarioId;
      html += '<button class="scenario-btn" type="button" data-scenario="' + sc.id + '" aria-current="' + current + '">' +
        esc(sc.name) + '<span class="met">' + esc(sc.met) + '</span></button>';
    });
    $('scenario-list').innerHTML = html;

    Array.prototype.forEach.call($('scenario-list').querySelectorAll('button'), function (btn) {
      btn.addEventListener('click', function () {
        state.scenarioId = btn.getAttribute('data-scenario');
        state.driftInputs = null;
        render();
      });
    });
  }

  /* ---------------- scenario head ---------------- */

  function renderHead() {
    var sc = scenario();
    $('scenario-head').innerHTML =
      '<div>' +
        '<h2>' + esc(sc.name) + '</h2>' +
        '<p>' + esc(sc.summary) + '</p>' +
        '<p class="expect">Expected: ' + esc(sc.expected) + '</p>' +
      '</div>' +
      '<div class="met-badge">' + esc(sc.met) + '<br>simulated</div>';
  }

  /* ---------------- triage summary ---------------- */

  function renderSummary(out) {
    var t = out.triage;
    var tierHtml = TIERS.map(function (tier) {
      var n = t[tier.key].length;
      return '<div class="tier ' + tier.cls + '">' +
        '<div class="t-name">P' + tier.n + ' &middot; ' + tier.name + '</div>' +
        '<div class="t-count">' + n + '</div>' +
        '<div class="t-sub">' + tier.color + ' &middot; ' + tier.sub + '</div>' +
      '</div>';
    }).join('');

    /* Presentation state only. The triage logic still returns priority 5 GREY
       here; the point is that "5 GREY" next to a healthy crew member's "5 GREY"
       would read as "fine", when in fact no clinical finding could be excluded.
       So when the result is data-quality alerts only AND the assessment is
       incomplete, the headline says so instead of showing a bare priority
       number. Any clinical alert (priority 1-4) keeps the ordinary headline. */
    var noData = (t.overall_priority === 5 && t.assessment_incomplete === true);

    var headline = noData
      ? '<div class="priority-box no-data">' +
          '<div class="label">Assessment state</div>' +
          '<div class="value state">NO DATA</div>' +
          '<div class="state-headline">ASSESSMENT INCOMPLETE - MISSING SENSOR DATA</div>' +
          '<div class="sub">Triage priority 5 GREY: ' + t.alerts.length +
            ' data-quality alerts, no clinical finding. Missing data is not a normal finding.</div>' +
        '</div>'
      : '<div class="priority-box ' + TIERS[t.overall_priority - 1].cls + '">' +
          '<div class="label">Overall priority</div>' +
          '<div class="value">' + t.overall_priority + '</div>' +
          '<div class="color-name">' + t.overall_color + '</div>' +
          '<div class="sub">' + t.alerts.length + ' triage alerts &middot; ' +
            t.management_protocols.length + ' protocols' +
            (t.assessment_incomplete ? ' &middot; assessment incomplete' : '') + '</div>' +
        '</div>';

    $('triage-summary').innerHTML =
      headline +
      '<div>' +
        '<div class="tier-grid">' + tierHtml + '</div>' +
        '<div class="protocol-row">' + (t.management_protocols.length
          ? t.management_protocols.map(function (p) { return '<span class="proto-chip">' + esc(p) + '</span>'; }).join('')
          : '<span class="empty">No management protocol triggered.</span>') + '</div>' +
      '</div>';
  }

  /* ---------------- vitals ---------------- */

  function vital(label, value, unit, ref, valid, textValue) {
    var flag = valid === false ? 'SIGNAL INVALID' : (valid === true ? 'SIGNAL VALID' : '');
    /* An input the engine marks invalid is not a reading. Show no value, and
       keep the stale one in the reference line, labelled, so nothing is hidden. */
    var shown = value, shownUnit = unit, refText = esc(ref);
    if (valid === false && value !== '--' && value !== '') {
      var stale = textValue
        ? String(value).replace(/&#8203;/g, '').replace(/_/g, ' ').toLowerCase()
        : value + (unit ? ' ' + esc(unit) : '');
      refText = 'last reading ' + stale + ' &middot; ' + esc(ref);
      shown = '--';
      shownUnit = '';
    }
    return '<div class="vital' + (valid === false ? ' invalid' : '') + (textValue ? ' text' : '') + '">' +
      '<div class="v-label">' + esc(label) + '</div>' +
      '<div class="v-value">' + shown + (shownUnit ? '<span class="v-unit">' + esc(shownUnit) + '</span>' : '') + '</div>' +
      '<div class="v-ref">' + refText + '</div>' +
      '<div class="v-flag">' + flag + '</div>' +
    '</div>';
  }

  /* long enum values (ECG rhythm) read better when they can break after "_" */
  function enumText(v) { return esc(v || '--').replace(/_/g, '_&#8203;'); }

  function renderVitals(out) {
    var i = out.inputs;
    var r = out.results;
    var map = r.cardiac.map_mmhg;
    var delay = r.neurocognitive.reaction_delay_pct;
    var gripDrop = r.musculoskeletal.grip_drop_pct;

    var html = '';
    html += vital('Heart rate', num(i.heart_rate), 'bpm', 'normal 60-100 at rest', i.hr_signal_valid === true ? true : false);
    html += vital('Blood pressure', num(i.systolic_bp) + '/' + num(i.diastolic_bp), 'mmHg', 'normal 90-119 / 60-79', i.bp_measurement_valid === true);
    html += vital('MAP derived', map === null ? '--' : num(map, 1), 'mmHg', 'DBP + (SBP-DBP)/3', map === null ? false : null);
    html += vital('ECG rhythm', enumText(i.ecg_rhythm), '', 'classifier output', i.ecg_signal_valid === true, true);
    html += vital('SpO2', num(i.spo2), '%', 'normal 95-100', i.spo2_signal_valid === true);
    html += vital('Respiratory rate', num(i.resp_rate), '/min', 'normal 12-20 at rest', i.resp_rate_signal_valid === true);
    html += vital('EtCO2', num(i.etco2), 'mmHg', 'normal 35-45', i.etco2_signal_valid === true);
    html += vital('Cabin CO2 now', num(i.cabin_co2_mmhg, 2), 'mmHg', 'warning at 3.0 (placeholder)', i.cabin_co2_measurement_valid === true);
    html += vital('Cabin CO2 1 h avg', num(i.cabin_co2_1h_avg_mmhg, 2), 'mmHg', 'warning 3.0 / high 4.0 (placeholder)', i.cabin_co2_measurement_valid === true);
    html += vital('AVPU', esc(i.avpu_state || '--'), '', 'alert / voice / pain / unresponsive', null, true);
    html += vital('Reaction time', delay === null ? '--' : (delay >= 0 ? '+' : '') + num(delay, 1), '% vs baseline', 'warning +25 % / high +50 %', null);
    html += vital('Sleep (last 24 h)', num(i.sleep_duration_hours, 1), 'h', 'warning < 6 h / high risk < 4 h', null);
    html += vital('Grip strength', num(i.grip_strength_kg), 'kg', 'baseline ' + num(i.baseline_grip_strength) + ' kg' + (gripDrop === null ? '' : ', drop ' + num(gripDrop, 1) + ' %'), null);
    html += vital('Shock index', r.trauma.shock_index === null ? '--' : num(r.trauma.shock_index, 2), 'HR/SBP', 'elevated 0.9 / high 1.0', r.trauma.shock_index === null ? false : null);
    html += vital('Daily dose', num(i.daily_radiation_msv, 2), 'mSv', 'warning 1.0 / high 2.0 (placeholder)', i.daily_radiation_signal_valid === true);
    html += vital('Career dose', num(out.career_dose.used, 2), 'mSv', 'limit 600.0, alert at 80 %', i.cumulative_dose_measurement_valid === true);
    html += vital('Activity state', esc(i.activity_state || '--'), '', 'drives HR / RR / BP rules', null, true);
    html += vital('Bleeding', esc(i.bleeding_status || '--'), '', 'injury: ' + esc(i.injury_location || '--') + ' / ' + esc(i.injury_type || '--'), null, true);

    $('vitals').innerHTML =
      '<h2>Live inputs and vitals (mocked)</h2><div class="vitals-grid">' + html + '</div>';
  }

  /* ---------------- module cards ---------------- */

  function derivedLine(m) {
    var r = m.result;
    var parts = [];
    if (m.key === 'cardiac') {
      parts.push(['MAP', r.map_mmhg === null ? '--' : num(r.map_mmhg, 1) + ' mmHg']);
      parts.push(['exercise', boolText(r.is_exercise)]);
    } else if (m.key === 'neurocognitive') {
      parts.push(['reaction delay', r.reaction_delay_pct === null ? '--' : num(r.reaction_delay_pct, 1) + ' %']);
      parts.push(['cognitive decline', r.cognitive_decline_points === null ? '--' : num(r.cognitive_decline_points, 1) + ' pts']);
      parts.push(['memory decline', r.memory_decline_points === null ? '--' : num(r.memory_decline_points, 1) + ' pts']);
    } else if (m.key === 'musculoskeletal') {
      parts.push(['grip drop', r.grip_drop_pct === null ? '--' : num(r.grip_drop_pct, 1) + ' %']);
    } else if (m.key === 'radiation') {
      parts.push(['daily flag', boolText(r.high_daily_radiation) + ' high / ' + boolText(r.elevated_daily_radiation) + ' elevated']);
      parts.push(['career limit reached', boolText(r.career_dose_limit_reached)]);
    } else if (m.key === 'trauma') {
      parts.push(['shock index', r.shock_index === null ? '--' : num(r.shock_index, 2)]);
      parts.push(['patterns', 'critical ' + boolText(r.critical_trauma) + ' / significant ' + boolText(r.significant_trauma) + ' / minor ' + boolText(r.minor_trauma)]);
    } else if (m.key === 'respiratory') {
      parts.push(['context', (r.is_rest ? 'REST' : (r.is_sleep ? 'SLEEP' : (r.is_exercise ? 'EXERCISE' : 'UNKNOWN')))]);
    }
    return '<div class="derived">' + parts.map(function (p) {
      return '<span>' + esc(p[0]) + ' <b>' + esc(p[1]) + '</b></span>';
    }).join('') + '</div>';
  }

  function renderModules(out) {
    var html = out.modules.map(function (m) {
      var r = m.result;
      var alerts = r.alerts.length
        ? r.alerts.map(function (a) {
            return '<div class="alert-row">' +
              '<div class="alert-line"><span class="chip alert-' + a.severity + '">S' + a.severity + '</span>' +
                '<span class="code">' + esc(a.code) + '</span></div>' +
              '<div class="alert-msg">' + esc(a.message) + '</div>' +
            '</div>';
          }).join('')
        : '<p class="empty">No alerts from this module.</p>';

      var dx = r.diagnosis_list.length
        ? '<div class="dx-list">' + r.diagnosis_list.map(function (d) {
            return '<span class="dx">' + esc(d) + '</span>';
          }).join('') + '</div>'
        : '';

      return '<article class="module-card">' +
        '<div class="module-head">' +
          '<div><h3>' + esc(m.title) + '</h3><span class="fn">' + esc(m.fn) + '</span></div>' +
          '<span class="src">' + esc(m.source) + '</span>' +
        '</div>' +
        '<div class="score-row">' +
          '<span class="chip">score ' + r.total_score + '</span>' +
          '<span class="chip ' + (r.max_alert_severity >= 3 ? 'alert-3' : (r.max_alert_severity === 2 ? 'alert-2' : (r.max_alert_severity === 1 ? 'alert-1' : 'alert-0'))) + '">max severity ' + r.max_alert_severity + '</span>' +
          (r.assessment_incomplete ? '<span class="chip incomplete">assessment incomplete</span>' : '<span class="chip ok">assessment complete</span>') +
          '<span class="chip">' + r.alerts.length + ' alerts</span>' +
        '</div>' +
        derivedLine(m) +
        dx +
        alerts +
      '</article>';
    }).join('');

    $('modules').innerHTML = html;
  }

  /* ---------------- triage detail ---------------- */

  function renderTriageDetail(out) {
    var t = out.triage;
    var body = TIERS.map(function (tier) {
      var list = t[tier.key];
      var rows = list.length
        ? list.map(function (a) {
            return '<div class="triage-alert">' +
              '<div class="src">' + esc(a.source) + '</div>' +
              '<div class="code">' + esc(a.code) + ' <span class="chip alert-' + a.severity + '">S' + a.severity + '</span></div>' +
              '<div class="msg">' + esc(a.message) + '</div>' +
              '<div class="proto">' + esc(a.management_protocol) + '</div>' +
            '</div>';
          }).join('')
        : '<div class="triage-alert"><div class="src">--</div><div class="code empty">none</div><div class="msg"></div><div class="proto"></div></div>';

      return '<div class="triage-tier">' +
        '<div class="triage-tier-head">' +
          '<span class="dot ' + tier.cls + '" style="background:var(--' + tier.cls + ')"></span>' +
          '<span class="name">Priority ' + tier.n + ' &middot; ' + tier.name + '</span>' +
          '<span class="count">' + list.length + '</span>' +
        '</div>' + rows +
      '</div>';
    }).join('');

    $('triage-detail').innerHTML =
      '<h2>Integrated triage &mdash; every alert, its priority and its management protocol</h2>' +
      '<div class="triage-tiers">' + body + '</div>' +
      '<div class="protocol-row">' + t.management_protocols.map(function (p) {
        return '<span class="proto-chip">' + esc(p) + '</span>';
      }).join('') + '</div>';
  }

  /* ---------------- diagnosis codes ---------------- */

  function renderDiagnoses(out) {
    var groups = out.modules.map(function (m) {
      var list = m.result.diagnosis_list;
      return '<div class="dx-group"><h4>' + esc(m.source) + ' (' + list.length + ')</h4>' +
        (list.length ? list.map(function (d) { return '<span class="dx">' + esc(d) + '</span>'; }).join('') : '<span class="empty">none</span>') +
        '</div>';
    }).join('');

    var merged = '<div class="dx-group merged-group"><h4>Merged by triage (' + out.triage.diagnosis_list.length + ')</h4>' +
      out.triage.diagnosis_list.map(function (d) { return '<span class="dx">' + esc(d) + '</span>'; }).join('') +
      '</div>';

    $('diagnoses').innerHTML =
      '<h2>Diagnosis codes</h2>' +
      '<div class="dx-groups">' + groups + '</div>' +
      '<div class="dx-groups" style="margin-top:14px">' + merged + '</div>';
  }

  /* ---------------- configuration ---------------- */

  function renderConfig(out) {
    var rows = C.config.provenance.map(function (p) {
      var parts = p.key.split('.');
      var group = parts[0], name = parts[1];
      var isSpec = p.source === 'SPEC_CODE';
      var value = isSpec ? p.value : out.config[group][name];
      var cell = isSpec
        ? '<input type="text" value="' + num(value, 2) + '" disabled>'
        : '<input type="number" step="any" data-cfg="' + p.key + '" value="' + num(value, 2) + '">';
      return '<tr>' +
        '<td class="key">' + esc(p.key) + '</td>' +
        '<td>' + cell + '</td>' +
        '<td>' + esc(p.unit) + '</td>' +
        '<td>' + (isSpec ? '<span class="badge-spec">SPEC</span>' : '<span class="badge-ph">PLACEHOLDER</span>') + '</td>' +
        '<td>' + esc(p.note) + '</td>' +
      '</tr>';
    }).join('');

    $('config-panel').innerHTML =
      '<h2>Thresholds &mdash; these are fixed, mission-configurable ones are marked</h2>' +
      '<table class="config-table"><thead><tr>' +
        '<th>Key</th><th>Value</th><th>Unit</th><th>Source</th><th>Note</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="rail-note small" style="margin-top:12px">Fixed clinical cut-offs taken from the specification and not adjustable here: ' +
      'HR 30 / 50 / 100 / 150 bpm, SBP 80 / 90 / 130 / 140 / 180 mmHg, DBP 80 / 90 / 120 mmHg, MAP 60 / 65 mmHg, PR 200 ms, ' +
      'SpO2 88 / 92 / 95 %, EtCO2 35 / 45 / 50 mmHg, respiratory rate 8 / 12 / 20 / 24 /min, pain 5 / 8 of 10, ' +
      'grip loss 15 / 25 %, bone density loss 1.0 / 2.0 % per 30 days (placeholder), Shock Index 0.9 / 1.0.</p>';

    Array.prototype.forEach.call($('config-panel').querySelectorAll('input[data-cfg]'), function (inp) {
      inp.addEventListener('change', function () {
        var key = inp.getAttribute('data-cfg');
        var parts = key.split('.');
        if (!state.overrides[parts[0]]) { state.overrides[parts[0]] = {}; }
        state.overrides[parts[0]][parts[1]] = inp.value;
        render();
      });
    });
  }

  /* ---------------- raw json ---------------- */

  function renderJson(out) {
    var el = $('raw-json');
    if (!state.showJson) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = '<h2>Raw pipeline output</h2><pre class="json">' +
      esc(JSON.stringify(out, null, 2)) + '</pre>';
  }

  /* ---------------- drift ---------------- */

  function seedDrift() {
    var sc = scenario();
    state.driftInputs = {};
    ['heart_rate', 'systolic_bp', 'diastolic_bp', 'spo2', 'resp_rate', 'etco2', 'cabin_co2_mmhg',
      'cabin_co2_1h_avg_mmhg', 'reaction_time_ms'].forEach(function (k) {
      if (typeof sc.inputs[k] === 'number') { state.driftInputs[k] = sc.inputs[k]; }
    });
  }

  function jitter(v, amount, min, max) {
    var next = v + (Math.random() * 2 - 1) * amount;
    return Math.max(min, Math.min(max, Math.round(next * 10) / 10));
  }

  function stepDrift() {
    if (!state.drift) { return; }
    if (!state.driftInputs) { seedDrift(); }
    var d = state.driftInputs;
    if (typeof d.heart_rate === 'number') { d.heart_rate = jitter(d.heart_rate, 2, 35, 200); }
    if (typeof d.systolic_bp === 'number') { d.systolic_bp = jitter(d.systolic_bp, 2, 65, 200); }
    if (typeof d.diastolic_bp === 'number') { d.diastolic_bp = jitter(d.diastolic_bp, 1.5, 35, 130); }
    if (typeof d.spo2 === 'number') { d.spo2 = jitter(d.spo2, 0.6, 70, 100); }
    if (typeof d.resp_rate === 'number') { d.resp_rate = jitter(d.resp_rate, 0.8, 3, 45); }
    if (typeof d.etco2 === 'number') { d.etco2 = jitter(d.etco2, 0.8, 18, 70); }
    if (typeof d.cabin_co2_mmhg === 'number') { d.cabin_co2_mmhg = jitter(d.cabin_co2_mmhg, 0.05, 0.5, 8); }
    if (typeof d.cabin_co2_1h_avg_mmhg === 'number') { d.cabin_co2_1h_avg_mmhg = jitter(d.cabin_co2_1h_avg_mmhg, 0.05, 0.5, 8); }
    if (typeof d.reaction_time_ms === 'number') { d.reaction_time_ms = jitter(d.reaction_time_ms, 8, 150, 900); }
    render();
  }

  /* ---------------- render ---------------- */

  function render() {
    var out = run();
    renderHead();
    renderSummary(out);
    renderVitals(out);
    renderModules(out);
    renderTriageDetail(out);
    renderDiagnoses(out);
    renderConfig(out);
    renderJson(out);
    renderRail();
  }

  /* ---------------- boot ---------------- */

  function pickInitialScenario() {
    var hash = (global.location.hash || '').replace('#', '');
    var search = global.location.search || '';
    var m = /[?&]scenario=([^&]+)/.exec(search);
    var wanted = hash || (m ? decodeURIComponent(m[1]) : '');
    if (wanted && C.scenarios.byId(wanted)) { state.scenarioId = wanted; }
  }

  function boot() {
    pickInitialScenario();

    $('drift-toggle').addEventListener('click', function () {
      state.drift = !state.drift;
      this.setAttribute('aria-pressed', String(state.drift));
      this.textContent = 'Live drift: ' + (state.drift ? 'on' : 'off');
      if (state.drift) { seedDrift(); } else { state.driftInputs = null; }
      render();
    });

    $('json-toggle').addEventListener('click', function () {
      state.showJson = !state.showJson;
      this.setAttribute('aria-pressed', String(state.showJson));
      this.textContent = 'Raw pipeline JSON: ' + (state.showJson ? 'on' : 'off');
      render();
    });

    /* a scenario can also be linked directly: index.html#combined */
    global.addEventListener('hashchange', function () {
      var wanted = (global.location.hash || '').replace('#', '');
      if (wanted && C.scenarios.byId(wanted) && wanted !== state.scenarioId) {
        state.scenarioId = wanted;
        state.driftInputs = null;
        render();
      }
    });

    render();
    global.setInterval(stepDrift, 2500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
