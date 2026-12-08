/* ============================================================
   Module 3 - MUSCULOSKELETAL
   Port of "3rd-muscloskeletal.txt" - FUNCTION ASSESS_MUSCULOSKELETAL

   Her fixed numbers (pain 5/8, grip 15/25 %) are copied verbatim. Bone
   density thresholds are passed in from mission configuration because she
   says they are personal to each astronaut.
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit = global.CardiOrbit || {};
  var common = C.common;
  var addAlert = common.addAlert;
  var addDiagnosis = common.addDiagnosis;
  var isNull = common.isNull;

  function assessMusculoskeletal(inp, cfg) {
    /* ---- 30. INITIALIZATION ---- */
    var musculo_result = common.newResult();

    var severe_pain = false;
    var moderate_pain = false;
    var lack_of_exercise = false;
    var muscle_weakness_pattern = false;
    var bone_loss_pattern = false;
    var grip_drop_pct = null;

    /* ---- 31. PAIN ASSESSMENT ---- */
    /* 31.a VALIDATE PAIN SCORES */
    if (isNull(inp.back_pain_severity) || isNull(inp.muscle_pain_score)) {
      musculo_result.assessment_incomplete = true;
      addAlert(musculo_result, 'PAIN_DATA_UNAVAILABLE', 0, 'Back pain or muscle pain score is unavailable');

    } else if (inp.back_pain_severity < 0 || inp.back_pain_severity > 10 ||
               inp.muscle_pain_score < 0 || inp.muscle_pain_score > 10) {
      musculo_result.assessment_incomplete = true;
      addAlert(musculo_result, 'INVALID_PAIN_SCORE', 0, 'Pain scores must be within the configured 0-to-10 scale');

    } else {
      /* 31.b CLASSIFY PAIN */
      if (inp.back_pain_severity >= 8 || inp.muscle_pain_score >= 8) {
        severe_pain = true;
        addDiagnosis(musculo_result, 'SEVERE_MUSCULOSKELETAL_PAIN');
        addAlert(musculo_result, 'SEVERE_MSK_PAIN', 2, 'Severe musculoskeletal pain reported; assess cause and functional impact');

      } else if (inp.back_pain_severity >= 5 || inp.muscle_pain_score >= 5) {
        moderate_pain = true;
        addDiagnosis(musculo_result, 'MODERATE_MUSCULOSKELETAL_PAIN');
        addAlert(musculo_result, 'MODERATE_MSK_PAIN', 1, 'Moderate musculoskeletal pain reported');
      }
    }

    /* ---- 32. EXERCISE COUNTERMEASURE COMPLIANCE ---- */
    /* 32.a ASSESS ONLY AT END-OF-DAY CHECK */
    if (isNull(inp.is_end_of_day_check)) {
      musculo_result.assessment_incomplete = true;
      addAlert(musculo_result, 'EXERCISE_CHECK_TIMING_UNAVAILABLE', 0, 'End-of-day check status is unavailable');

    } else if (inp.is_end_of_day_check !== true && inp.is_end_of_day_check !== false) {
      musculo_result.assessment_incomplete = true;
      addAlert(musculo_result, 'INVALID_EXERCISE_CHECK_TIMING', 0, 'End-of-day check status must be TRUE or FALSE');

    } else if (inp.is_end_of_day_check === true) {

      /* 32.b CHECK REST DAY STATUS */
      if (isNull(inp.is_rest_day)) {
        musculo_result.assessment_incomplete = true;
        addAlert(musculo_result, 'REST_DAY_STATUS_UNAVAILABLE', 0, 'Rest-day status is unavailable');

      } else if (inp.is_rest_day !== true && inp.is_rest_day !== false) {
        musculo_result.assessment_incomplete = true;
        addAlert(musculo_result, 'INVALID_REST_DAY_STATUS', 0, 'Rest-day status must be TRUE or FALSE');

      } else if (inp.is_rest_day === false) {

        /* 32.c VALIDATE EXERCISE DATA */
        if (isNull(inp.daily_exercise_min) || isNull(inp.prescribed_daily_exercise_min)) {
          musculo_result.assessment_incomplete = true;
          addAlert(musculo_result, 'EXERCISE_DATA_UNAVAILABLE', 0, 'Completed or prescribed exercise duration is unavailable');

        } else if (inp.daily_exercise_min < 0 || inp.prescribed_daily_exercise_min <= 0) {
          musculo_result.assessment_incomplete = true;
          addAlert(musculo_result, 'INVALID_EXERCISE_DATA', 0, 'Exercise duration must be non-negative and prescribed duration must be positive');

        } else {
          /* 32.d COMPARE WITH INDIVIDUAL PRESCRIPTION */
          if (inp.daily_exercise_min < inp.prescribed_daily_exercise_min) {
            lack_of_exercise = true;
            addDiagnosis(musculo_result, 'EXERCISE_TARGET_NOT_MET');
            addAlert(musculo_result, 'EXERCISE_TARGET_NOT_MET', 1, 'Completed exercise duration is below the prescribed daily target');
          }
        }
      }
    }
    /* her note: a crew member cannot exercise every day, so rest days are
       exempt; and minutes alone do not capture intensity or load. */

    /* ---- 33. GRIP STRENGTH CHANGE ---- */
    /* 33.a VALIDATE GRIP STRENGTH */
    if (isNull(inp.grip_strength_kg) || isNull(inp.baseline_grip_strength)) {
      musculo_result.assessment_incomplete = true;
      addAlert(musculo_result, 'GRIP_STRENGTH_UNAVAILABLE', 0, 'Current grip strength or baseline is unavailable');

    } else if (inp.grip_strength_kg < 0 || inp.baseline_grip_strength <= 0) {
      musculo_result.assessment_incomplete = true;
      addAlert(musculo_result, 'INVALID_GRIP_STRENGTH', 0, 'Current grip strength must be non-negative and baseline must be positive');

    } else {
      grip_drop_pct = ((inp.baseline_grip_strength - inp.grip_strength_kg) / inp.baseline_grip_strength) * 100;

      /* 33.b CLASSIFY CHANGE */
      if (grip_drop_pct >= 25) {
        muscle_weakness_pattern = true;
        addDiagnosis(musculo_result, 'SIGNIFICANT_GRIP_STRENGTH_DECLINE');
        addAlert(musculo_result, 'HIGH_GRIP_STRENGTH_DECLINE', 2, 'Grip strength has declined substantially from baseline');

      } else if (grip_drop_pct >= 15) {
        muscle_weakness_pattern = true;
        addDiagnosis(musculo_result, 'GRIP_STRENGTH_DECLINE');
        addAlert(musculo_result, 'MODERATE_GRIP_STRENGTH_DECLINE', 1, 'Grip strength has declined from baseline');
      }
    }
    /* her note: these percentages are estimates, no validated reference exists */

    /* ---- 34. BONE DENSITY CHANGE ---- */
    /* 34.a VALIDATE BONE DENSITY DATA */
    if (isNull(inp.bone_density_drop_pct)) {
      musculo_result.assessment_incomplete = true;
      addAlert(musculo_result, 'BONE_DENSITY_DATA_UNAVAILABLE', 0, 'Bone density change over the last 30 days is unavailable');

    } else if (inp.bone_density_drop_pct < 0 || inp.bone_density_drop_pct > 100) {
      musculo_result.assessment_incomplete = true;
      addAlert(musculo_result, 'INVALID_BONE_DENSITY_CHANGE', 0, 'Bone density loss percentage must be between 0 and 100');

    } else {
      /* 34.b VALIDATE CONFIGURED THRESHOLDS */
      if (isNull(cfg.BMD_CHANGE_WARNING_PCT) || isNull(cfg.BMD_CHANGE_HIGH_PCT)) {
        musculo_result.assessment_incomplete = true;
        addAlert(musculo_result, 'BMD_THRESHOLDS_UNCONFIGURED', 0, 'Validated bone density change thresholds have not been configured');

      } else if (cfg.BMD_CHANGE_WARNING_PCT < 0 || cfg.BMD_CHANGE_HIGH_PCT <= cfg.BMD_CHANGE_WARNING_PCT) {
        musculo_result.assessment_incomplete = true;
        addAlert(musculo_result, 'INVALID_BMD_THRESHOLDS', 0, 'Bone density thresholds are invalid or incorrectly ordered');

      } else {
        /* 34.c CLASSIFY BONE DENSITY CHANGE */
        if (inp.bone_density_drop_pct >= cfg.BMD_CHANGE_HIGH_PCT) {
          bone_loss_pattern = true;
          addDiagnosis(musculo_result, 'SIGNIFICANT_BONE_DENSITY_DECLINE');
          addAlert(musculo_result, 'HIGH_BONE_DENSITY_DECLINE', 2, 'Bone density change exceeds the configured high threshold');

        } else if (inp.bone_density_drop_pct >= cfg.BMD_CHANGE_WARNING_PCT) {
          bone_loss_pattern = true;
          addDiagnosis(musculo_result, 'BONE_DENSITY_DECLINE');
          addAlert(musculo_result, 'MODERATE_BONE_DENSITY_DECLINE', 1, 'Bone density change exceeds the configured warning threshold');
        }
      }
    }
    /* her note: device quality matters; a measured loss is not proof of real
       bone loss and needs a clinician, not just this score. */

    /* ---- 35. JOINT SWELLING ---- */
    if (isNull(inp.has_joint_swelling)) {
      musculo_result.assessment_incomplete = true;
      addAlert(musculo_result, 'JOINT_SWELLING_STATUS_UNAVAILABLE', 0, 'Joint swelling status is unavailable');

    } else if (inp.has_joint_swelling !== true && inp.has_joint_swelling !== false) {
      musculo_result.assessment_incomplete = true;
      addAlert(musculo_result, 'INVALID_JOINT_SWELLING_STATUS', 0, 'Joint swelling status must be TRUE or FALSE');

    } else if (inp.has_joint_swelling === true) {
      addDiagnosis(musculo_result, 'JOINT_SWELLING_REPORTED');
      addAlert(musculo_result, 'JOINT_SWELLING', 1, 'Joint swelling reported; assess pain, warmth, redness, injury, and function');
    }

    /* ---- 36. FINAL CLASSIFICATION ----
       several findings can coexist; nothing here cancels anything else */
    if (severe_pain === true) {
      addDiagnosis(musculo_result, 'SEVERE_MUSCULOSKELETAL_PAIN');
    }

    if (moderate_pain === true) {
      addDiagnosis(musculo_result, 'MODERATE_MUSCULOSKELETAL_PAIN');
    }

    if (muscle_weakness_pattern === true) {
      addDiagnosis(musculo_result, 'GRIP_STRENGTH_DECLINE');
    }

    if (bone_loss_pattern === true) {
      addDiagnosis(musculo_result, 'BONE_DENSITY_DECLINE');
    }

    if (lack_of_exercise === true) {
      addDiagnosis(musculo_result, 'EXERCISE_TARGET_NOT_MET');
    }

    if (musculo_result.assessment_incomplete === true) {
      addDiagnosis(musculo_result, 'ASSESSMENT_INCOMPLETE');
      addAlert(musculo_result, 'MUSCULOSKELETAL_ASSESSMENT_INCOMPLETE', 0, 'One or more assessment inputs are missing or invalid');
    }

    if (musculo_result.diagnosis_list.length === 0 && musculo_result.assessment_incomplete === false) {
      addDiagnosis(musculo_result, 'NO_ABNORMALITY_DETECTED_BY_AVAILABLE_CHECKS');
    }

    /* ---- 37. RETURN OUTPUT ---- */
    musculo_result.grip_drop_pct = grip_drop_pct;
    musculo_result.severe_pain = severe_pain;
    musculo_result.moderate_pain = moderate_pain;
    musculo_result.lack_of_exercise = lack_of_exercise;
    musculo_result.muscle_weakness_pattern = muscle_weakness_pattern;
    musculo_result.bone_loss_pattern = bone_loss_pattern;
    return musculo_result;
  }

  C.musculoskeletal = { assess: assessMusculoskeletal };
})(window);
