/* ============================================================
   Module 2 - NEUROCOGNITION
   Port of "2nd-neurocognition.txt" - FUNCTION ASSESS_NEUROCOGNITION

   Thresholds come from cfg (section 2 of the spec): reaction-time delay
   25/50 %, cognitive and memory decline 10/20 points, sleep 6/4 h,
   PVT 3/5 lapses. Copied verbatim.
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit = global.CardiOrbit || {};
  var common = C.common;
  var addAlert = common.addAlert;
  var addDiagnosis = common.addDiagnosis;
  var isNull = common.isNull;

  function assessNeurocognition(inp, cfg) {
    /* ---- 30. INITIALIZATION ---- */
    var neuro_result = common.newResult();

    var reaction_delay_pct = null;
    var cognitive_decline_points = null;
    var memory_decline_points = null;
    var cognitive_impaired = false;
    var memory_impaired = false;
    var fatigued = false;

    /* ---- 31. CONSCIOUSNESS ASSESSMENT ---- */
    if (isNull(inp.avpu_state)) {
      neuro_result.assessment_incomplete = true;
      addAlert(neuro_result, 'AVPU_UNAVAILABLE', 0, 'Consciousness assessment is unavailable');

    } else if (inp.avpu_state === 'UNRESPONSIVE') {
      addDiagnosis(neuro_result, 'UNRESPONSIVE_STATE');
      addAlert(neuro_result, 'UNRESPONSIVE', 3, 'No response to voice or pain - emergency assessment required');

    } else if (inp.avpu_state === 'PAIN') {
      addDiagnosis(neuro_result, 'SEVERELY_IMPAIRED_RESPONSIVENESS');
      addAlert(neuro_result, 'RESPONDS_TO_PAIN_ONLY', 3, 'Responds only to pain - emergency assessment required');

    } else if (inp.avpu_state === 'VOICE') {
      addDiagnosis(neuro_result, 'IMPAIRED_RESPONSIVENESS');
      addAlert(neuro_result, 'RESPONDS_TO_VOICE', 2, 'Reduced responsiveness - prompt assessment required');

    } else if (inp.avpu_state !== 'ALERT') {
      neuro_result.assessment_incomplete = true;
      addAlert(neuro_result, 'INVALID_AVPU_VALUE', 0, 'Unrecognized AVPU value');
    }

    /* ---- 32. NEUROLOGICAL SYMPTOMS ---- */
    /* 32.a VALIDATE SYMPTOM INPUTS */
    if (isNull(inp.has_headache) || !common.isBool(inp.has_headache)) {
      neuro_result.assessment_incomplete = true;
      addAlert(neuro_result, 'HEADACHE_STATUS_UNAVAILABLE_OR_INVALID', 0, 'Headache status is missing or invalid');
    }

    if (isNull(inp.has_visual_blurring) || !common.isBool(inp.has_visual_blurring)) {
      neuro_result.assessment_incomplete = true;
      addAlert(neuro_result, 'VISUAL_STATUS_UNAVAILABLE_OR_INVALID', 0, 'Visual symptom status is missing or invalid');
    }

    /* 32.b RECORD REPORTED SYMPTOMS */
    if (inp.has_headache === true) {
      addDiagnosis(neuro_result, 'HEADACHE_REPORTED');
    }

    if (inp.has_visual_blurring === true) {
      addDiagnosis(neuro_result, 'VISUAL_BLURRING_REPORTED');
    }

    /* 32.c SYMPTOM ALERTS */
    if (inp.has_headache === true && inp.has_visual_blurring === true) {
      addAlert(neuro_result, 'HEADACHE_WITH_VISUAL_BLURRING', 2, 'Headache and visual blurring reported together');
    } else {
      if (inp.has_headache === true) {
        addAlert(neuro_result, 'HEADACHE_REPORTED', 1, 'Headache reported - assess severity and onset');
      }
      if (inp.has_visual_blurring === true) {
        addAlert(neuro_result, 'VISUAL_BLURRING_REPORTED', 1, 'Visual blurring reported - assess severity and onset');
      }
    }

    /* ---- 33. REACTION TIME ASSESSMENT ---- */
    if (isNull(inp.reaction_time_ms) || isNull(inp.baseline_reaction_time)) {
      neuro_result.assessment_incomplete = true;
      addAlert(neuro_result, 'REACTION_TIME_UNAVAILABLE', 0, 'Current reaction time or baseline is unavailable');

    } else if (inp.reaction_time_ms < 0 || inp.baseline_reaction_time <= 0) {
      neuro_result.assessment_incomplete = true;
      addAlert(neuro_result, 'INVALID_REACTION_TIME', 0, 'Reaction time must be non-negative and baseline positive');

    } else {
      reaction_delay_pct = ((inp.reaction_time_ms - inp.baseline_reaction_time) / inp.baseline_reaction_time) * 100;

      if (reaction_delay_pct >= cfg.REACTION_DELAY_HIGH_PCT) {
        cognitive_impaired = true;
        addDiagnosis(neuro_result, 'COGNITIVE_PERFORMANCE_CHANGE');
        addAlert(neuro_result, 'HIGH_REACTION_TIME_DELAY', 2, 'Reaction time is at least the configured high-delay threshold above baseline');

      } else if (reaction_delay_pct >= cfg.REACTION_DELAY_WARNING_PCT) {
        cognitive_impaired = true;
        addDiagnosis(neuro_result, 'COGNITIVE_PERFORMANCE_CHANGE');
        addAlert(neuro_result, 'MODERATE_REACTION_TIME_DELAY', 1, 'Reaction time is above baseline by the configured warning threshold');
      }
    }

    /* ---- 34. COGNITIVE ATTENTION / ACCURACY ASSESSMENT ---- */
    if (isNull(inp.cognitive_accuracy_pct) || isNull(inp.baseline_cognitive_accuracy_pct)) {
      neuro_result.assessment_incomplete = true;
      addAlert(neuro_result, 'COGNITIVE_ACCURACY_UNAVAILABLE', 0, 'Current cognitive accuracy or baseline is unavailable');

    } else if (inp.cognitive_accuracy_pct < 0 || inp.cognitive_accuracy_pct > 100 ||
               inp.baseline_cognitive_accuracy_pct < 0 || inp.baseline_cognitive_accuracy_pct > 100) {
      neuro_result.assessment_incomplete = true;
      addAlert(neuro_result, 'INVALID_COGNITIVE_ACCURACY', 0, 'Current and baseline accuracy must be between 0 and 100');

    } else {
      cognitive_decline_points = inp.baseline_cognitive_accuracy_pct - inp.cognitive_accuracy_pct;

      if (cognitive_decline_points >= cfg.COGNITIVE_DECLINE_HIGH_POINTS) {
        cognitive_impaired = true;
        addDiagnosis(neuro_result, 'COGNITIVE_PERFORMANCE_CHANGE');
        addAlert(neuro_result, 'HIGH_COGNITIVE_ACCURACY_DECLINE', 2, 'Cognitive test accuracy has declined substantially from baseline');
        addAlert(neuro_result, 'SEVERE_COGNITIVE_SLOWING', 2, 'Cognitive slowing is severe.');

      } else if (cognitive_decline_points >= cfg.COGNITIVE_DECLINE_WARNING_POINTS) {
        cognitive_impaired = true;
        addDiagnosis(neuro_result, 'COGNITIVE_PERFORMANCE_CHANGE');
        addAlert(neuro_result, 'MODERATE_COGNITIVE_ACCURACY_DECLINE', 1, 'Cognitive test accuracy has declined from baseline');
        addAlert(neuro_result, 'MODERATE_COGNITIVE_SLOWING', 1, 'Cognitive slowing is moderate.');
      }
    }

    /* ---- 35. MEMORY TEST ASSESSMENT ---- */
    if (isNull(inp.memory_test_accuracy_pct) || isNull(inp.baseline_memory_accuracy_pct)) {
      neuro_result.assessment_incomplete = true;
      addAlert(neuro_result, 'MEMORY_TEST_UNAVAILABLE', 0, 'Current memory test result or personal baseline is unavailable');

    } else if (inp.memory_test_accuracy_pct < 0 || inp.memory_test_accuracy_pct > 100 ||
               inp.baseline_memory_accuracy_pct < 0 || inp.baseline_memory_accuracy_pct > 100) {
      neuro_result.assessment_incomplete = true;
      addAlert(neuro_result, 'INVALID_MEMORY_TEST_RESULT', 0, 'Current and baseline memory accuracy must be between 0 and 100');

    } else {
      memory_decline_points = inp.baseline_memory_accuracy_pct - inp.memory_test_accuracy_pct;

      if (memory_decline_points >= cfg.MEMORY_DECLINE_HIGH_POINTS) {
        memory_impaired = true;
        addDiagnosis(neuro_result, 'MEMORY_PERFORMANCE_CHANGE');
        addAlert(neuro_result, 'HIGH_MEMORY_PERFORMANCE_DECLINE', 2, 'Memory test accuracy has declined substantially from personal baseline');

      } else if (memory_decline_points >= cfg.MEMORY_DECLINE_WARNING_POINTS) {
        memory_impaired = true;
        addDiagnosis(neuro_result, 'MEMORY_PERFORMANCE_CHANGE');
        addAlert(neuro_result, 'MODERATE_MEMORY_PERFORMANCE_DECLINE', 1, 'Memory test accuracy has declined from personal baseline');
      }
    }

    /* ---- 36. SLEEP DURATION ASSESSMENT ---- */
    if (isNull(inp.sleep_duration_hours)) {
      neuro_result.assessment_incomplete = true;
      addAlert(neuro_result, 'SLEEP_DURATION_UNAVAILABLE', 0, 'Sleep duration is unavailable');

    } else if (inp.sleep_duration_hours < 0) {
      neuro_result.assessment_incomplete = true;
      addAlert(neuro_result, 'INVALID_SLEEP_DURATION', 0, 'Sleep duration cannot be negative');

    } else if (inp.sleep_duration_hours < cfg.SLEEP_HIGH_RISK_HOURS) {
      fatigued = true;
      addDiagnosis(neuro_result, 'SLEEP_DEPRIVATION_OR_FATIGUE');
      addAlert(neuro_result, 'SHORT_SLEEP_DURATION', 2, 'Recorded sleep duration is below the configured high-risk threshold');

    } else if (inp.sleep_duration_hours < cfg.SLEEP_WARNING_HOURS) {
      fatigued = true;
      addDiagnosis(neuro_result, 'SLEEP_DEPRIVATION_OR_FATIGUE');
      addAlert(neuro_result, 'REDUCED_SLEEP_DURATION', 1, 'Recorded sleep duration is below the configured warning threshold');
    }

    /* ---- 37. PVT VIGILANCE ASSESSMENT ---- */
    if (isNull(inp.fatigue_pv_lapses)) {
      neuro_result.assessment_incomplete = true;
      addAlert(neuro_result, 'PVT_LAPSES_UNAVAILABLE', 0, 'PVT lapse count is unavailable');

    } else if (inp.fatigue_pv_lapses < 0 || !common.isInteger(inp.fatigue_pv_lapses)) {
      neuro_result.assessment_incomplete = true;
      addAlert(neuro_result, 'INVALID_PVT_LAPSES', 0, 'PVT lapse count must be a non-negative integer');

    } else if (inp.fatigue_pv_lapses >= cfg.PVT_HIGH_LAPSES) {
      fatigued = true;
      addDiagnosis(neuro_result, 'SLEEP_DEPRIVATION_OR_FATIGUE');
      addAlert(neuro_result, 'HIGH_PVT_LAPSES', 2, 'PVT lapse count meets or exceeds the configured high threshold');

    } else if (inp.fatigue_pv_lapses >= cfg.PVT_WARNING_LAPSES) {
      fatigued = true;
      addDiagnosis(neuro_result, 'SLEEP_DEPRIVATION_OR_FATIGUE');
      addAlert(neuro_result, 'INCREASED_PVT_LAPSES', 1, 'PVT lapse count meets or exceeds the configured warning threshold');
    }

    /* ---- 38. FINAL CLASSIFICATION ---- */
    if (cognitive_impaired === true) {
      addDiagnosis(neuro_result, 'COGNITIVE_PERFORMANCE_CHANGE');
    }

    if (memory_impaired === true) {
      addDiagnosis(neuro_result, 'MEMORY_PERFORMANCE_CHANGE');
    }

    if (fatigued === true) {
      addDiagnosis(neuro_result, 'SLEEP_DEPRIVATION_OR_FATIGUE');
    }

    if (neuro_result.assessment_incomplete === true) {
      addDiagnosis(neuro_result, 'ASSESSMENT_INCOMPLETE');
      addAlert(neuro_result, 'NEUROCOGNITIVE_ASSESSMENT_INCOMPLETE', 0, 'One or more assessment inputs are missing or invalid');
    }

    if (neuro_result.diagnosis_list.length === 0 && neuro_result.assessment_incomplete === false) {
      addDiagnosis(neuro_result, 'NO_ABNORMALITY_DETECTED_BY_AVAILABLE_CHECKS');
    }

    /* ---- 39. RETURN ---- */
    neuro_result.reaction_delay_pct = reaction_delay_pct;
    neuro_result.cognitive_decline_points = cognitive_decline_points;
    neuro_result.memory_decline_points = memory_decline_points;
    neuro_result.cognitive_impaired = cognitive_impaired;
    neuro_result.memory_impaired = memory_impaired;
    neuro_result.fatigued = fatigued;
    return neuro_result;
  }

  C.neuro = { assess: assessNeurocognition };
})(window);
