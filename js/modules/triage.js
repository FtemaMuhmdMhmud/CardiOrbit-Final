/* ============================================================
   Module 6 - INTEGRATED TRIAGE & MANAGEMENT
   Port of "6th-triage & management.txt"

   This is the module that was missing its caller: it takes the six module
   results, merges their diagnoses and alerts, maps every alert to a
   priority (1-5), a colour and a management protocol, and returns the
   overall triage status. orchestrator.js runs the six modules in order and
   hands their results to assessTriage().
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit = global.CardiOrbit || {};
  var common = C.common;

  /* ---- 3. FUNCTION GET_PRIORITY_COLOR(priority) ---- */
  function getPriorityColor(priority) {
    if (priority === 1) { return 'RED'; }
    if (priority === 2) { return 'ORANGE'; }
    if (priority === 3) { return 'YELLOW'; }
    if (priority === 4) { return 'BLUE'; }
    return 'GREY';
  }

  /* ---- 4. FUNCTION GET_ALERT_PRIORITY(source, code, severity) ---- */
  function getAlertPriority(source, code, severity) {
    /* 40. Priority 1: Emergency */
    if (common.isOneOf(code, [
      'UNRESPONSIVE',
      'RESPONDS_TO_PAIN_ONLY',

      'RESPIRATION_NOT_DETECTED',
      'CRITICAL_HYPOXEMIA',
      'SEVERELY_LOW_RESP_RATE',

      'CRITICALLY_LOW_HR',
      'CRITICALLY_LOW_BP',
      'LIFE_THREATENING_RHYTHM',
      'VENTRICULAR_TACHYCARDIA',
      'HIGH_GRADE_AV_BLOCK',
      'ST_SEGMENT_ABNORMALITY',
      'CHEST_PAIN',
      'SYNCOPE',

      'UNCONTROLLED_BLEEDING',
      'HIGH_SHOCK_INDEX',
      'PENETRATING_INJURY_HIGH_RISK_LOCATION',

      'HIGH_CABIN_CO2_LEVEL'
    ])) {
      return 1;
    }

    /* 41. Priority 2: Urgent assessment */
    if (source === 'RADIATION' && code === 'HIGH_DAILY_RADIATION_EXPOSURE') { return 2; }
    if (source === 'RESPIRATORY' && code === 'CABIN_CO2_WARNING') { return 2; }
    /* the two rows that stood here named codes nothing emits; the AVPU codes
       they stood for are already priority 1 above */
    if (severity >= 3) { return 2; }

    /* 42. Priority 3: Prompt assessment / environmental risk */
    if (source === 'RADIATION' && code === 'ELEVATED_DAILY_RADIATION_EXPOSURE') { return 3; }
    if (source === 'RADIATION' && code === 'CAREER_EFFECTIVE_DOSE_LIMIT_REACHED') { return 3; }
    if (source === 'RADIATION' && code === 'CABIN_CO2_ABOVE_TARGET') { return 3; }
    if (source === 'RESPIRATORY' && common.isOneOf(code, [
      'HIGH_ETCO2',
      'LOW_SPO2',
      'HYPOXEMIA_WITH_TACHYPNEA',
      'LOW_RESP_RATE_DURING_EXERCISE'
    ])) {
      return 3;
    }
    if (severity >= 2) { return 3; }

    /* 43. Priority 4: Monitoring / review */
    if (severity >= 1) { return 4; }

    /* 44. Priority 5: Informational / data quality */
    return 5;
  }

  /* ---- 5. FUNCTION GET_MANAGEMENT_PROTOCOL(source, code) ---- */
  function getManagementProtocol(source, code) {
    /* 50. Cardiac protocol */
    if (source === 'CARDIAC' && common.isOneOf(code, [
      'CRITICALLY_LOW_HR',
      'VERY_HIGH_RESTING_HR',
      'CRITICALLY_LOW_BP',
      'LOW_BP',
      'LIFE_THREATENING_RHYTHM',
      'VENTRICULAR_TACHYCARDIA',
      'HIGH_GRADE_AV_BLOCK',
      'SIGNIFICANT_ARRHYTHMIA',
      'ST_SEGMENT_ABNORMALITY',
      'CHEST_PAIN',
      'SYNCOPE'
    ])) {
      return 'CARDIAC_ASSESSMENT_PROTOCOL';
    }

    if (source === 'CARDIAC' && common.isOneOf(code, [
      'HIGH_BP_READING',
      'ELEVATED_BP_READING',
      'LOW_RESTING_HR',
      'HIGH_RESTING_HR',
      'VERY_LOW_HR_DURING_SLEEP',
      'OTHER_ECG_ABNORMALITY',
      'PROLONGED_PR_INTERVAL',
      'DYSPNEA',
      'PRESYNCOPE'
    ])) {
      return 'CARDIAC_MONITORING_PROTOCOL';
    }

    /* 51. Respiratory protocol */
    if (source === 'RESPIRATORY' && common.isOneOf(code, [
      'CRITICAL_HYPOXEMIA',
      'RESPIRATION_NOT_DETECTED',
      'SEVERELY_LOW_RESP_RATE',
      'HIGH_ETCO2',
      'ELEVATED_ETCO2',
      'LOW_SPO2',
      'HYPOXEMIA_WITH_TACHYPNEA',
      'POSSIBLE_HYPOVENTILATION',
      'POSSIBLE_HYPERVENTILATION',
      'ABNORMAL_RESTING_RESP_RATE',
      'LOW_SLEEP_RESP_RATE',
      'POSSIBLY_LOW_SLEEP_RESP_RATE',
      'LOW_RESP_RATE_DURING_EXERCISE',
      'LOW_ETCO2',
      'MILDLY_REDUCED_SPO2'
    ])) {
      return 'RESPIRATORY_ASSESSMENT_PROTOCOL';
    }

    if (source === 'RESPIRATORY' && common.isOneOf(code, [
      'CABIN_CO2_WARNING',
      'CABIN_CO2_UNAVAILABLE',
      'CABIN_CO2_INVALID',
      'CABIN_CO2_THRESHOLD_UNCONFIGURED'
    ])) {
      return 'CABIN_CO2_SAFETY_PROTOCOL';
    }

    /* 52. Trauma / bleeding / shock protocol */
    if (source === 'TRAUMA' && common.isOneOf(code, [
      'UNCONTROLLED_BLEEDING',
      'HIGH_SHOCK_INDEX',
      'PENETRATING_INJURY_HIGH_RISK_LOCATION'
    ])) {
      return 'TRAUMA_EMERGENCY_PROTOCOL';
    }

    if (source === 'TRAUMA' && common.isOneOf(code, [
      'ELEVATED_SHOCK_INDEX',
      'BLEEDING_REQUIRES_MONITORING',
      'MINOR_BLEEDING',
      'SUSPECTED_FRACTURE',
      'HEAD_TRAUMA',
      'CHEST_INJURY',
      'CRITICAL_REGION_INJURY',
      'EYE_INJURY',
      'THERMAL_BURN',
      'CHEMICAL_INJURY_OR_EXPOSURE',
      'ELECTRICAL_INJURY',
      'SEVERE_PAIN',
      'MODERATE_PAIN'
    ])) {
      return 'TRAUMA_ASSESSMENT_PROTOCOL';
    }

    /* 53. Neurological protocol
       The consciousness rows carry the AVPU answers the neurocognitive module
       actually emits. The specification named ALTERED_CONSCIOUSNESS,
       ELEVATED_ICP_INDICATORS and HIGH_ICP_OR_SEVERE_SANS_RISK here, and
       nothing in the module could produce them, so "responds to pain only"
       (priority 1) fell through to general review. Fixed in README. */
    if (source === 'NEUROCOGNITIVE' && common.isOneOf(code, [
      'UNRESPONSIVE',
      'RESPONDS_TO_PAIN_ONLY'
    ])) {
      return 'NEUROLOGICAL_EMERGENCY_PROTOCOL';
    }

    if (source === 'NEUROCOGNITIVE' && common.isOneOf(code, [
      'RESPONDS_TO_VOICE'
    ])) {
      return 'NEUROLOGICAL_ASSESSMENT_PROTOCOL';
    }

    /* Cognitive slowing is emitted by the neurocognitive module alongside the
       accuracy decline it comes from, on the same band, so this protocol is
       reachable. The two fatigue grades the specification named here
       (CRITICAL_FATIGUE, MODERATE_FATIGUE) were removed at the author's
       decision: the module has no fatigue grade to read, only sleep duration
       and PVT lapses, and grading fatigue from either would have meant
       inventing a cut-off. Sleep and vigilance stay observations. */
    if (source === 'NEUROCOGNITIVE' && common.isOneOf(code, [
      'SEVERE_COGNITIVE_SLOWING',
      'MODERATE_COGNITIVE_SLOWING'
    ])) {
      return 'COGNITIVE_AND_FATIGUE_MONITORING_PROTOCOL';
    }

    /* 54. Musculoskeletal protocol */
    if (source === 'MUSCULOSKELETAL' && common.isOneOf(code, [
      'SEVERE_MSK_PAIN',
      'MODERATE_MSK_PAIN',
      'HIGH_GRIP_STRENGTH_DECLINE',
      'MODERATE_GRIP_STRENGTH_DECLINE',
      'HIGH_BONE_DENSITY_DECLINE',
      'MODERATE_BONE_DENSITY_DECLINE',
      'JOINT_SWELLING'
    ])) {
      return 'MUSCULOSKELETAL_ASSESSMENT_PROTOCOL';
    }

    /* 55. Radiation protocol */
    if (source === 'RADIATION' && common.isOneOf(code, [
      'HIGH_DAILY_RADIATION_EXPOSURE',
      'ELEVATED_DAILY_RADIATION_EXPOSURE',
      'CAREER_EFFECTIVE_DOSE_LIMIT_REACHED',
      'CAREER_EFFECTIVE_DOSE_APPROACHING_LIMIT',
      'SYMPTOMS_REQUIRE_MEDICAL_ASSESSMENT'
    ])) {
      return 'RADIATION_PROTECTION_PROTOCOL';
    }

    if (source === 'RADIATION' && common.isOneOf(code, ['HIGH_CABIN_CO2_LEVEL', 'CABIN_CO2_ABOVE_TARGET'])) {
      return 'CABIN_ENVIRONMENTAL_SAFETY_PROTOCOL';
    }

    /* 56. Data quality protocol */
    if (code.indexOf('UNAVAILABLE') !== -1 || code.indexOf('INVALID') !== -1 ||
        code.indexOf('UNKNOWN') !== -1 || code.indexOf('UNCONFIGURED') !== -1 ||
        code.indexOf('INCOMPLETE') !== -1) {
      return 'DATA_QUALITY_PROTOCOL';
    }

    /* 57. General fallback */
    return 'GENERAL_MEDICAL_REVIEW_PROTOCOL';
  }

  /* ---- 6-11. Integrated triage ---- */
  function assessTriage(moduleResults) {
    var triage_result = {
      diagnosis_list: [],
      alerts: [],
      emergency_alerts: [],
      urgent_medical_alerts: [],
      environmental_alerts: [],
      monitoring_alerts: [],
      informational_alerts: [],
      management_protocols: [],
      assessment_incomplete: false,
      overall_priority: 5,
      overall_color: 'GREY'
    };

    /* FUNCTION ADD_TRIAGE_ALERT (source, code, severity, message)
       one alert per (source, code) pair - the same code from a different
       module is a different alert */
    function addTriageAlert(source, code, severity, message) {
      for (var i = 0; i < triage_result.alerts.length; i++) {
        if (triage_result.alerts[i].source === source && triage_result.alerts[i].code === code) { return; }
      }

      var priority = getAlertPriority(source, code, severity);
      var color = getPriorityColor(priority);
      var protocol = getManagementProtocol(source, code);

      var triage_alert = {
        source: source,
        code: code,
        severity: severity,
        priority: priority,
        display_color: color,
        message: message,
        management_protocol: protocol
      };
      triage_result.alerts.push(triage_alert);

      if (triage_result.management_protocols.indexOf(protocol) === -1) {
        triage_result.management_protocols.push(protocol);
      }

      if (priority === 1) {
        triage_result.emergency_alerts.push(triage_alert);
      } else if (priority === 2) {
        triage_result.urgent_medical_alerts.push(triage_alert);
      } else if (priority === 3) {
        triage_result.environmental_alerts.push(triage_alert);
      } else if (priority === 4) {
        triage_result.monitoring_alerts.push(triage_alert);
      } else {
        triage_result.informational_alerts.push(triage_alert);
      }
    }

    /* FUNCTION MERGE_MODULE_RESULT (source, module_result) */
    function mergeModuleResult(source, module_result) {
      if (module_result === null || module_result === undefined) {
        triage_result.assessment_incomplete = true;
        addTriageAlert(source, 'MODULE_RESULT_UNAVAILABLE', 0, 'Module result is unavailable; its status cannot be assumed normal.');
        return;
      }

      /* merge diagnoses without duplicates */
      for (var i = 0; i < module_result.diagnosis_list.length; i++) {
        var diagnosis = module_result.diagnosis_list[i];
        if (triage_result.diagnosis_list.indexOf(diagnosis) === -1) {
          triage_result.diagnosis_list.push(diagnosis);
        }
      }

      /* preserve incomplete-assessment status */
      if (module_result.assessment_incomplete === true) {
        triage_result.assessment_incomplete = true;
      }

      /* merge structured alerts */
      for (var j = 0; j < module_result.alerts.length; j++) {
        var alert = module_result.alerts[j];
        addTriageAlert(source, alert.code, alert.severity, alert.message);
      }
    }

    /* ---- 8. MERGE ALL SIX MODULES (spec order) ---- */
    mergeModuleResult('CARDIAC', moduleResults.cardiac);
    mergeModuleResult('RESPIRATORY', moduleResults.respiratory);
    mergeModuleResult('NEUROCOGNITIVE', moduleResults.neurocognitive);
    mergeModuleResult('MUSCULOSKELETAL', moduleResults.musculoskeletal);
    mergeModuleResult('RADIATION', moduleResults.radiation);
    mergeModuleResult('TRAUMA', moduleResults.trauma);

    /* ---- 9. DETERMINE OVERALL PRIORITY ---- */
    if (triage_result.emergency_alerts.length > 0) {
      triage_result.overall_priority = 1;
    } else if (triage_result.urgent_medical_alerts.length > 0) {
      triage_result.overall_priority = 2;
    } else if (triage_result.environmental_alerts.length > 0) {
      triage_result.overall_priority = 3;
    } else if (triage_result.monitoring_alerts.length > 0) {
      triage_result.overall_priority = 4;
    } else {
      triage_result.overall_priority = 5;
    }

    triage_result.overall_color = getPriorityColor(triage_result.overall_priority);

    /* ---- 10. FINAL TRIAGE STATUS ---- */
    if (triage_result.assessment_incomplete === true) {
      if (triage_result.diagnosis_list.indexOf('INTEGRATED_ASSESSMENT_INCOMPLETE') === -1) {
        triage_result.diagnosis_list.push('INTEGRATED_ASSESSMENT_INCOMPLETE');
      }
      addTriageAlert('INTEGRATED_TRIAGE', 'INTEGRATED_ASSESSMENT_INCOMPLETE', 0, 'One or more module assessments are incomplete. Missing data must not be interpreted as normal.');
    }

    /* ---- 11. RETURN ---- */
    return triage_result;
  }

  C.triage = {
    assess: assessTriage,
    getPriorityColor: getPriorityColor,
    getAlertPriority: getAlertPriority,
    getManagementProtocol: getManagementProtocol
  };
})(window);
