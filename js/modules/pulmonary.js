/* ============================================================
   Module 1b - PULMONARY / RESPIRATORY MONITORING
   Port of "1st-hemodynamics pulmonary.txt" - FUNCTION ASSESS_PULMONARY

   The thresholds (SpO2 88/92/95, EtCO2 35/45/50, respiratory rate 8/12/20/24)
   are copied verbatim. The spec notes these are Earth reference numbers that
   will change in space - they are not tuned here.
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit = global.CardiOrbit || {};
  var common = C.common;
  var addAlert = common.addAlert;
  var addDiagnosis = common.addDiagnosis;
  var isNull = common.isNull;

  function assessPulmonary(inp, cfg) {
    /* ---- 20. Initialize respiratory result ---- */
    var respiratory_result = common.newResult();

    var is_exercise = (inp.activity_state === 'EXERCISE');
    var is_rest = (inp.activity_state === 'REST');
    var is_sleep = (inp.activity_state === 'SLEEP');

    /* ---- 21. Check activity state ---- */
    if (isNull(inp.activity_state)) {
      respiratory_result.assessment_incomplete = true;
      addAlert(respiratory_result, 'ACTIVITY_STATE_UNAVAILABLE', 0, 'Activity state is unavailable; activity-dependent interpretation is limited.');
    } else if (!common.isOneOf(inp.activity_state, common.ACTIVITY_STATES)) {
      respiratory_result.assessment_incomplete = true;
      addAlert(respiratory_result, 'ACTIVITY_STATE_INVALID', 0, 'Activity state value is invalid.');
    } else if (inp.activity_state === 'UNKNOWN') {
      addAlert(respiratory_result, 'ACTIVITY_STATE_UNKNOWN', 0, 'Activity state is unknown; activity-dependent thresholds may not apply.');
    }

    /* ---- 22. Validate respiratory rate ---- */
    if (inp.resp_rate_signal_valid === false || isNull(inp.resp_rate)) {
      respiratory_result.assessment_incomplete = true;
      addAlert(respiratory_result, 'RESP_RATE_UNAVAILABLE', 0, 'Respiratory rate signal is unavailable or invalid.');
    } else if (inp.resp_rate < 0) {
      respiratory_result.assessment_incomplete = true;
      addAlert(respiratory_result, 'RESP_RATE_INVALID', 0, 'Respiratory rate value is invalid.');
    }

    /* ---- 23. Validate SpO2 ---- */
    if (inp.spo2_signal_valid === false || isNull(inp.spo2)) {
      respiratory_result.assessment_incomplete = true;
      addAlert(respiratory_result, 'SPO2_UNAVAILABLE', 0, 'Oxygen saturation signal is unavailable or invalid.');
    } else if (inp.spo2 < 0 || inp.spo2 > 100) {
      respiratory_result.assessment_incomplete = true;
      addAlert(respiratory_result, 'SPO2_INVALID', 0, 'Oxygen saturation must be between 0 and 100 percent.');
    }

    /* ---- 24. Validate EtCO2 ---- */
    if (inp.etco2_signal_valid === false || isNull(inp.etco2)) {
      respiratory_result.assessment_incomplete = true;
      addAlert(respiratory_result, 'ETCO2_UNAVAILABLE', 0, 'End-tidal CO2 measurement is unavailable or invalid.');
    } else if (inp.etco2 < 0) {
      respiratory_result.assessment_incomplete = true;
      addAlert(respiratory_result, 'ETCO2_INVALID', 0, 'End-tidal CO2 value is invalid.');
    }

    /* ---- 25. Assess oxygen saturation ---- */
    if (inp.spo2_signal_valid === true && !isNull(inp.spo2) && inp.spo2 >= 0 && inp.spo2 <= 100) {
      if (inp.spo2 < 88) {
        addDiagnosis(respiratory_result, 'SEVERE_HYPOXEMIA_PATTERN');
        addAlert(respiratory_result, 'CRITICAL_HYPOXEMIA', 3, 'Severely low oxygen saturation; verify signal promptly and initiate urgent assessment.');
      } else if (inp.spo2 < 92) {
        addDiagnosis(respiratory_result, 'LOW_SPO2_PATTERN');
        addAlert(respiratory_result, 'LOW_SPO2', 2, 'Significantly reduced oxygen saturation; prompt assessment required.');
      } else if (inp.spo2 < 95) {
        addDiagnosis(respiratory_result, 'MILDLY_REDUCED_SPO2');
        addAlert(respiratory_result, 'MILDLY_REDUCED_SPO2', 1, 'Oxygen saturation is below the usual adult screening range; interpret in context.');
      }
    }

    /* ---- 26. Assess end-tidal CO2 ----
       the spec deliberately avoids calling this hypercapnia: EtCO2 is end-expiratory
       CO2, not arterial PaCO2, which cannot be measured without blood gas. */
    if (inp.etco2_signal_valid === true && !isNull(inp.etco2) && inp.etco2 >= 0) {
      if (inp.etco2 > 50) {
        addDiagnosis(respiratory_result, 'MARKEDLY_ELEVATED_ETCO2_PATTERN');
        addAlert(respiratory_result, 'HIGH_ETCO2', 3, 'Markedly elevated end-tidal CO2; verify waveform and assess ventilation urgently.');
      } else if (inp.etco2 > 45) {
        addDiagnosis(respiratory_result, 'ELEVATED_ETCO2_PATTERN');
        addAlert(respiratory_result, 'ELEVATED_ETCO2', 2, 'Elevated end-tidal CO2; assess ventilation and clinical context.');
      } else if (inp.etco2 < 35) {
        addDiagnosis(respiratory_result, 'LOW_ETCO2_PATTERN');
        addAlert(respiratory_result, 'LOW_ETCO2', 1, 'Low end-tidal CO2; assess ventilation, perfusion, and measurement quality.');
      }
    }

    /* ---- 27. Assess respiratory rate ---- */
    if (inp.resp_rate_signal_valid === true && !isNull(inp.resp_rate) && inp.resp_rate >= 0) {
      if (is_rest) {
        if (inp.resp_rate === 0) {
          addDiagnosis(respiratory_result, 'POSSIBLE_APNEA_OR_SIGNAL_FAILURE');
          addAlert(respiratory_result, 'RESPIRATION_NOT_DETECTED', 3, 'No breaths detected; immediately verify the signal and assess respiratory status.');
        } else if (inp.resp_rate < 8) {
          addDiagnosis(respiratory_result, 'SEVERELY_LOW_RESPIRATORY_RATE');
          addAlert(respiratory_result, 'SEVERELY_LOW_RESP_RATE', 3, 'Severely low respiratory rate at rest; urgent assessment required.');
        } else if (inp.resp_rate < 12 || inp.resp_rate > 20) {
          addDiagnosis(respiratory_result, 'ABNORMAL_RESTING_RESPIRATORY_RATE');
          addAlert(respiratory_result, 'ABNORMAL_RESTING_RESP_RATE', 1, 'Respiratory rate is outside the usual adult resting range.');
        }

      } else if (is_sleep) {
        if (inp.resp_rate === 0) {
          addDiagnosis(respiratory_result, 'POSSIBLE_APNEA_OR_SIGNAL_FAILURE');
          addAlert(respiratory_result, 'RESPIRATION_NOT_DETECTED', 3, 'No breaths detected during sleep; verify the signal and assess promptly.');
        } else if (inp.resp_rate < 8) {
          addDiagnosis(respiratory_result, 'LOW_RESPIRATORY_RATE_DURING_SLEEP');
          addAlert(respiratory_result, 'LOW_SLEEP_RESP_RATE', 2, 'Low respiratory rate during sleep; assess duration, waveform, and oxygenation.');
        } else if (inp.resp_rate < 10) {
          addDiagnosis(respiratory_result, 'POSSIBLY_LOW_SLEEP_RESPIRATORY_RATE');
          addAlert(respiratory_result, 'POSSIBLY_LOW_SLEEP_RESP_RATE', 1, 'Low respiratory rate during sleep; interpret using sleep-specific reference data.');
        }
        /* note: sleeping respiratory rate is normally lower; the exact
           spaceflight reference numbers are unknown, so these are conservative */

      } else if (is_exercise) {
        if (inp.resp_rate === 0) {
          addDiagnosis(respiratory_result, 'POSSIBLE_APNEA_OR_SIGNAL_FAILURE');
          addAlert(respiratory_result, 'RESPIRATION_NOT_DETECTED', 3, 'No breaths detected during exercise; verify the signal and assess immediately.');
        } else if (inp.resp_rate < 8) {
          addDiagnosis(respiratory_result, 'ABNORMALLY_LOW_RESPIRATORY_RATE_DURING_EXERCISE');
          addAlert(respiratory_result, 'LOW_RESP_RATE_DURING_EXERCISE', 3, 'Unexpectedly low respiratory rate during exercise; verify the signal and assess.');
        }

      } else if (inp.activity_state === 'UNKNOWN') {
        addAlert(respiratory_result, 'RESP_RATE_ACTIVITY_CONTEXT_UNAVAILABLE', 0, 'Respiratory rate was measured, but activity context is unavailable.');
      }
    }

    /* ---- 28. Assess cabin CO2 ----
       the cabin sensor is independent of the crew member's EtCO2, and the
       warning threshold is set by the mission, not by this module. */
    if (isNull(inp.cabin_co2_measurement_valid) || inp.cabin_co2_measurement_valid === false || isNull(inp.cabin_co2_mmhg)) {
      respiratory_result.assessment_incomplete = true;
      addAlert(respiratory_result, 'CABIN_CO2_UNAVAILABLE', 0, 'Cabin CO2 measurement is unavailable or invalid.');
    } else if (inp.cabin_co2_mmhg < 0) {
      respiratory_result.assessment_incomplete = true;
      addAlert(respiratory_result, 'CABIN_CO2_INVALID', 0, 'Cabin CO2 value is invalid.');
    } else if (isNull(cfg.CABIN_CO2_WARNING_THRESHOLD) || cfg.CABIN_CO2_WARNING_THRESHOLD <= 0) {
      respiratory_result.assessment_incomplete = true;
      addAlert(respiratory_result, 'CABIN_CO2_THRESHOLD_UNCONFIGURED', 0, 'Cabin CO2 warning threshold is missing or invalid.');
    } else if (inp.cabin_co2_mmhg >= cfg.CABIN_CO2_WARNING_THRESHOLD) {
      addDiagnosis(respiratory_result, 'POSSIBLE_ELEVATED_CABIN_CO2');
      addAlert(respiratory_result, 'CABIN_CO2_WARNING', 3, 'Cabin CO2 has reached or exceeded the mission-configured warning threshold. Follow spacecraft environmental safety procedures.');
    }

    /* ---- 29. Assess combined respiratory patterns ---- */

    /* 29.a Low SpO2 with rapid breathing */
    if (inp.spo2_signal_valid === true && !isNull(inp.spo2) && inp.spo2 >= 0 && inp.spo2 < 92 &&
        inp.resp_rate_signal_valid === true && !isNull(inp.resp_rate) && inp.resp_rate > 20 &&
        inp.activity_state === 'REST') {
      addDiagnosis(respiratory_result, 'LOW_SPO2_WITH_TACHYPNEA_PATTERN');
      addAlert(respiratory_result, 'HYPOXEMIA_WITH_TACHYPNEA', 2, 'Reduced oxygen saturation with rapid breathing at rest; prompt respiratory assessment required.');
    }

    /* 29.b Possible hypoventilation pattern */
    if (inp.resp_rate_signal_valid === true && !isNull(inp.resp_rate) && inp.resp_rate > 0 && inp.resp_rate < 12 &&
        inp.etco2_signal_valid === true && !isNull(inp.etco2) && inp.etco2 > 45) {
      addDiagnosis(respiratory_result, 'POSSIBLE_HYPOVENTILATION_PATTERN');
      addAlert(respiratory_result, 'POSSIBLE_HYPOVENTILATION', 2, 'Low respiratory rate with elevated EtCO2; assess ventilation and verify measurement quality.');
    }

    /* 29.c Possible hyperventilation pattern */
    if (inp.resp_rate_signal_valid === true && !isNull(inp.resp_rate) && inp.resp_rate > 24 &&
        inp.etco2_signal_valid === true && !isNull(inp.etco2) && inp.etco2 < 35 &&
        (is_rest || inp.activity_state === 'UNKNOWN')) {
      addDiagnosis(respiratory_result, 'POSSIBLE_HYPERVENTILATION_PATTERN');
      addAlert(respiratory_result, 'POSSIBLE_HYPERVENTILATION', 1, 'Rapid breathing with low EtCO2; assess symptoms, activity context, and other possible causes.');
    }

    /* ---- 210. Final assessment ---- */
    if (respiratory_result.assessment_incomplete === true) {
      addDiagnosis(respiratory_result, 'RESPIRATORY_ASSESSMENT_INCOMPLETE');
    }

    if (respiratory_result.diagnosis_list.length === 0) {
      addDiagnosis(respiratory_result, 'NO_ABNORMALITY_DETECTED_BY_AVAILABLE_CHECKS');
    }

    /* ---- 211. Return ---- */
    respiratory_result.is_rest = is_rest;
    respiratory_result.is_sleep = is_sleep;
    respiratory_result.is_exercise = is_exercise;
    return respiratory_result;
  }

  C.pulmonary = { assess: assessPulmonary };
})(window);
