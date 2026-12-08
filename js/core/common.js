/* ============================================================
   CardiOrbit - shared functions
   Port of "common function for all systems.txt" (ADD_DIAGNOSIS / ADD_ALERT).

   Loaded as a classic script tag (not an ES module) so the whole site runs
   from file:// with no server and no build step.
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit = global.CardiOrbit || {};

  /* ---------- small predicates (pseudocode IS NULL / IS TRUE / ...) ---------- */
  function isNull(v) { return v === null || v === undefined; }
  function isTrue(v) { return v === true; }
  function isFalse(v) { return v === false; }
  function isBool(v) { return v === true || v === false; }
  function isNumber(v) { return typeof v === 'number' && isFinite(v); }
  function isInteger(v) { return isNumber(v) && Math.floor(v) === v; }
  function isOneOf(v, list) { return list.indexOf(v) !== -1; }

  /* ---------- result object, as defined in every module ---------- */
  function newResult() {
    return {
      diagnosis_list: [],
      alerts: [],
      total_score: 0,
      max_alert_severity: 0,
      assessment_incomplete: false
    };
  }

  /* FUNCTION ADD_DIAGNOSIS(result, code)
     adds a diagnosis code only if it does not already exist */
  function addDiagnosis(result, code) {
    if (result.diagnosis_list.indexOf(code) === -1) {
      result.diagnosis_list.push(code);
    }
  }

  /* FUNCTION ADD_ALERT(result, code, severity, message)
     adds an alert only if no alert with the same code already exists,
     then updates total_score and max_alert_severity */
  function addAlert(result, code, severity, message) {
    for (var i = 0; i < result.alerts.length; i++) {
      if (result.alerts[i].code === code) { return; }
    }
    result.alerts.push({ code: code, severity: severity, message: message });
    result.total_score = result.total_score + severity;
    if (severity > result.max_alert_severity) {
      result.max_alert_severity = severity;
    }
  }

  /* ---------- shared enums (Enums sheet of the catalogue) ---------- */
  var ACTIVITY_STATES = ['REST', 'SLEEP', 'EXERCISE', 'UNKNOWN'];
  var ECG_RHYTHMS = [
    'VENTRICULAR_FIBRILLATION', 'PULSELESS_VENTRICULAR_TACHYCARDIA',
    'TORSADES_DE_POINTES', 'ASYSTOLE', 'VENTRICULAR_TACHYCARDIA',
    'AV_BLOCK_3', 'AV_BLOCK_2_MOBITZ_2', 'ATRIAL_FIBRILLATION',
    'ATRIAL_FLUTTER', 'SVT', 'AV_BLOCK_2_MOBITZ_1', 'FREQUENT_PVC',
    'AV_BLOCK_1', 'PVC', 'PAC', 'BUNDLE_BRANCH_BLOCK',
    'NOISE_ARTIFACT', 'LEAD_OFF', 'UNCLASSIFIED', 'NORMAL_SINUS_RHYTHM'
  ];
  var AVPU_STATES = ['ALERT', 'VOICE', 'PAIN', 'UNRESPONSIVE'];
  var BLEEDING_STATES = ['NONE', 'MINOR', 'CONTROLLED', 'UNCONTROLLED'];
  var INJURY_LOCATIONS = ['HEAD', 'NECK', 'CHEST', 'ABDOMEN', 'BACK', 'LIMB', 'EYE', 'OTHER', 'UNKNOWN'];
  var INJURY_TYPES = ['BLUNT_TRAUMA', 'LACERATION', 'PENETRATING', 'BURN_THERMAL',
    'CHEMICAL_EXPOSURE', 'EYE_FOREIGN_BODY', 'ELECTRICAL', 'OTHER'];

  C.common = {
    isNull: isNull,
    isTrue: isTrue,
    isFalse: isFalse,
    isBool: isBool,
    isNumber: isNumber,
    isInteger: isInteger,
    isOneOf: isOneOf,
    newResult: newResult,
    addDiagnosis: addDiagnosis,
    addAlert: addAlert,
    ACTIVITY_STATES: ACTIVITY_STATES,
    ECG_RHYTHMS: ECG_RHYTHMS,
    AVPU_STATES: AVPU_STATES,
    BLEEDING_STATES: BLEEDING_STATES,
    INJURY_LOCATIONS: INJURY_LOCATIONS,
    INJURY_TYPES: INJURY_TYPES
  };
})(window);
