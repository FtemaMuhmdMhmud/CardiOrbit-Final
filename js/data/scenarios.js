/* ============================================================
   CardiOrbit - mocked scenarios for testing

   Every value here is simulated. The numbers are chosen to be physiologically
   plausible for a crewed spacecraft and to drive the whole pipeline (all six
   modules plus triage), not just the display.

   baseline() is a healthy resting astronaut; each scenario overrides the
   fields that its event changes.
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit = global.CardiOrbit || {};

  function baseline() {
    return {
      /* --- cardiovascular --- */
      heart_rate: 68,
      systolic_bp: 118,
      diastolic_bp: 76,
      ecg_rhythm: 'NORMAL_SINUS_RHYTHM',
      st_abnormality_detected: false,
      pr_interval: 160,
      activity_state: 'REST',
      chest_pain: false,
      dyspnea: false,
      syncope: false,
      presyncope: false,
      hr_signal_valid: true,
      bp_measurement_valid: true,
      ecg_signal_valid: true,
      st_interpretation_valid: true,
      pr_measurement_valid: true,

      /* --- pulmonary --- */
      resp_rate: 14,
      spo2: 98,
      etco2: 38,
      cabin_co2_mmhg: 2.1,
      resp_rate_signal_valid: true,
      spo2_signal_valid: true,
      etco2_signal_valid: true,
      cabin_co2_measurement_valid: true,

      /* --- neurocognitive --- */
      avpu_state: 'ALERT',
      reaction_time_ms: 252,
      baseline_reaction_time: 245,
      cognitive_accuracy_pct: 96,
      baseline_cognitive_accuracy_pct: 97,
      memory_test_accuracy_pct: 94,
      baseline_memory_accuracy_pct: 95,
      sleep_duration_hours: 7.5,
      fatigue_pv_lapses: 1,
      has_headache: false,
      has_visual_blurring: false,

      /* --- musculoskeletal --- */
      back_pain_severity: 0,
      muscle_pain_score: 0,
      daily_exercise_min: 60,
      prescribed_daily_exercise_min: 60,
      is_rest_day: false,
      is_end_of_day_check: true,
      bone_density_drop_pct: 0.3,
      grip_strength_kg: 48,
      baseline_grip_strength: 50,
      has_joint_swelling: false,

      /* --- radiation & cabin environment --- */
      daily_radiation_msv: 0.42,
      previous_cumulative_radiation_msv: 120.0,
      final_daily_radiation_msv: 0.42,
      career_cumulative_effective_dose_msv: 120.42,
      radiation_related_symptoms_reported: false,
      cabin_co2_1h_avg_mmhg: 2.1,
      daily_radiation_signal_valid: true,
      cumulative_dose_measurement_valid: true,
      radiation_symptom_assessment_valid: true,

      /* --- trauma --- */
      bleeding_status: 'NONE',
      suspected_fracture: false,
      head_trauma_flag: false,
      injury_location: 'OTHER',
      injury_type: 'OTHER',
      pain_severity_scale: 0,
      injury_assessment_valid: true
    };
  }

  function withOverrides(overrides) {
    var b = baseline();
    Object.keys(overrides).forEach(function (k) { b[k] = overrides[k]; });
    return b;
  }

  var scenarios = [
    {
      id: 'nominal',
      name: 'Nominal',
      met: 'MET 041:06:12',
      summary: 'Resting crew member, all signals valid, nothing abnormal. Every module should return its no-abnormality code.',
      expected: 'All six modules clear, triage priority 5 GREY, no management protocols.',
      inputs: withOverrides({})
    },
    {
      id: 'hypoxia',
      name: 'Hypoxia',
      met: 'MET 042:19:40',
      summary: 'SpO2 falls to 86 % at rest with compensatory tachypnoea and a falling EtCO2. Heart rate and BP are up.',
      expected: 'Critical hypoxaemia, tachypnoea and hyperventilation pattern; triage priority 1 RED.',
      inputs: withOverrides({
        heart_rate: 108,
        systolic_bp: 126,
        diastolic_bp: 78,
        resp_rate: 26,
        spo2: 86,
        etco2: 32,
        cabin_co2_mmhg: 2.2,
        cabin_co2_1h_avg_mmhg: 2.2,
        reaction_time_ms: 268,
        cognitive_accuracy_pct: 91,
        sleep_duration_hours: 7.0,
        fatigue_pv_lapses: 2,
        daily_radiation_msv: 0.44,
        final_daily_radiation_msv: 0.44,
        career_cumulative_effective_dose_msv: 120.44
      })
    },
    {
      id: 'arrhythmia',
      name: 'Arrhythmia (VT)',
      met: 'MET 043:02:05',
      summary: 'Ventricular tachycardia at 172 bpm with a falling systolic pressure, presyncope and dyspnoea. The PR interval cannot be measured in this rhythm.',
      expected: 'Ventricular tachycardia and very high resting HR, low BP, presyncope; triage priority 1 RED, plus a data-quality alert for the PR interval.',
      inputs: withOverrides({
        heart_rate: 172,
        systolic_bp: 88,
        diastolic_bp: 60,
        ecg_rhythm: 'VENTRICULAR_TACHYCARDIA',
        pr_interval: null,
        pr_measurement_valid: false,
        dyspnea: true,
        presyncope: true,
        resp_rate: 22,
        spo2: 94,
        etco2: 30,
        cabin_co2_mmhg: 2.3,
        cabin_co2_1h_avg_mmhg: 2.3,
        reaction_time_ms: 300,
        cognitive_accuracy_pct: 90,
        daily_radiation_msv: 0.45,
        final_daily_radiation_msv: 0.45,
        career_cumulative_effective_dose_msv: 120.45
      })
    },
    {
      id: 'cabin_co2',
      name: 'Cabin CO2 rise',
      met: 'MET 044:11:27',
      summary: 'Scrubber degradation: cabin CO2 sits at 3.4 mmHg both instantaneously and as a 1-hour average. Headache and mild slowing, no hypoxia yet.',
      expected: 'Cabin CO2 warning (respiratory) and above-target (radiation) plus a headache alert; triage priority 2 ORANGE.',
      inputs: withOverrides({
        heart_rate: 82,
        systolic_bp: 122,
        diastolic_bp: 78,
        resp_rate: 17,
        spo2: 96,
        etco2: 43,
        cabin_co2_mmhg: 3.4,
        cabin_co2_1h_avg_mmhg: 3.4,
        has_headache: true,
        reaction_time_ms: 292,
        cognitive_accuracy_pct: 88,
        sleep_duration_hours: 6.5,
        fatigue_pv_lapses: 2,
        daily_radiation_msv: 0.43,
        final_daily_radiation_msv: 0.43,
        career_cumulative_effective_dose_msv: 120.43
      })
    },
    {
      id: 'radiation',
      name: 'Radiation event (SPE)',
      met: 'MET 045:03:58',
      summary: 'Solar particle event: 8.5 mSv in one day, career dose still far from the limit. Nausea reported, short sleep, mild headache.',
      expected: 'High daily radiation exposure and reported symptoms; triage priority 2 ORANGE with the radiation protection protocol.',
      inputs: withOverrides({
        heart_rate: 96,
        systolic_bp: 118,
        diastolic_bp: 76,
        resp_rate: 16,
        spo2: 97,
        etco2: 37,
        cabin_co2_mmhg: 2.2,
        cabin_co2_1h_avg_mmhg: 2.2,
        has_headache: true,
        sleep_duration_hours: 5.5,
        fatigue_pv_lapses: 3,
        reaction_time_ms: 305,
        cognitive_accuracy_pct: 92,
        daily_radiation_msv: 8.5,
        final_daily_radiation_msv: 8.5,
        previous_cumulative_radiation_msv: 118.4,
        career_cumulative_effective_dose_msv: 126.9,
        radiation_related_symptoms_reported: true
      })
    },
    {
      id: 'trauma',
      name: 'Trauma (haemorrhage)',
      met: 'MET 045:22:31',
      summary: 'Limb laceration with uncontrolled bleeding after a hardware handling event. Shock Index 1.33, suspected fracture, pain 8/10.',
      expected: 'Uncontrolled bleeding and high Shock Index; triage priority 1 RED with the trauma emergency protocol.',
      inputs: withOverrides({
        heart_rate: 128,
        systolic_bp: 96,
        diastolic_bp: 64,
        resp_rate: 22,
        spo2: 96,
        etco2: 32,
        cabin_co2_mmhg: 2.2,
        cabin_co2_1h_avg_mmhg: 2.2,
        bleeding_status: 'UNCONTROLLED',
        suspected_fracture: true,
        injury_location: 'LIMB',
        injury_type: 'LACERATION',
        pain_severity_scale: 8,
        reaction_time_ms: 290,
        cognitive_accuracy_pct: 90,
        daily_radiation_msv: 0.41,
        final_daily_radiation_msv: 0.41,
        career_cumulative_effective_dose_msv: 120.41
      })
    },
    {
      id: 'combined',
      name: 'Combined (triage test)',
      met: 'MET 047:08:14',
      summary: 'Depressurisation drill gone wrong: chest pain with atrial fibrillation, moderate hypoxaemia, reduced consciousness, chest trauma, fatigue and a high radiation day. Designed to populate every triage tier at once.',
      expected: 'Priority 1 RED overall, with alerts in all five tiers and several management protocols.',
      inputs: withOverrides({
        heart_rate: 126,
        systolic_bp: 104,
        diastolic_bp: 66,
        ecg_rhythm: 'ATRIAL_FIBRILLATION',
        pr_interval: null,
        pr_measurement_valid: false,
        chest_pain: true,
        dyspnea: true,
        presyncope: true,
        resp_rate: 24,
        spo2: 90,
        etco2: 34,
        cabin_co2_mmhg: 2.6,
        cabin_co2_1h_avg_mmhg: 2.6,
        avpu_state: 'VOICE',
        reaction_time_ms: 420,
        cognitive_accuracy_pct: 74,
        memory_test_accuracy_pct: 80,
        sleep_duration_hours: 4.5,
        fatigue_pv_lapses: 4,
        has_headache: true,
        has_visual_blurring: true,
        back_pain_severity: 6,
        muscle_pain_score: 4,
        daily_exercise_min: 20,
        prescribed_daily_exercise_min: 45,
        bone_density_drop_pct: 1.4,
        grip_strength_kg: 34,
        baseline_grip_strength: 50,
        has_joint_swelling: true,
        daily_radiation_msv: 2.4,
        final_daily_radiation_msv: 2.4,
        previous_cumulative_radiation_msv: 497.6,
        career_cumulative_effective_dose_msv: 500.0,
        radiation_related_symptoms_reported: true,
        bleeding_status: 'CONTROLLED',
        suspected_fracture: true,
        head_trauma_flag: true,
        injury_location: 'CHEST',
        injury_type: 'BLUNT_TRAUMA',
        pain_severity_scale: 7
      })
    },
    {
      id: 'sensor_dropout',
      name: 'Sensor dropout (data quality)',
      met: 'MET 048:00:42',
      summary: 'Crew member is alert but the wearable dropped out: HR, BP, SpO2, EtCO2 and ECG all report invalid. Cognition tests are missing too.',
      expected: 'No abnormality can be excluded: the headline reads ASSESSMENT INCOMPLETE - MISSING SENSOR DATA instead of a bare priority, with 22 data-quality alerts. Her triage result underneath is still priority 5 GREY.',
      inputs: withOverrides({
        heart_rate: null,
        hr_signal_valid: false,
        bp_measurement_valid: false,
        ecg_signal_valid: false,
        spo2_signal_valid: false,
        etco2_signal_valid: false,
        resp_rate_signal_valid: false,
        reaction_time_ms: null,
        cognitive_accuracy_pct: null,
        memory_test_accuracy_pct: null,
        fatigue_pv_lapses: null,
        daily_radiation_signal_valid: false,
        cumulative_dose_measurement_valid: false,
        radiation_symptom_assessment_valid: false,
        cabin_co2_measurement_valid: false,
        injury_assessment_valid: false
      })
    }
  ];

  C.scenarios = {
    all: scenarios,
    byId: function (id) {
      for (var i = 0; i < scenarios.length; i++) {
        if (scenarios[i].id === id) { return scenarios[i]; }
      }
      return null;
    },
    baseline: baseline
  };
})(window);
