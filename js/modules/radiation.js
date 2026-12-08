/* ============================================================
   Module 4 - RADIATION & CABIN ENVIRONMENT
   Port of "4th-radiation.txt":
     - FUNCTION UPDATE_CUMULATIVE_RADIATION
     - FUNCTION ASSESS_RADIATION_AND_CABIN
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit = global.CardiOrbit || {};
  var common = C.common;
  var addAlert = common.addAlert;
  var addDiagnosis = common.addDiagnosis;
  var isNull = common.isNull;

  /* FUNCTION UPDATE_CUMULATIVE_RADIATION (previous_cumulative, final_daily) */
  function updateCumulativeRadiation(previous_cumulative_radiation_msv, final_daily_radiation_msv) {
    if (isNull(previous_cumulative_radiation_msv) || isNull(final_daily_radiation_msv)) {
      return null;
    }
    if (previous_cumulative_radiation_msv < 0 || final_daily_radiation_msv < 0) {
      return null;
    }
    return previous_cumulative_radiation_msv + final_daily_radiation_msv;
  }

  function assessRadiationAndCabin(inp, cfg) {
    /* ---- 40. Initialize ---- */
    var radiation_result = common.newResult();

    var elevated_daily_radiation = false;
    var high_daily_radiation = false;
    var career_dose_limit_reached = false;
    var high_cabin_co2 = false;

    /* ---- 41. Validate measurement ---- */
    if (isNull(inp.daily_radiation_signal_valid) || inp.daily_radiation_signal_valid === false ||
        isNull(inp.daily_radiation_msv) || inp.daily_radiation_msv < 0) {
      addAlert(radiation_result, 'DAILY_RADIATION_MEASUREMENT_INVALID', 0, 'Daily radiation measurement is unavailable or invalid.');
      radiation_result.assessment_incomplete = true;

    } else {
      /* 41.a. Assess daily radiation exposure */
      if (isNull(cfg.DAILY_RADIATION_WARNING_THRESHOLD_MSV) || isNull(cfg.DAILY_RADIATION_HIGH_THRESHOLD_MSV) ||
          cfg.DAILY_RADIATION_WARNING_THRESHOLD_MSV < 0 ||
          cfg.DAILY_RADIATION_HIGH_THRESHOLD_MSV <= cfg.DAILY_RADIATION_WARNING_THRESHOLD_MSV) {
        addAlert(radiation_result, 'DAILY_RADIATION_THRESHOLDS_UNCONFIGURED', 0, 'Daily radiation thresholds are not configured correctly.');
        radiation_result.assessment_incomplete = true;

      } else if (inp.daily_radiation_msv >= cfg.DAILY_RADIATION_HIGH_THRESHOLD_MSV) {
        addAlert(radiation_result, 'HIGH_DAILY_RADIATION_EXPOSURE', 3, 'Daily radiation exposure reached the configured high threshold. Verify the measurement and follow mission radiation-protection procedures.');
        high_daily_radiation = true;

      } else if (inp.daily_radiation_msv >= cfg.DAILY_RADIATION_WARNING_THRESHOLD_MSV) {
        addAlert(radiation_result, 'ELEVATED_DAILY_RADIATION_EXPOSURE', 2, 'Daily radiation exposure reached the configured warning threshold.');
        elevated_daily_radiation = true;
      }
    }

    /* 41.b Assess cumulative career effective dose */
    if (isNull(inp.cumulative_dose_measurement_valid) || inp.cumulative_dose_measurement_valid === false ||
        isNull(inp.career_cumulative_effective_dose_msv) || inp.career_cumulative_effective_dose_msv < 0) {
      addAlert(radiation_result, 'CUMULATIVE_DOSE_MEASUREMENT_INVALID', 0, 'Cumulative career effective dose is unavailable or invalid.');
      radiation_result.assessment_incomplete = true;

    } else {
      if (isNull(cfg.CAREER_DOSE_LIMIT_MSV) || cfg.CAREER_DOSE_LIMIT_MSV <= 0) {
        addAlert(radiation_result, 'CAREER_DOSE_LIMIT_UNCONFIGURED', 0, 'The applicable career dose limit is not configured.');
        radiation_result.assessment_incomplete = true;

      } else {
        if (inp.career_cumulative_effective_dose_msv >= cfg.CAREER_DOSE_LIMIT_MSV) {
          addAlert(radiation_result, 'CAREER_EFFECTIVE_DOSE_LIMIT_REACHED', 2, 'The configured career effective dose limit has been reached or exceeded. Notify the responsible radiation-protection team.');
          career_dose_limit_reached = true;

        } else if (inp.career_cumulative_effective_dose_msv >= 0.8 * cfg.CAREER_DOSE_LIMIT_MSV) {
          addAlert(radiation_result, 'CAREER_EFFECTIVE_DOSE_APPROACHING_LIMIT', 1, 'Career effective dose has reached at least 80 percent of the configured limit.');
        }
      }
    }

    /* ---- 42. Assess radiation-related symptoms ---- */
    if (isNull(inp.radiation_symptom_assessment_valid) || inp.radiation_symptom_assessment_valid === false ||
        isNull(inp.radiation_related_symptoms_reported)) {
      addAlert(radiation_result, 'RADIATION_SYMPTOM_ASSESSMENT_UNAVAILABLE', 0, 'Radiation-related symptom assessment is unavailable.');
      radiation_result.assessment_incomplete = true;

    } else if (inp.radiation_related_symptoms_reported === true) {
      addDiagnosis(radiation_result, 'RADIATION_RELATED_SYMPTOMS_REPORTED');
      addAlert(radiation_result, 'SYMPTOMS_REQUIRE_MEDICAL_ASSESSMENT', 1, 'Reported symptoms require clinical assessment. Symptoms alone do not establish radiation injury.');
    }

    /* ---- 43. Validate cabin CO2 measurement ---- */
    if (isNull(inp.cabin_co2_measurement_valid) || inp.cabin_co2_measurement_valid === false ||
        isNull(inp.cabin_co2_1h_avg_mmhg) || inp.cabin_co2_1h_avg_mmhg < 0) {
      addAlert(radiation_result, 'CABIN_CO2_MEASUREMENT_INVALID', 0, 'Cabin CO2 1-hour average is unavailable or invalid.');
      radiation_result.assessment_incomplete = true;

    } else {
      /* 43.a. Assess cabin CO2 level */
      if (isNull(cfg.CABIN_CO2_WARNING_THRESHOLD_MMHG) || cfg.CABIN_CO2_WARNING_THRESHOLD_MMHG < 0 ||
          isNull(cfg.CABIN_CO2_HIGH_THRESHOLD_MMHG) ||
          cfg.CABIN_CO2_HIGH_THRESHOLD_MMHG <= cfg.CABIN_CO2_WARNING_THRESHOLD_MMHG) {
        addAlert(radiation_result, 'CABIN_CO2_THRESHOLDS_UNCONFIGURED', 0, 'Cabin CO2 thresholds are not configured correctly.');
        radiation_result.assessment_incomplete = true;

      } else if (inp.cabin_co2_1h_avg_mmhg >= cfg.CABIN_CO2_HIGH_THRESHOLD_MMHG) {
        addDiagnosis(radiation_result, 'HIGH_CABIN_CO2_ENVIRONMENTAL_HAZARD');
        addAlert(radiation_result, 'HIGH_CABIN_CO2_LEVEL', 3, 'Cabin CO2 has reached the configured high threshold. Follow spacecraft environmental-control and crew-safety procedures.');
        high_cabin_co2 = true;

      } else if (inp.cabin_co2_1h_avg_mmhg >= cfg.CABIN_CO2_WARNING_THRESHOLD_MMHG) {
        addDiagnosis(radiation_result, 'ELEVATED_CABIN_CO2_ENVIRONMENTAL_HAZARD');
        addAlert(radiation_result, 'CABIN_CO2_ABOVE_TARGET', 2, 'Cabin CO2 1-hour average is above the configured target.');
      }
    }

    /* ---- 44. Classify radiation findings ---- */
    if (high_daily_radiation === true) {
      addDiagnosis(radiation_result, 'HIGH_DAILY_RADIATION_EXPOSURE_PATTERN');
    } else if (elevated_daily_radiation === true) {
      addDiagnosis(radiation_result, 'ELEVATED_DAILY_RADIATION_EXPOSURE_PATTERN');
    }

    if (career_dose_limit_reached === true) {
      addDiagnosis(radiation_result, 'CAREER_EFFECTIVE_DOSE_LIMIT_REACHED');
    }

    /* ---- 45. Final assessment status ---- */
    if (radiation_result.assessment_incomplete === true) {
      addDiagnosis(radiation_result, 'ASSESSMENT_INCOMPLETE');
      addAlert(radiation_result, 'RADIATION_ENVIRONMENT_ASSESSMENT_INCOMPLETE', 0, 'One or more required measurements or configuration thresholds are missing or invalid.');
    }

    if (radiation_result.diagnosis_list.length === 0 && radiation_result.assessment_incomplete === false) {
      addDiagnosis(radiation_result, 'NO_ABNORMALITY_DETECTED_BY_AVAILABLE_CHECKS');
    }

    radiation_result.elevated_daily_radiation = elevated_daily_radiation;
    radiation_result.high_daily_radiation = high_daily_radiation;
    radiation_result.career_dose_limit_reached = career_dose_limit_reached;
    radiation_result.high_cabin_co2 = high_cabin_co2;
    return radiation_result;
  }

  C.radiation = {
    assess: assessRadiationAndCabin,
    updateCumulativeRadiation: updateCumulativeRadiation
  };
})(window);
