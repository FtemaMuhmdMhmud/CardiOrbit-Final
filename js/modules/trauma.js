/* ============================================================
   Module 5 - INJURY / TRAUMA / BLEEDING / PAIN
   Port of "5th-injury.txt" - FUNCTION ASSESS_TRAUMA
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit = global.CardiOrbit || {};
  var common = C.common;
  var addAlert = common.addAlert;
  var addDiagnosis = common.addDiagnosis;
  var isNull = common.isNull;

  function assessTrauma(inp) {
    /* ---- 20. Initialize independent result object ---- */
    var trauma_result = common.newResult();

    var shock_index = null;
    var critical_trauma = false;
    var significant_trauma = false;
    var minor_trauma = false;
    var is_exercise = false;

    /* ---- 21. Validate activity state ---- */
    if (isNull(inp.activity_state) || !common.isOneOf(inp.activity_state, common.ACTIVITY_STATES)) {
      addAlert(trauma_result, 'TRAUMA_ACTIVITY_STATE_UNKNOWN', 0, 'Activity state is unavailable or invalid.');
      trauma_result.assessment_incomplete = true;

    } else if (inp.activity_state === 'EXERCISE') {
      is_exercise = true;
    }

    /* ---- 22. Calculate Shock Index when appropriate ----
       her note: the Shock Index is not meaningful during exercise. */
    if (inp.hr_signal_valid === true && inp.bp_measurement_valid === true &&
        !isNull(inp.heart_rate) && !isNull(inp.systolic_bp) &&
        inp.heart_rate > 0 && inp.systolic_bp > 0 &&
        is_exercise === false && !isNull(inp.activity_state) &&
        (inp.activity_state === 'REST' || inp.activity_state === 'SLEEP')) {
      shock_index = inp.heart_rate / inp.systolic_bp;
    } else {
      addAlert(trauma_result, 'SHOCK_INDEX_UNAVAILABLE', 0, 'Shock Index could not be calculated reliably.');
    }

    /* ---- 23. Validate bleeding status ---- */
    if (isNull(inp.bleeding_status) || !common.isOneOf(inp.bleeding_status, common.BLEEDING_STATES)) {
      addAlert(trauma_result, 'BLEEDING_STATUS_UNKNOWN', 0, 'Bleeding status is missing or invalid.');
      trauma_result.assessment_incomplete = true;

    } else if (inp.bleeding_status === 'UNCONTROLLED') {
      addAlert(trauma_result, 'UNCONTROLLED_BLEEDING', 3, 'Uncontrolled bleeding requires immediate emergency response.');
      critical_trauma = true;

    } else if (inp.bleeding_status === 'CONTROLLED') {
      addAlert(trauma_result, 'BLEEDING_REQUIRES_MONITORING', 1, 'Bleeding has been controlled but requires reassessment.');
      significant_trauma = true;

    } else if (inp.bleeding_status === 'MINOR') {
      addAlert(trauma_result, 'MINOR_BLEEDING', 1, 'Minor bleeding reported; assess the wound and monitor.');
      minor_trauma = true;
    }

    /* ---- 24. Assess possible circulatory compromise ---- */
    if (!isNull(shock_index)) {
      if (shock_index >= 1.0) {
        addAlert(trauma_result, 'HIGH_SHOCK_INDEX', 3, 'Shock Index is high and may indicate circulatory compromise. Urgent clinical assessment is required.');
        critical_trauma = true;

      } else if (shock_index >= 0.9) {
        addAlert(trauma_result, 'ELEVATED_SHOCK_INDEX', 2, 'Elevated Shock Index may indicate circulatory compromise and requires reassessment.');
        significant_trauma = true;
      }
    }

    /* ---- 25. Validate injury assessment ---- */
    if (isNull(inp.injury_assessment_valid) || inp.injury_assessment_valid === false) {
      addAlert(trauma_result, 'INJURY_ASSESSMENT_UNAVAILABLE', 0, 'Injury assessment data are incomplete or unavailable.');
      trauma_result.assessment_incomplete = true;

    } else if (inp.injury_assessment_valid !== true) {
      addAlert(trauma_result, 'INJURY_ASSESSMENT_UNAVAILABLE', 0, 'Injury assessment validity flag contains an invalid value.');
      trauma_result.assessment_incomplete = true;

    } else {
      /* 25.a. Assess injury location and mechanism */
      if (isNull(inp.injury_location) || !common.isOneOf(inp.injury_location, common.INJURY_LOCATIONS)) {
        addAlert(trauma_result, 'INJURY_LOCATION_UNKNOWN', 0, 'Injury location is missing or invalid.');
        trauma_result.assessment_incomplete = true;
      } else if (inp.injury_location === 'UNKNOWN') {
        addAlert(trauma_result, 'INJURY_LOCATION_UNKNOWN', 0, 'Injury location is unknown.');
        trauma_result.assessment_incomplete = true;
      }

      if (isNull(inp.injury_type) || !common.isOneOf(inp.injury_type, common.INJURY_TYPES)) {
        addAlert(trauma_result, 'INJURY_TYPE_UNKNOWN', 0, 'Injury mechanism or type is missing or invalid.');
        trauma_result.assessment_incomplete = true;
      }

      /* 25.b. Potentially life-threatening injury patterns */
      if (inp.injury_type === 'PENETRATING' &&
          common.isOneOf(inp.injury_location, ['HEAD', 'NECK', 'CHEST', 'ABDOMEN'])) {
        addAlert(trauma_result, 'PENETRATING_INJURY_HIGH_RISK_LOCATION', 3, 'Penetrating injury to a critical anatomical region requires immediate emergency assessment.');
        critical_trauma = true;
      }

      /* 25.c. Validate suspected fracture flag */
      if (inp.suspected_fracture === true) {
        addAlert(trauma_result, 'SUSPECTED_FRACTURE', 2, 'Suspected fracture requires assessment and appropriate stabilization.');
        significant_trauma = true;
      } else if (inp.suspected_fracture === false) {
        /* no fracture detected - nothing to report */
      } else if (isNull(inp.suspected_fracture)) {
        addAlert(trauma_result, 'FRACTURE_ASSESSMENT_UNKNOWN', 0, 'Fracture assessment is unavailable.');
        trauma_result.assessment_incomplete = true;
      } else {
        addAlert(trauma_result, 'FRACTURE_FLAG_INVALID', 0, 'Suspected fracture input is invalid.');
        trauma_result.assessment_incomplete = true;
      }

      /* 25.d. Validate head trauma flag */
      if (inp.head_trauma_flag === true) {
        addAlert(trauma_result, 'HEAD_TRAUMA', 2, 'Head trauma requires assessment for neurological deterioration and other warning signs.');
        significant_trauma = true;
      } else if (inp.head_trauma_flag === false) {
        /* no head trauma - nothing to report */
      } else if (isNull(inp.head_trauma_flag)) {
        addAlert(trauma_result, 'HEAD_TRAUMA_STATUS_UNKNOWN', 0, 'Head trauma status is unavailable.');
        trauma_result.assessment_incomplete = true;
      } else {
        addAlert(trauma_result, 'HEAD_TRAUMA_FLAG_INVALID', 0, 'Head trauma flag contains an invalid value.');
        trauma_result.assessment_incomplete = true;
      }

      /* 25.e. Chest and critical-region injuries */
      if (inp.injury_location === 'CHEST') {
        addAlert(trauma_result, 'CHEST_INJURY', 2, 'Chest injury requires assessment for respiratory and circulatory complications.');
        significant_trauma = true;
      }

      if (inp.injury_location === 'ABDOMEN' || inp.injury_location === 'NECK') {
        addAlert(trauma_result, 'CRITICAL_REGION_INJURY', 2, 'Injury to the neck or abdomen requires prompt assessment for potentially serious injury.');
        significant_trauma = true;
      }

      /* 25.f. Eye injury */
      if (inp.injury_location === 'EYE' || inp.injury_type === 'EYE_FOREIGN_BODY') {
        addAlert(trauma_result, 'EYE_INJURY', 2, 'Eye injury or foreign body requires appropriate eye assessment. Do not rub or press on the eye.');
        significant_trauma = true;
      }

      /* 25.g. Burns, chemical and electrical injuries */
      if (inp.injury_type === 'BURN_THERMAL') {
        addAlert(trauma_result, 'THERMAL_BURN', 2, 'Thermal burn requires assessment of extent, depth, location and associated injury.');
        significant_trauma = true;
      }

      if (inp.injury_type === 'CHEMICAL_EXPOSURE') {
        addAlert(trauma_result, 'CHEMICAL_INJURY_OR_EXPOSURE', 2, 'Chemical exposure requires prompt assessment and the appropriate substance-specific safety procedure.');
        significant_trauma = true;
      }

      if (inp.injury_type === 'ELECTRICAL') {
        addAlert(trauma_result, 'ELECTRICAL_INJURY', 2, 'Electrical injury requires assessment for burns and possible cardiac or neurological complications.');
        significant_trauma = true;
      }
    }

    /* ---- 26. Assess pain severity ---- */
    if (isNull(inp.pain_severity_scale) || inp.pain_severity_scale < 0 || inp.pain_severity_scale > 10) {
      addAlert(trauma_result, 'PAIN_SCORE_INVALID_OR_UNAVAILABLE', 0, 'Pain score is missing or outside the valid 0-to-10 range.');
      trauma_result.assessment_incomplete = true;

    } else if (inp.pain_severity_scale >= 8) {
      addAlert(trauma_result, 'SEVERE_PAIN', 2, 'Severe pain requires prompt assessment; pain intensity alone does not determine injury severity.');
      significant_trauma = true;

    } else if (inp.pain_severity_scale >= 5) {
      addAlert(trauma_result, 'MODERATE_PAIN', 1, 'Moderate pain reported; assess the cause and monitor symptoms.');
      minor_trauma = true;
    }

    /* ---- 27. Final classification ----
       the most severe pattern names the diagnosis; every alert is still shown */
    if (critical_trauma === true) {
      addDiagnosis(trauma_result, 'POTENTIALLY_LIFE_THREATENING_TRAUMA_PATTERN');
    } else if (significant_trauma === true) {
      addDiagnosis(trauma_result, 'SIGNIFICANT_INJURY_REQUIRING_ASSESSMENT');
    } else if (minor_trauma === true) {
      addDiagnosis(trauma_result, 'MINOR_INJURY_OR_PAIN_PATTERN');
    }

    /* ---- 28. Incomplete assessment ---- */
    if (trauma_result.assessment_incomplete === true) {
      addDiagnosis(trauma_result, 'ASSESSMENT_INCOMPLETE');
      addAlert(trauma_result, 'TRAUMA_ASSESSMENT_INCOMPLETE', 0, 'One or more required inputs are missing or invalid. Do not interpret missing data as normal findings.');
    }

    if (trauma_result.diagnosis_list.length === 0 && trauma_result.assessment_incomplete === false) {
      addDiagnosis(trauma_result, 'NO_ABNORMALITY_DETECTED_BY_AVAILABLE_CHECKS');
    }

    trauma_result.shock_index = shock_index;
    trauma_result.critical_trauma = critical_trauma;
    trauma_result.significant_trauma = significant_trauma;
    trauma_result.minor_trauma = minor_trauma;
    trauma_result.is_exercise = is_exercise;
    return trauma_result;
  }

  C.trauma = { assess: assessTrauma };
})(window);
