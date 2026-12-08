/* ============================================================
   CardiOrbit - the friendly front end

   Three views:
     entry    crew intake (name, role, baseline)
     app      shell holding two panes: builder and mission
     clinical the original dark dashboard, untouched, behind a link

   The engine is the same one the clinical view uses. Everything here reads
   CardiOrbit.insults.compose() and renders the triage result it gets back.
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit;
  var doc = global.document;

  function $(id) { return doc.getElementById(id); }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmt(v, digits) {
    if (v === null || v === undefined || v === '' || (typeof v === 'number' && !isFinite(v))) { return '\u2014'; }
    if (typeof v !== 'number') { return String(v); }
    var f = Math.pow(10, digits || 0);
    return String(Math.round(v * f) / f);
  }

  var state = {
    route: 'entry',
    profile: null,
    selection: {},
    lastSnap: null,
    lastPrio: null,
    showAllAlerts: false,
    openModule: null
  };

  /* ---------------- storage ---------------- */

  var KEY = 'cardiorbit.crew.v1';

  function save() {
    try {
      global.localStorage.setItem(KEY, JSON.stringify({ profile: state.profile, selection: state.selection }));
    } catch (e) { /* file:// with storage blocked - not important */ }
  }

  function restore() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (!raw) { return false; }
      var d = JSON.parse(raw);
      if (!d || !d.profile) { return false; }
      state.profile = d.profile;
      state.selection = d.selection || {};
      return true;
    } catch (e) { return false; }
  }

  /* ---------------- routing ---------------- */

  function routeTo(name, dir) {
    state.route = name;
    var showApp = (name === 'builder' || name === 'mission');
    var elEntry = $('view-entry');
    var elApp = $('view-app');
    var elClin = $('view-clinical');

    elEntry.hidden = (name !== 'entry');
    elApp.hidden = !showApp;
    elClin.hidden = (name !== 'clinical');

    if (showApp) {
      var pane = (name === 'builder') ? $('pane-builder') : $('pane-mission');
      var other = (name === 'builder') ? $('pane-mission') : $('pane-builder');
      other.hidden = true;
      other.classList.remove('is-active');
      pane.hidden = false;
      pane.classList.remove('is-active');
      pane.classList.add('is-active');
      pane.setAttribute('data-dir', dir || 'right');
    }

    var nav = doc.querySelectorAll('[data-route]');
    Array.prototype.forEach.call(nav, function (b) {
      var on = b.getAttribute('data-route') === name;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
    });

    if (name === 'builder') { renderBuilder(); }
    if (name === 'mission') { renderMission(true); }

    if (global.location.hash !== '#' + name) {
      try { global.history.replaceState(null, '', '#' + name); } catch (e) { global.location.hash = name; }
    }
    global.scrollTo(0, 0);
  }

  function routeFromHash() {
    var h = (global.location.hash || '').replace('#', '');
    if (h === 'builder' || h === 'mission' || h === 'clinical') { return h; }
    if (C.scenarios.byId(h)) { return 'clinical'; }
    return state.profile ? 'mission' : 'entry';
  }

  /* ---------------- entry ---------------- */

  function renderEntry() {
    if (!state.profile) { return; }
    var p = C.insults.normaliseProfile(state.profile);
    $('f-name').value = p.name || '';
    $('f-role').value = p.role;
    $('f-day').value = p.missionDay;
    $('f-hr').value = p.restHr;
    $('f-sbp').value = p.sbp;
    $('f-dbp').value = p.dbp;
    $('f-sleep').value = p.sleepH;
    $('f-ex').value = p.exerciseMin;
    $('f-dose').value = p.priorDose;
    $('f-grip').value = p.gripKg;
  }

  function readEntry() {
    return C.insults.normaliseProfile({
      name: ($('f-name').value || '').trim(),
      role: $('f-role').value,
      missionDay: $('f-day').value,
      restHr: $('f-hr').value,
      sbp: $('f-sbp').value,
      dbp: $('f-dbp').value,
      sleepH: $('f-sleep').value,
      exerciseMin: $('f-ex').value,
      priorDose: $('f-dose').value,
      gripKg: $('f-grip').value
    });
  }

  function startMission(guest) {
    state.profile = guest
      ? C.insults.normaliseProfile({ name: 'Guest astronaut' })
      : readEntry();
    if (guest) { state.selection = { sleep: 1, co2: 1 }; }
    save();
    state.lastSnap = null;
    routeTo('mission', 'right');
  }

  /* ---------------- builder ---------------- */

  function selectionCount() {
    return Object.keys(state.selection).filter(function (k) { return !!state.selection[k]; }).length;
  }

  function renderBuilder() {
    var list = C.insults.list;
    var html = '';
    list.forEach(function (ins) {
      var sev = state.selection[ins.id] || 0;
      html += '<article class="insult' + (sev ? ' is-on' : '') + ' sev-' + sev + '" data-insult="' + ins.id + '" data-sys="' + esc(ins.system || '') + '">' +
        '<header class="ins-head">' +
          '<span class="ins-icon" aria-hidden="true">' + ic(ins.icon) + '</span>' +
          '<div>' +
            '<h3>' + esc(ins.name) + '</h3>' +
            '<p class="ins-blurb">' + esc(ins.blurb) + '</p>' +
          '</div>' +
        '</header>' +
        '<div class="sev-row" role="group" aria-label="' + esc(ins.name) + ' severity">' +
          [1, 2, 3].map(function (n) {
            return '<button type="button" class="sev sev-btn' + (sev === n ? ' is-on' : '') + '"' +
              ' data-insult="' + ins.id + '" data-sev="' + n + '"' +
              ' aria-pressed="' + (sev === n) + '">' + ins.levels[n - 1].label + '</button>';
          }).join('') +
        '</div>' +
        '<p class="ins-text">' + esc(sev ? ins.levels[sev - 1].text : 'Off. Pick how bad it gets.') + '</p>' +
        '<span class="ins-system">' + esc(ins.system) + '</span>' +
      '</article>';
    });
    $('insult-grid').innerHTML = html;

    var n = selectionCount();
    $('builder-count').textContent = n === 0
      ? 'Nothing selected yet: a quiet shift.'
      : (n + (n === 1 ? ' insult selected' : ' insults selected'));

    var presets = '';
    C.insults.PRESETS.forEach(function (pr) {
      presets += '<button type="button" class="chip-btn" data-preset="' + pr.id + '">' + esc(pr.name) + '</button>';
    });
    $('preset-row').innerHTML = presets;

    renderBuilderPreview();
  }

  function setSeverity(id, sev) {
    if (state.selection[id] === sev) { delete state.selection[id]; }
    else { state.selection[id] = sev; }
    save();
    renderBuilder();
  }

  function renderBuilderPreview() {
    var built = C.insults.compose(state.profile, state.selection);
    var t = built.out.triage;
    var i = built.inputs;
    var incomplete = (t.overall_priority === 5 && t.assessment_incomplete === true);
    var cls = incomplete ? 'incomplete' : ('p' + t.overall_priority);
    var word = incomplete ? 'No data' : (t.overall_priority + ' ' + t.overall_color);

    $('builder-preview').innerHTML =
      '<div class="preview-card ' + cls + '">' +
        '<span class="pv-label">Right now</span>' +
        '<strong class="pv-prio">' + esc(word) + '</strong>' +
        '<span class="pv-sub">' + t.alerts.length + ' alerts &middot; ' +
          t.emergency_alerts.length + ' emergency</span>' +
      '</div>' +
      '<div class="preview-vitals">' +
        pv('Heart rate', i.heart_rate, 'bpm', i.hr_signal_valid) +
        pv('Oxygen', i.spo2, '%', i.spo2_signal_valid) +
        pv('Pressure', i.systolic_bp, 'mmHg', i.bp_measurement_valid) +
        pv('Breathing', i.resp_rate, '/min', i.resp_rate_signal_valid) +
        pv('Dose', i.final_daily_radiation_msv, 'mSv', i.daily_radiation_signal_valid) +
      '</div>';

    /* a number the engine has flagged as an invalid signal is shown as
       "no signal", exactly like the mission dashboard does. Otherwise the
       panel would print a reassuring 98% oxygen next to a screen that has
       already decided the oxygen signal is gone. */
    function pv(label, v, unit, validFlag) {
      var bad = (v === null || v === undefined) || validFlag === false;
      return '<div class="pv' + (bad ? ' is-bad' : '') + '"><span>' + label + '</span><b>' +
        (bad ? 'no signal' : fmt(v, unit === 'mSv' ? 2 : 0)) + '</b><i>' + (bad ? '' : unit) + '</i></div>';
    }
  }

  /* ---------------- mission ---------------- */

  var VITALS = [
    { key: 'heart_rate', label: 'Heart rate', unit: 'bpm', icon: 'heart', digits: 0, min: 40, max: 180, valid: 'hr_signal_valid' },
    { key: 'spo2', label: 'Oxygen', unit: '%', icon: 'lungs', digits: 0, min: 80, max: 100, valid: 'spo2_signal_valid' },
    { key: 'systolic_bp', label: 'Pressure', unit: 'mmHg', icon: 'drop', digits: 0, min: 70, max: 190, valid: 'bp_measurement_valid', second: 'diastolic_bp' },
    { key: 'resp_rate', label: 'Breathing', unit: '/min', icon: 'lungs', digits: 0, min: 6, max: 34, valid: 'resp_rate_signal_valid' },
    { key: 'etco2', label: 'EtCO2', unit: 'mmHg', icon: 'cloud', digits: 0, min: 25, max: 55, valid: 'etco2_signal_valid' },
    { key: 'sleep_duration_hours', label: 'Sleep', unit: 'h', icon: 'moon', digits: 1, min: 0, max: 10, valid: null },
    { key: 'final_daily_radiation_msv', label: 'Dose today', unit: 'mSv', icon: 'radiation', digits: 2, min: 0, max: 10, valid: 'daily_radiation_signal_valid' },
    { key: 'grip_strength_kg', label: 'Grip', unit: 'kg', icon: 'bone', digits: 0, min: 20, max: 60, valid: null }
  ];

  var MODULE_ICON = {
    cardiac: 'heart',
    respiratory: 'lungs',
    neurocognitive: 'brain',
    musculoskeletal: 'bone',
    radiation: 'radiation',
    trauma: 'bandage'
  };

  var MODULE_LABEL = {
    cardiac: 'Heart & vessels',
    respiratory: 'Lungs',
    neurocognitive: 'Brain',
    musculoskeletal: 'Bones & muscles',
    radiation: 'Radiation',
    trauma: 'Injury'
  };

  function ic(name, cls) {
    return C.icons && C.icons.svg ? C.icons.svg(name, cls) : '';
  }

  function sevClass(sev) {
    if (sev >= 4) { return 'crit'; }
    if (sev === 3) { return 'high'; }
    if (sev === 2) { return 'mid'; }
    if (sev === 1) { return 'low'; }
    return 'clear';
  }

  function initials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) { return '\u2726'; }
    if (parts.length === 1) { return parts[0].slice(0, 2).toUpperCase(); }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function renderMission(animate) {
    var built = C.insults.compose(state.profile, state.selection);
    var out = built.out;
    var t = out.triage;
    var i = built.inputs;
    var p = built.profile;
    state.builtInputs = i;

    var incomplete = (t.overall_priority === 5 && t.assessment_incomplete === true);
    var prio = t.overall_priority;

    /* ---- hero ---- */
    var headline, sub, cls;
    if (incomplete) {
      cls = 'incomplete';
      headline = 'Assessment incomplete';
      sub = 'Missing sensor data. Nothing abnormal can be ruled out yet.';
    } else if (prio === 1) {
      cls = 'p1';
      headline = 'Emergency';
      sub = 'Needs immediate help.';
    } else if (prio === 2) {
      cls = 'p2';
      headline = 'Urgent';
      sub = 'A clinician is needed now.';
    } else if (prio === 3) {
      cls = 'p3';
      headline = 'Needs a look';
      sub = 'Assess soon, do not ignore it.';
    } else if (prio === 4) {
      cls = 'p4';
      headline = 'Keep watching';
      sub = 'Review and repeat the measurements.';
    } else {
      cls = 'p5';
      headline = 'All clear';
      sub = 'Nothing abnormal found in this assessment.';
    }

    var tierBits = [
      ['p1', 'Emergency', t.emergency_alerts.length],
      ['p2', 'Urgent', t.urgent_medical_alerts.length],
      ['p3', 'Prompt', t.environmental_alerts.length],
      ['p4', 'Monitor', t.monitoring_alerts.length],
      ['p5', 'Info', t.informational_alerts.length]
    ].map(function (x) {
      return '<span class="tier-pill ' + x[0] + (x[2] ? ' has' : '') + '">' +
        '<b>' + x[2] + '</b>' + x[1] + '</span>';
    }).join('');

    $('hero').innerHTML =
      '<div class="hero-main ' + cls + '">' +
        '<div class="hero-badge">' +
          (incomplete ? '<span class="badge-mark">?</span>' : '<span class="badge-mark">' + prio + '</span>') +
          '<span class="badge-word">' + (incomplete ? 'NO DATA' : esc(t.overall_color)) + '</span>' +
        '</div>' +
        '<div class="hero-text">' +
          '<h2 class="hero-headline">' + esc(headline) + '</h2>' +
          '<p class="hero-sub">' + esc(sub) + '</p>' +
          '<div class="tier-row">' + tierBits + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="hero-side">' +
        '<div class="crew-card">' +
          '<span class="avatar">' + esc(initials(p.name)) + '</span>' +
          '<div>' +
            '<strong>' + esc(p.name || 'Guest astronaut') + '</strong>' +
            '<span>' + esc(p.role) + ' &middot; mission day ' + esc(p.missionDay) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="chosen">' + chosenChips(built) + '</div>' +
        '<button type="button" class="btn small" data-route="builder">Change the day</button>' +
      '</div>';

    /* ---- organs ---- */
    var organHtml = '';
    out.modules.forEach(function (m) {
      var res = m.result;
      var alerts = res.alerts || [];
      var maxSev = 0;
      alerts.forEach(function (a) { if ((a.severity || 0) > maxSev) { maxSev = a.severity; } });
      /* the violet "no data" treatment is reserved for a system with nothing
         assessable at all. A system with findings AND some missing inputs keeps
         its finding colour and gets a separate small note instead. */
      var bad = res.assessment_incomplete === true;
      var nothingAssessable = bad && alerts.length === 0;
      var k = nothingAssessable ? 'nodata' : sevClass(maxSev);
      var status;
      if (alerts.length) {
        status = alerts.length + (alerts.length === 1 ? ' finding' : ' findings');
      } else {
        status = bad ? 'No data' : 'Clear';
      }
      var flag = (bad && alerts.length) ? '<span class="organ-flag">some inputs missing</span>' : '';
      var open = state.openModule === m.key;
      var detail = '';
      if (open) {
        if (!alerts.length) {
          detail = '<p class="organ-empty">No finding in this system.</p>';
        } else {
          detail = '<ul class="organ-alerts">' + alerts.map(function (a) {
            return '<li><span class="dot sev-' + (a.severity || 0) + '"></span>' +
              '<span>' + esc(a.message || a.code) + '</span></li>';
          }).join('') + '</ul>';
        }
      }
      organHtml += '<button type="button" class="organ ' + k + (open ? ' is-open' : '') + '" data-module="' + m.key + '">' +
        '<span class="organ-top">' +
          '<span class="organ-icon">' + ic(MODULE_ICON[m.key]) + '</span>' +
          '<span class="organ-name">' + esc(MODULE_LABEL[m.key] || m.title) + '</span>' +
        '</span>' +
        '<span class="organ-status">' + esc(status) + '</span>' +
        flag +
        (open ? '<span class="organ-detail">' + detail + '</span>' : '') +
      '</button>';
    });
    $('organ-grid').innerHTML = organHtml;

    /* ---- vitals ---- */
    var vitalHtml = '';
    VITALS.forEach(function (v) {
      var valid = v.valid ? (i[v.valid] !== false) : true;
      var value = i[v.key];
      if (value === null || value === undefined) { valid = false; }
      var pos = 0;
      if (valid) {
        pos = Math.max(0, Math.min(100, ((value - v.min) / (v.max - v.min)) * 100));
      }
      var shown = valid
        ? (v.key === 'systolic_bp'
            ? fmt(value, 0) + '/' + fmt(i[v.second], 0)
            : fmt(value, v.digits))
        : 'no signal';
      vitalHtml += '<div class="vtile ' + (valid ? '' : 'is-nodata') + '" data-vital="' + v.key + '">' +
        '<span class="v-icon">' + ic(v.icon) + '</span>' +
        '<span class="v-label">' + esc(v.label) + '</span>' +
        '<span class="v-value"><b data-num="' + v.key + '" data-digits="' + v.digits + '">' + esc(shown) + '</b>' +
          (valid && v.key !== 'systolic_bp' ? '<i>' + esc(v.unit) + '</i>' : '') + '</span>' +
        '<span class="v-track"><span class="v-fill" data-pos="' + pos + '"></span></span>' +
      '</div>';
    });
    $('vitals-strip').innerHTML = vitalHtml;

    /* ---- protocols + alerts ---- */
    var protocols = (t.management_protocols || []).slice();

    /* group the alerts by the protocol they triggered, then order each group
       by priority and then severity so the top line is the most urgent
       thing the engine found */
    var byProtocol = {};
    (t.alerts || []).forEach(function (a) {
      var key = a.management_protocol;
      if (!key) { return; }
      if (!byProtocol[key]) { byProtocol[key] = []; }
      byProtocol[key].push(a);
    });
    Object.keys(byProtocol).forEach(function (k) {
      byProtocol[k].sort(function (a, b) {
        if (a.priority !== b.priority) { return a.priority - b.priority; }
        return (b.severity || 0) - (a.severity || 0);
      });
    });

    /* most urgent protocol first, then the busiest one */
    protocols.sort(function (a, b) {
      var la = byProtocol[a] || [];
      var lb = byProtocol[b] || [];
      var pa = la.length ? la[0].priority : 9;
      var pb = lb.length ? lb[0].priority : 9;
      if (pa !== pb) { return pa - pb; }
      return lb.length - la.length;
    });

    /* Steps are branched. The survey lines render once at the top of the
       panel; inside each protocol, only the branches whose alert codes fired
       render, then the closing lines that apply in every case. */
    var data = (C.protocolSteps || {});
    var frame = data.frame || null;
    var protoSteps = data.protocols || {};
    var escalation = data.escalation || {};

    function branchFires(branch, alert) {
      var n;
      if (branch.codes) {
        for (n = 0; n < branch.codes.length; n++) {
          if (branch.codes[n] === alert.code) { return true; }
        }
      }
      if (branch.codeContains) {
        for (n = 0; n < branch.codeContains.length; n++) {
          if ((alert.code || '').indexOf(branch.codeContains[n]) !== -1) { return true; }
        }
      }
      return false;
    }

    /* first branch listed wins a code, so a code is never shown twice */
    function firedBranches(name, list) {
      var spec = protoSteps[name];
      if (!spec || !spec.branches) { return []; }
      var claimed = {};
      var out = [];
      spec.branches.forEach(function (b) {
        var hits = [];
        list.forEach(function (a, idx) {
          if (claimed[idx]) { return; }
          if (branchFires(b, a)) { claimed[idx] = true; hits.push(a); }
        });
        if (hits.length) { out.push({ branch: b, hits: hits }); }
      });
      return out;
    }

    function stepList(lines) {
      return '<ol>' + lines.map(function (st) { return '<li>' + esc(st) + '</li>'; }).join('') + '</ol>';
    }

    /* the branch labels are written to follow "If", so this is only the prefix */
    function ifPhrase(label) {
      return 'If ' + label + ':';
    }

    var frameHtml = (frame && frame.lines && frame.lines.length)
      ? '<div class="proto-block proto-shared">' +
          '<div class="proto-head">' +
            '<span class="proto-name">' + esc(frame.title || 'Shared first steps') + '</span>' +
            '<span class="proto-count">' + frame.lines.length + ' steps</span>' +
          '</div>' +
          '<div class="proto-steps">' + stepList(frame.lines) + '</div>' +
          (frame.appliesLine ? '<div class="proto-applies">' + esc(frame.appliesLine) + '</div>' : '') +
        '</div>'
      : '';

    $('protocols-card').innerHTML =
      '<h3>What to do</h3>' +
      (protocols.length
        ? frameHtml + protocols.map(function (name) {
            var list = byProtocol[name] || [];
            var open = state.protoOpen && state.protoOpen[name];
            var shown = open ? list : list.slice(0, 3);
            var spec = protoSteps[name] || {};
            var fired = firedBranches(name, list);

            var head = '<div class="proto-head">' +
              '<span class="proto-name">' + esc(prettyProtocol(name)) + '</span>' +
              '<span class="proto-count">' + list.length + (list.length === 1 ? ' alert' : ' alerts') + '</span>' +
              '</div>';

            var branchHtml = fired.length
              ? '<div class="proto-steps"><div class="proto-steps-label">Steps supplied for this protocol</div>' +
                  fired.map(function (f) {
                    return '<div class="proto-branch">' +
                      '<div class="proto-branch-label">' + esc(ifPhrase(f.branch.label)) + '</div>' +
                      stepList(f.branch.lines) +
                      '<div class="proto-branch-codes">Fired: ' +
                        f.hits.map(function (a) { return esc(a.code); }).join(', ') +
                      '</div>' +
                    '</div>';
                  }).join('') +
                '</div>'
              : '';

            var alerts = list.length
              ? '<ul class="proto-alerts">' + shown.map(function (a) {
                  return '<li class="prio-' + a.priority + '">' +
                    '<span class="dot sev-' + (a.severity || 0) + '"></span>' +
                    '<span class="alert-msg">' + esc(a.message || a.code) + '</span>' +
                    '<span class="alert-tag">' + esc(a.source) + ' &middot; ' + esc(a.code) + '</span>' +
                    '</li>';
                }).join('') + '</ul>' +
                (list.length > 3
                  ? '<button type="button" class="link-btn" data-proto-more="' + esc(name) + '">' +
                    (open ? 'Show fewer' : 'Show all ' + list.length) + '</button>'
                  : '')
              : '<p class="muted">No alert carries this protocol.</p>';

            var closing = (spec.escalation && escalation[spec.escalation]) ? escalation[spec.escalation] : [];
            var closingHtml = closing.length
              ? '<div class="proto-closing"><div class="proto-steps-label">In every case</div>' +
                stepList(closing) + '</div>'
              : '';

            return '<div class="proto-block">' + head + branchHtml + alerts + closingHtml + '</div>';
          }).join('')
        : '<p class="muted">No management protocol. Nothing to act on.</p>');

    var alerts = (t.alerts || []).slice().sort(function (a, b) {
      if (a.priority !== b.priority) { return a.priority - b.priority; }
      return (b.severity || 0) - (a.severity || 0);
    });
    var shownAlerts = state.showAllAlerts ? alerts : alerts.slice(0, 6);
    $('alerts-card').innerHTML =
      '<h3>What the engine found <span class="count">' + alerts.length + '</span></h3>' +
      (alerts.length
        ? '<ul class="alert-list">' + shownAlerts.map(function (a) {
            return '<li class="prio-' + a.priority + '">' +
              '<span class="dot sev-' + (a.severity || 0) + '"></span>' +
              '<span class="alert-msg">' + esc(a.message || a.code) + '</span>' +
              '<span class="alert-src">' + esc(a.source) + '</span></li>';
          }).join('') + '</ul>' +
          (alerts.length > 6
            ? '<button type="button" class="link-btn" id="alerts-more">' +
              (state.showAllAlerts ? 'Show fewer' : 'Show all ' + alerts.length) + '</button>'
            : '')
        : '<p class="muted">No alerts at all. That is the quiet shift.</p>');

    /* ---- animate the numbers and bars ---- */
    animateValues(animate);
    state.lastSnap = snapshot(i);
    state.lastPrio = prio;

    var more = $('alerts-more');
    if (more) { more.addEventListener('click', function () { state.showAllAlerts = !state.showAllAlerts; renderMission(false); }); }

    Array.prototype.forEach.call(doc.querySelectorAll('[data-proto-more]'), function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.getAttribute('data-proto-more');
        state.protoOpen = state.protoOpen || {};
        state.protoOpen[name] = !state.protoOpen[name];
        renderMission(false);
      });
    });
  }

  function chosenChips(built) {
    if (!built.active.length) {
      return '<span class="chosen-none">A quiet shift: nothing thrown at this crew member.</span>';
    }
    return built.active.map(function (a) {
      return '<span class="chosen-chip sev-' + a.severity + '">' + ic(a.insult.icon) + ' ' +
        esc(a.insult.name) + ' <b>' + esc(a.insult.levels[a.severity - 1].label) + '</b></span>';
    }).join('');
  }

  /* protocol names are upper-case identifiers; keep the acronyms upper case and
     leave the joining words lower case, so it reads "Cabin CO2 Safety" and
     "Cognitive and Fatigue Monitoring" rather than "Cabin Co2 Safety" */
  function prettyProtocol(p) {
    var small = { and: 1, or: 1, of: 1, the: 1, to: 1, in: 1 };
    var acronym = { co2: 'CO2', ecg: 'ECG', msk: 'MSK', bmd: 'BMD' };
    var words = p.replace(/_/g, ' ').replace(/\bPROTOCOL\b/, '').trim().toLowerCase().split(/\s+/);
    return words.map(function (w, i) {
      if (acronym[w]) { return acronym[w]; }
      if (i > 0 && small[w]) { return w; }
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
  }

  function snapshot(i) {
    var s = {};
    VITALS.forEach(function (v) {
      if (typeof i[v.key] === 'number') { s[v.key] = i[v.key]; }
    });
    return s;
  }

  function animateValues(animate) {
    var prev = state.lastSnap || {};
    Array.prototype.forEach.call(doc.querySelectorAll('[data-num]'), function (el) {
      var key = el.getAttribute('data-num');
      var digits = Number(el.getAttribute('data-digits') || 0);
      if (key === 'systolic_bp') { return; }
      var tile = el.closest ? el.closest('.vtile') : null;
      if (tile && tile.classList.contains('is-nodata')) { return; }
      var to = null;
      var built = state.builtInputs || null;
      to = built ? built[key] : null;
      if (typeof to !== 'number') { return; }
      var from = prev[key];
      if (!animate || typeof from !== 'number' || Math.abs(from - to) < 1e-9) { return; }
      var start = null;
      var dur = 520;
      function step(ts) {
        if (start === null) { start = ts; }
        var pr = Math.min(1, (ts - start) / dur);
        var e = 1 - Math.pow(1 - pr, 3);
        el.textContent = fmt(from + (to - from) * e, digits);
        if (pr < 1) { global.requestAnimationFrame(step); }
      }
      global.requestAnimationFrame(step);
    });

    Array.prototype.forEach.call(doc.querySelectorAll('.v-fill'), function (el) {
      var pos = Number(el.getAttribute('data-pos') || 0);
      el.style.width = '0%';
      global.requestAnimationFrame(function () {
        global.requestAnimationFrame(function () { el.style.width = pos + '%'; });
      });
    });
  }

  /* ---------------- wiring ---------------- */

  /* the engine answers instantly, so the waiting state is a short beat that
     shows which systems are being read rather than a fake progress bar */
  function runWithWaiting(done) {
    var box = $('waiting');
    var stepEl = $('waiting-step');
    if (!box) { done(); return; }
    var steps = ['Reading the six organ systems', 'Applying the triage rules',
                 'Grouping alerts by priority'];
    var i = 0;
    if (stepEl) { stepEl.textContent = steps[0]; }
    box.hidden = false;
    var timer = setInterval(function () {
      i = (i + 1) % steps.length;
      if (stepEl) { stepEl.textContent = steps[i]; }
    }, 360);
    setTimeout(function () {
      clearInterval(timer);
      box.hidden = true;
      done();
    }, 1150);
  }

  function bind() {
    $('entry-form').addEventListener('submit', function (e) {
      e.preventDefault();
      startMission(false);
    });
    $('f-guest').addEventListener('click', function () { startMission(true); });

    doc.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) { return; }
      var routeBtn = t.closest('[data-route]');
      if (routeBtn) {
        e.preventDefault();
        var target = routeBtn.getAttribute('data-route');
        if (routeBtn.hasAttribute('data-assess')) {
          runWithWaiting(function () { routeTo(target, 'right'); });
        } else {
          routeTo(target, 'right');
        }
        return;
      }
      var sevBtn = t.closest('.sev-btn');
      if (sevBtn) {
        setSeverity(sevBtn.getAttribute('data-insult'), Number(sevBtn.getAttribute('data-sev')));
        return;
      }
      var presetBtn = t.closest('[data-preset]');
      if (presetBtn) {
        var id = presetBtn.getAttribute('data-preset');
        C.insults.PRESETS.forEach(function (pr) {
          if (pr.id === id) { state.selection = JSON.parse(JSON.stringify(pr.selection)); }
        });
        save();
        renderBuilder();
        return;
      }
      var organ = t.closest('[data-module]');
      if (organ) {
        var key = organ.getAttribute('data-module');
        state.openModule = (state.openModule === key) ? null : key;
        renderMission(false);
        return;
      }
    });

    $('randomise').addEventListener('click', function () {
      var sel = {};
      C.insults.list.forEach(function (ins) {
        if (Math.random() < 0.35) { sel[ins.id] = 1 + Math.floor(Math.random() * 3); }
      });
      state.selection = sel;
      save();
      renderBuilder();
    });

    $('clear-all').addEventListener('click', function () {
      state.selection = {};
      save();
      renderBuilder();
    });

    var back = $('back-to-mission');
    if (back) { back.addEventListener('click', function () { routeTo('mission', 'left'); }); }

    global.addEventListener('hashchange', function () {
      var r = routeFromHash();
      if (r !== state.route) { routeTo(r, 'right'); }
    });
  }

  function fillStaticIcons() {
    Array.prototype.forEach.call(doc.querySelectorAll('[data-icon]'), function (el) {
      if (!el.firstChild) { el.innerHTML = ic(el.getAttribute('data-icon')); }
    });
  }

  function boot() {
    fillStaticIcons();
    var had = restore();
    if (had) { renderEntry(); }
    bind();
    var r = routeFromHash();
    routeTo(r, 'left');
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
