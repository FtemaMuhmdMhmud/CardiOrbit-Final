/* ============================================================
   Module 1a - CARDIOVASCULAR / HEMODYNAMICS
   Port of "1st-hemodynamics cardiology.txt" - FUNCTION ASSESS_CARDIOVASCULAR

   Every threshold, alert code, message string and diagnosis code comes from the
   specification.
   Structural repairs are listed in README.txt (section "Fixes").
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit = global.CardiOrbit || {};
  var common = C.common;
  var addAlert = common.addAlert;
  var addDiagnosis = common.addDiagnosis;
  var isNull = common.isNull;

  function assessCardiovascular(inp) {
    /* ---- 20. INITIALIZE CARDIAC RESULT ---- */
    var cardiac_result = common.newResult();
    var MAP = null;
    var is_exercise = false;

    /* ---- 21. VALIDATE ACTIVITY STATE ---- */
    if (isNull(inp.activity_state) || !common.isOneOf(inp.activity_state, common.ACTIVITY_STATES)) {
      addAlert(cardiac_result, 'ACTIVITY_STATE_UNKNOWN', 0, 'Activity state is unavailable or invalid.');
      cardiac_result.assessment_incomplete = true;
    } else if (inp.activity_state === 'UNKNOWN') {
      addAlert(cardiac_result, 'ACTIVITY_STATE_UNKNOWN', 0, 'Activity state is unknown; activity-specific interpretation is limited.');
      cardiac_result.assessment_incomplete = true;
    } else if (inp.activity_state === 'EXERCISE') {
      is_exercise = true;
    }

    /* ---- 22. HEART RATE ---- */
    if (inp.hr_signal_valid === false || inp.hr_signal_valid !== true || isNull(inp.heart_rate) || inp.heart_rate <= 0) {
      addAlert(cardiac_result, 'HR_DATA_UNAVAILABLE', 0, 'Heart rate signal is unavailable or invalid.');

    } else if (inp.activity_state === 'REST') {
      if (inp.heart_rate < 30) {
        addDiagnosis(cardiac_result, 'CRITICALLY_LOW_HR');
        addAlert(cardiac_result, 'CRITICALLY_LOW_HR', 3, 'Critically low heart rate; immediate clinical assessment required.');
      } else if (inp.heart_rate < 50) {
        addDiagnosis(cardiac_result, 'LOW_RESTING_HR');
        addAlert(cardiac_result, 'LOW_RESTING_HR', 1, 'Low resting heart rate; interpret with symptoms and rhythm.');
      } else if (inp.heart_rate > 150) {
        addDiagnosis(cardiac_result, 'VERY_HIGH_RESTING_HR');
        addAlert(cardiac_result, 'VERY_HIGH_RESTING_HR', 3, 'Very high resting heart rate; prompt assessment required.');
      } else if (inp.heart_rate > 100) {
        addDiagnosis(cardiac_result, 'HIGH_RESTING_HR');
        addAlert(cardiac_result, 'HIGH_RESTING_HR', 1, 'Elevated resting heart rate; assess clinical context.');
      }

    } else if (inp.activity_state === 'SLEEP') {
      if (inp.heart_rate < 30) {
        addDiagnosis(cardiac_result, 'VERY_LOW_HR_DURING_SLEEP');
        addAlert(cardiac_result, 'VERY_LOW_HR_DURING_SLEEP', 2, 'Very low heart rate during sleep; verify signal and assess context.');
      }

    } else if (inp.activity_state === 'UNKNOWN') {
      /* note: the spec gives no exercise-specific HR thresholds, the numbers shift too much */
      addAlert(cardiac_result, 'ACTIVITY_STATE_UNKNOWN', 0, 'Activity state is unknown; activity-specific HR interpretation was limited.');
    }

    /* ---- 23. BLOOD PRESSURE ---- */
    if (isNull(inp.bp_measurement_valid) || inp.bp_measurement_valid !== true ||
        isNull(inp.systolic_bp) || isNull(inp.diastolic_bp)) {
      addAlert(cardiac_result, 'BP_DATA_UNAVAILABLE', 0, 'Blood pressure reading is unavailable or invalid.');
      cardiac_result.assessment_incomplete = true;

    } else if (inp.systolic_bp <= inp.diastolic_bp || inp.diastolic_bp <= 0 || inp.systolic_bp <= 0) {
      addAlert(cardiac_result, 'BP_READING_INVALID', 0, 'Blood pressure values are invalid.');

    } else {
      MAP = inp.diastolic_bp + (inp.systolic_bp - inp.diastolic_bp) / 3;

      /* 23.a LOW BLOOD PRESSURE */
      if (inp.systolic_bp < 80 || MAP < 60) {
        addDiagnosis(cardiac_result, 'CRITICALLY_LOW_BP');
        addAlert(cardiac_result, 'CRITICALLY_LOW_BP', 3, 'Critically low blood pressure; urgent assessment required.');
      } else if (inp.systolic_bp < 90 || MAP < 65) {
        addDiagnosis(cardiac_result, 'LOW_BP');
        addAlert(cardiac_result, 'LOW_BP', 2, 'Low blood pressure; assess perfusion and symptoms.');
      }

      /* 23.b HIGH BLOOD PRESSURE - not interpreted during exercise (per the spec) */
      if (inp.activity_state !== 'EXERCISE') {
        if (inp.systolic_bp >= 180 || inp.diastolic_bp >= 120) {
          addDiagnosis(cardiac_result, 'SEVERELY_ELEVATED_BP');
          addAlert(cardiac_result, 'SEVERELY_ELEVATED_BP', 3, 'Severely elevated blood pressure; repeat measurement and assess for acute target-organ symptoms.');
        } else if (inp.systolic_bp >= 140 || inp.diastolic_bp >= 90) {
          addDiagnosis(cardiac_result, 'HIGH_BP_READING');
          addAlert(cardiac_result, 'HIGH_BP_READING', 2, 'High blood pressure reading; confirm with appropriate repeat measurements.');
        } else if (inp.systolic_bp >= 130 || inp.diastolic_bp >= 80) {
          addDiagnosis(cardiac_result, 'ELEVATED_BP_READING');
          addAlert(cardiac_result, 'ELEVATED_BP_READING', 1, 'Blood pressure is elevated; further assessment may be required.');
        }
      }
    }

    /* ---- 24. ECG RHYTHM ---- */
    if (isNull(inp.ecg_signal_valid) || inp.ecg_signal_valid !== true) {
      addAlert(cardiac_result, 'ECG_DATA_UNAVAILABLE', 0, 'ECG signal is unavailable or invalid.');
      cardiac_result.assessment_incomplete = true;

    } else if (isNull(inp.ecg_rhythm)) {
      addAlert(cardiac_result, 'ECG_INTERPRETATION_UNRELIABLE', 0, 'ECG rhythm classification is unavailable.');
      cardiac_result.assessment_incomplete = true;

    } else {
      var rhythm = inp.ecg_rhythm;

      /* GAP FILL (fix 14): the Enums sheet has no value for a normal
         rhythm - it says "Normal sinus rhythm (no value defined in code)" - so
         a healthy crew member would fall into the "unrecognized rhythm" branch
         and be marked incomplete. NORMAL_SINUS_RHYTHM is accepted as normal and
         produces no finding. */
      if (rhythm === 'NORMAL_SINUS_RHYTHM') {
        /* normal sinus rhythm: no diagnosis, no alert */

      } else if (rhythm === 'VENTRICULAR_FIBRILLATION' || rhythm === 'PULSELESS_VENTRICULAR_TACHYCARDIA' ||
          rhythm === 'TORSADES_DE_POINTES' || rhythm === 'ASYSTOLE') {
        addDiagnosis(cardiac_result, 'POTENTIALLY_LIFE_THREATENING_RHYTHM');
        addAlert(cardiac_result, 'LIFE_THREATENING_RHYTHM', 3, 'Potentially life-threatening rhythm detected; verify rhythm and assess immediately.');

      } else if (rhythm === 'VENTRICULAR_TACHYCARDIA') {
        addDiagnosis(cardiac_result, 'VENTRICULAR_TACHYCARDIA_DETECTED');
        addAlert(cardiac_result, 'VENTRICULAR_TACHYCARDIA', 3, 'Ventricular tachycardia detected; urgently assess rhythm and hemodynamic stability.');

      } else if (rhythm === 'AV_BLOCK_3' || rhythm === 'AV_BLOCK_2_MOBITZ_2') {
        addDiagnosis(cardiac_result, 'HIGH_GRADE_AV_BLOCK_SUSPECTED');
        addAlert(cardiac_result, 'HIGH_GRADE_AV_BLOCK', 3, 'High-grade AV block suspected; urgent assessment required.');

      } else if (rhythm === 'ATRIAL_FIBRILLATION' || rhythm === 'ATRIAL_FLUTTER' || rhythm === 'SVT' ||
                 rhythm === 'AV_BLOCK_2_MOBITZ_1' || rhythm === 'FREQUENT_PVC') {
        addDiagnosis(cardiac_result, 'SIGNIFICANT_RHYTHM_ABNORMALITY');
        addAlert(cardiac_result, 'SIGNIFICANT_ARRHYTHMIA', 2, 'Rhythm abnormality detected; assess rate, symptoms, and hemodynamic status.');

      } else if (rhythm === 'AV_BLOCK_1' || rhythm === 'PVC' || rhythm === 'PAC' || rhythm === 'BUNDLE_BRANCH_BLOCK') {
        addDiagnosis(cardiac_result, 'OTHER_ECG_ABNORMALITY');
        addAlert(cardiac_result, 'OTHER_ECG_ABNORMALITY', 1, 'ECG abnormality detected; interpret in clinical context.');

      } else if (rhythm === 'NOISE_ARTIFACT' || rhythm === 'LEAD_OFF' || rhythm === 'UNCLASSIFIED') {
        addAlert(cardiac_result, 'ECG_INTERPRETATION_UNRELIABLE', 0, 'ECG rhythm could not be reliably interpreted.');
        cardiac_result.assessment_incomplete = true;

      } else {
        addAlert(cardiac_result, 'ECG_INTERPRETATION_UNRELIABLE', 0, 'ECG rhythm value is unrecognized.');
        cardiac_result.assessment_incomplete = true;
      }
    }

    /* ---- 25. ST-SEGMENT SCREENING (screening only, not a diagnosis) ---- */
    if (inp.ecg_signal_valid === true) {
      if (isNull(inp.st_interpretation_valid) || inp.st_interpretation_valid !== true) {
        addAlert(cardiac_result, 'ST_DATA_UNAVAILABLE', 0, 'ST-segment interpretation is unavailable or unreliable.');
        cardiac_result.assessment_incomplete = true;

      } else if (isNull(inp.st_abnormality_detected)) {
        addAlert(cardiac_result, 'ST_DATA_UNAVAILABLE', 0, 'ST-segment abnormality result is unavailable.');
        cardiac_result.assessment_incomplete = true;

      } else if (inp.st_abnormality_detected === true) {
        addDiagnosis(cardiac_result, 'POSSIBLE_ST_SEGMENT_ABNORMALITY');
        addAlert(cardiac_result, 'ST_SEGMENT_ABNORMALITY', 3, 'Potentially significant ST-segment abnormality detected; urgent ECG and clinical assessment required.');

      } else if (inp.st_abnormality_detected !== false) {
        addAlert(cardiac_result, 'ST_DATA_UNAVAILABLE', 0, 'ST-segment result contains an invalid value.');
        cardiac_result.assessment_incomplete = true;
      }
    }

    /* ---- 26. PR INTERVAL ---- */
    if (inp.ecg_signal_valid === true) {
      if (isNull(inp.pr_measurement_valid) || inp.pr_measurement_valid !== true || isNull(inp.pr_interval)) {
        addAlert(cardiac_result, 'PR_DATA_UNAVAILABLE', 0, 'PR interval could not be reliably measured.');
        cardiac_result.assessment_incomplete = true;

      } else if (inp.pr_interval < 0) {
        addAlert(cardiac_result, 'PR_DATA_UNAVAILABLE', 0, 'PR interval measurement is invalid.');
        cardiac_result.assessment_incomplete = true;

      } else if (inp.pr_interval > 200) {
        addDiagnosis(cardiac_result, 'PROLONGED_PR_INTERVAL');
        addAlert(cardiac_result, 'PROLONGED_PR_INTERVAL', 1, 'Prolonged PR interval; interpret with the full ECG.');
      }
    }

    /* ---- 27. SYMPTOMS ---- */
    /* 27.a chest pain */
    if (isNull(inp.chest_pain)) {
      cardiac_result.assessment_incomplete = true;
      addAlert(cardiac_result, 'CHEST_PAIN_STATUS_UNKNOWN', 0, 'Chest pain status is unavailable.');
    } else if (inp.chest_pain === true) {
      addDiagnosis(cardiac_result, 'CHEST_PAIN_REQUIRES_URGENT_ASSESSMENT');
      addAlert(cardiac_result, 'CHEST_PAIN', 3, 'Chest pain reported; urgent assessment for possible acute cardiac disease required.');
    } else if (inp.chest_pain !== false) {
      cardiac_result.assessment_incomplete = true;
      addAlert(cardiac_result, 'CHEST_PAIN_STATUS_UNKNOWN', 0, 'Chest pain status contains an invalid value.');
    }

    /* 27.b dyspnea */
    if (isNull(inp.dyspnea)) {
      cardiac_result.assessment_incomplete = true;
      addAlert(cardiac_result, 'DYSPNEA_STATUS_UNKNOWN', 0, 'Dyspnea status is unavailable.');
    } else if (inp.dyspnea === true) {
      addDiagnosis(cardiac_result, 'DYSPNEA_REQUIRES_ASSESSMENT');
      addAlert(cardiac_result, 'DYSPNEA', 2, 'Shortness of breath reported; assess severity and associated findings.');
    } else if (inp.dyspnea !== false) {
      cardiac_result.assessment_incomplete = true;
      addAlert(cardiac_result, 'DYSPNEA_STATUS_UNKNOWN', 0, 'Dyspnea status contains an invalid value.');
    }

    /* 27.c syncope */
    if (isNull(inp.syncope)) {
      cardiac_result.assessment_incomplete = true;
      addAlert(cardiac_result, 'SYNCOPE_STATUS_UNKNOWN', 0, 'Syncope status is unavailable.');
    } else if (inp.syncope === true) {
      addDiagnosis(cardiac_result, 'SYNCOPE_REQUIRES_URGENT_ASSESSMENT');
      addAlert(cardiac_result, 'SYNCOPE', 3, 'Loss of consciousness reported; urgent assessment required.');
    } else if (inp.syncope !== false) {
      cardiac_result.assessment_incomplete = true;
      addAlert(cardiac_result, 'SYNCOPE_STATUS_UNKNOWN', 0, 'Syncope status contains an invalid value.');
    }

    /* 27.d presyncope */
    if (isNull(inp.presyncope)) {
      cardiac_result.assessment_incomplete = true;
      addAlert(cardiac_result, 'PRESYNCOPE_STATUS_UNKNOWN', 0, 'Presyncope status is unavailable.');
    } else if (inp.presyncope === true) {
      addDiagnosis(cardiac_result, 'PRESYNCOPE_REQUIRES_ASSESSMENT');
      addAlert(cardiac_result, 'PRESYNCOPE', 2, 'Near-fainting reported; assess associated symptoms and vital signs.');
    } else if (inp.presyncope !== false) {
      cardiac_result.assessment_incomplete = true;
      addAlert(cardiac_result, 'PRESYNCOPE_STATUS_UNKNOWN', 0, 'Presyncope status contains an invalid value.');
    }

    /* ---- 28. FINAL ASSESSMENT & FALLBACK ---- */
    if (cardiac_result.assessment_incomplete === true) {
      addDiagnosis(cardiac_result, 'CARDIAC_ASSESSMENT_INCOMPLETE');
      addAlert(cardiac_result, 'CARDIAC_ASSESSMENT_INCOMPLETE_ALERT', 0, 'One or more cardiac inputs are missing or invalid. Do not interpret missing data as normal findings.');
    }

    if (cardiac_result.diagnosis_list.length === 0 && cardiac_result.alerts.length > 0) {
      addDiagnosis(cardiac_result, 'CARDIAC_FINDINGS_REQUIRE_REVIEW');
    }

    if (cardiac_result.diagnosis_list.length === 0 && cardiac_result.alerts.length === 0 &&
        cardiac_result.assessment_incomplete === false) {
      addDiagnosis(cardiac_result, 'NO_ABNORMALITY_DETECTED_BY_CARDIAC_CHECKS');
    }

    /* ---- 29. RETURN ---- */
    cardiac_result.map_mmhg = MAP;          /* module internal variable, exposed for display */
    cardiac_result.is_exercise = is_exercise;
    return cardiac_result;
  }

  C.cardiac = { assess: assessCardiovascular };
})(window);
