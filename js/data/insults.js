/* ============================================================
   CardiOrbit - insult catalogue and combination builder

   The clinical engine is untouched: the seven modules and the integrated
   triage still decide everything. This file only composes the *inputs* they
   receive: a crew baseline from the intake form, plus any number of insults
   at a chosen severity.

   Combination rules, so two people never get the same physiology by accident:
     - numeric vitals combine worst-wins. The lowest SpO2, the lowest
       systolic pressure, the highest heart rate among the chosen insults is
       what the engine sees.
     - flags and enums are set by whichever insults own them; a later insult
       never clears an earlier one.
     - nothing here invents a threshold. Every number lands on an input the
       modules already read, so the triage result falls out of the same rules.
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit = global.CardiOrbit || {};

  /* ---- worst-wins helpers ---- */
  function low(i, k, v) {
    if (i[k] === null || i[k] === undefined || v < i[k]) { i[k] = v; }
  }
  function high(i, k, v) {
    if (i[k] === null || i[k] === undefined || v > i[k]) { i[k] = v; }
  }
  function set(i, k, v) { i[k] = v; }

  var INSULTS = [
    {
      id: 'rhythm',
      icon: 'heart',
      name: 'Rhythm storm',
      blurb: 'The heart\u2019s electrical rhythm goes wrong.',
      system: 'Cardiovascular',
      levels: [
        { label: 'Mild', text: 'Frequent extra beats (PVC), heart rate up a little.' },
        { label: 'Moderate', text: 'Ventricular tachycardia at 165 bpm, pressure falling.' },
        { label: 'Severe', text: 'Torsades de pointes at 190 bpm, low pressure, near-fainting.' }
      ],
      apply: function (i, sev, b) {
        if (sev === 1) {
          set(i, 'ecg_rhythm', 'PVC');
          high(i, 'heart_rate', b.restHr + 14);
        } else if (sev === 2) {
          set(i, 'ecg_rhythm', 'VENTRICULAR_TACHYCARDIA');
          high(i, 'heart_rate', 165);
          low(i, 'systolic_bp', b.sbp - 24);
          low(i, 'diastolic_bp', b.dbp - 14);
          set(i, 'pr_interval', null);
          set(i, 'pr_measurement_valid', false);
          set(i, 'dyspnea', true);
          set(i, 'presyncope', true);
        } else if (sev === 3) {
          set(i, 'ecg_rhythm', 'TORSADES_DE_POINTES');
          high(i, 'heart_rate', 190);
          low(i, 'systolic_bp', b.sbp - 34);
          low(i, 'diastolic_bp', b.dbp - 20);
          set(i, 'pr_interval', null);
          set(i, 'pr_measurement_valid', false);
          set(i, 'dyspnea', true);
          set(i, 'presyncope', true);
          set(i, 'chest_pain', true);
        }
      }
    },
    {
      id: 'hypoxia',
      icon: 'lungs',
      name: 'Oxygen leak',
      blurb: 'Cabin oxygen falls and breathing has to work harder.',
      system: 'Pulmonary',
      levels: [
        { label: 'Mild', text: 'SpO2 93 %, breathing a little faster.' },
        { label: 'Moderate', text: 'SpO2 89 %, tachypnoea, CO2 blown off.' },
        { label: 'Severe', text: 'SpO2 84 %, severe breathlessness, tachycardia.' }
      ],
      apply: function (i, sev, b) {
        if (sev === 1) {
          low(i, 'spo2', 93);
          high(i, 'resp_rate', 17);
        } else if (sev === 2) {
          low(i, 'spo2', 89);
          high(i, 'resp_rate', 23);
          low(i, 'etco2', 34);
          high(i, 'heart_rate', b.restHr + 18);
          set(i, 'dyspnea', true);
        } else if (sev === 3) {
          low(i, 'spo2', 84);
          high(i, 'resp_rate', 28);
          low(i, 'etco2', 30);
          high(i, 'heart_rate', b.restHr + 34);
          set(i, 'dyspnea', true);
          set(i, 'presyncope', true);
        }
      }
    },
    {
      id: 'bleeding',
      icon: 'drop',
      name: 'Bleeding',
      blurb: 'A wound keeps losing blood.',
      system: 'Injury',
      levels: [
        { label: 'Mild', text: 'Minor bleeding from a limb wound, sore.' },
        { label: 'Moderate', text: 'Bleeding controlled, deep laceration, pain 5 of 10.' },
        { label: 'Severe', text: 'Uncontrolled bleeding, penetrating abdominal wound, pain 8 of 10.' }
      ],
      apply: function (i, sev, b) {
        if (sev === 1) {
          set(i, 'bleeding_status', 'MINOR');
          set(i, 'injury_location', 'LIMB');
          set(i, 'injury_type', 'LACERATION');
          high(i, 'pain_severity_scale', 2);
        } else if (sev === 2) {
          set(i, 'bleeding_status', 'CONTROLLED');
          set(i, 'injury_location', 'LIMB');
          set(i, 'injury_type', 'LACERATION');
          high(i, 'pain_severity_scale', 5);
          high(i, 'heart_rate', b.restHr + 14);
        } else if (sev === 3) {
          set(i, 'bleeding_status', 'UNCONTROLLED');
          set(i, 'injury_location', 'ABDOMEN');
          set(i, 'injury_type', 'PENETRATING');
          high(i, 'pain_severity_scale', 8);
          high(i, 'heart_rate', b.restHr + 38);
          low(i, 'systolic_bp', b.sbp - 20);
          low(i, 'diastolic_bp', b.dbp - 12);
        }
      }
    },
    {
      id: 'head',
      icon: 'head',
      name: 'Knock to the head',
      blurb: 'A blunt impact to the skull.',
      system: 'Neurocognitive',
      levels: [
        { label: 'Mild', text: 'Head struck, headache, no loss of awareness.' },
        { label: 'Moderate', text: 'Responds to voice, slowed reactions, memory gaps.' },
        { label: 'Severe', text: 'Responds only to pain, disoriented, blurred vision.' }
      ],
      apply: function (i, sev, b) {
        set(i, 'head_trauma_flag', true);
        set(i, 'injury_location', 'HEAD');
        if (i.injury_type === 'OTHER') { set(i, 'injury_type', 'BLUNT_TRAUMA'); }
        if (sev === 1) {
          set(i, 'has_headache', true);
          high(i, 'pain_severity_scale', 3);
          high(i, 'reaction_time_ms', Math.round(b.baselineReaction * 1.10));
        } else if (sev === 2) {
          set(i, 'avpu_state', 'VOICE');
          set(i, 'has_headache', true);
          high(i, 'pain_severity_scale', 5);
          high(i, 'reaction_time_ms', Math.round(b.baselineReaction * 1.30));
          low(i, 'memory_test_accuracy_pct', 84);
        } else if (sev === 3) {
          set(i, 'avpu_state', 'PAIN');
          set(i, 'has_headache', true);
          set(i, 'has_visual_blurring', true);
          high(i, 'pain_severity_scale', 6);
          high(i, 'reaction_time_ms', Math.round(b.baselineReaction * 1.60));
          low(i, 'cognitive_accuracy_pct', 70);
          low(i, 'memory_test_accuracy_pct', 70);
        }
      }
    },
    {
      id: 'cognition',
      icon: 'brain',
      name: 'Cognitive fog',
      blurb: 'Thinking, attention and memory slow down.',
      system: 'Neurocognitive',
      levels: [
        { label: 'Mild', text: 'Reactions 12 % slower than baseline.' },
        { label: 'Moderate', text: 'Accuracy down 8 points, lapses on the vigilance test.' },
        { label: 'Severe', text: 'Accuracy down 20 points, memory failing, very slow reactions.' }
      ],
      apply: function (i, sev, b) {
        if (sev === 1) {
          high(i, 'reaction_time_ms', Math.round(b.baselineReaction * 1.12));
          low(i, 'cognitive_accuracy_pct', 92);
        } else if (sev === 2) {
          high(i, 'reaction_time_ms', Math.round(b.baselineReaction * 1.30));
          low(i, 'cognitive_accuracy_pct', 84);
          low(i, 'memory_test_accuracy_pct', 82);
          high(i, 'fatigue_pv_lapses', 4);
        } else if (sev === 3) {
          high(i, 'reaction_time_ms', Math.round(b.baselineReaction * 1.55));
          low(i, 'cognitive_accuracy_pct', 72);
          low(i, 'memory_test_accuracy_pct', 70);
          high(i, 'fatigue_pv_lapses', 6);
        }
      }
    },
    {
      id: 'sleep',
      icon: 'moon',
      name: 'Sleep debt',
      blurb: 'Almost no sleep for two days.',
      system: 'Neurocognitive',
      levels: [
        { label: 'Mild', text: 'Six hours, a couple of lapses.' },
        { label: 'Moderate', text: 'Four and a half hours, vigilance slipping.' },
        { label: 'Severe', text: 'Three hours, headache, six lapses.' }
      ],
      apply: function (i, sev) {
        if (sev === 1) {
          low(i, 'sleep_duration_hours', 6.0);
          high(i, 'fatigue_pv_lapses', 2);
        } else if (sev === 2) {
          low(i, 'sleep_duration_hours', 4.5);
          high(i, 'fatigue_pv_lapses', 4);
        } else if (sev === 3) {
          low(i, 'sleep_duration_hours', 3.0);
          high(i, 'fatigue_pv_lapses', 6);
          set(i, 'has_headache', true);
        }
      }
    },
    {
      id: 'radiation',
      icon: 'radiation',
      name: 'Radiation exposure',
      blurb: 'A solar particle event dumps dose into the cabin.',
      system: 'Radiation',
      levels: [
        { label: 'Mild', text: '1.4 mSv in a day, above the daily warning line.' },
        { label: 'Moderate', text: '4 mSv in a day, nausea and headache reported.' },
        { label: 'Severe', text: '9 mSv in a day, symptoms reported, headache.' }
      ],
      apply: function (i, sev) {
        if (sev === 1) {
          high(i, 'daily_radiation_msv', 1.4);
          high(i, 'final_daily_radiation_msv', 1.4);
        } else if (sev === 2) {
          high(i, 'daily_radiation_msv', 4.0);
          high(i, 'final_daily_radiation_msv', 4.0);
          set(i, 'radiation_related_symptoms_reported', true);
          set(i, 'has_headache', true);
        } else if (sev === 3) {
          high(i, 'daily_radiation_msv', 9.0);
          high(i, 'final_daily_radiation_msv', 9.0);
          set(i, 'radiation_related_symptoms_reported', true);
          set(i, 'has_headache', true);
        }
      }
    },
    {
      id: 'co2',
      icon: 'cloud',
      name: 'Scrubber trouble',
      blurb: 'The CO2 scrubber degrades and cabin CO2 climbs.',
      system: 'Cabin environment',
      levels: [
        { label: 'Mild', text: '3.2 mmHg, just over the warning line.' },
        { label: 'Moderate', text: '3.8 mmHg, headache starts.' },
        { label: 'Severe', text: '4.6 mmHg, over the high line, headache and slowing.' }
      ],
      apply: function (i, sev) {
        if (sev === 1) {
          high(i, 'cabin_co2_mmhg', 3.2);
          high(i, 'cabin_co2_1h_avg_mmhg', 3.2);
        } else if (sev === 2) {
          high(i, 'cabin_co2_mmhg', 3.8);
          high(i, 'cabin_co2_1h_avg_mmhg', 3.8);
          set(i, 'has_headache', true);
        } else if (sev === 3) {
          high(i, 'cabin_co2_mmhg', 4.6);
          high(i, 'cabin_co2_1h_avg_mmhg', 4.6);
          set(i, 'has_headache', true);
          high(i, 'resp_rate', 18);
          low(i, 'cognitive_accuracy_pct', 88);
        }
      }
    },
    {
      id: 'bone',
      icon: 'bone',
      name: 'Bone and muscle loss',
      blurb: 'Months in microgravity take their toll.',
      system: 'Musculoskeletal',
      levels: [
        { label: 'Mild', text: 'Bone density down 1.2 % per 30 days, grip a little weaker.' },
        { label: 'Moderate', text: '2.2 % per 30 days, grip 40 kg, muscle pain.' },
        { label: 'Severe', text: '3.4 % per 30 days, grip 33 kg, back and muscle pain.' }
      ],
      apply: function (i, sev, b) {
        if (sev === 1) {
          high(i, 'bone_density_drop_pct', 1.2);
          low(i, 'grip_strength_kg', b.gripKg - 3);
        } else if (sev === 2) {
          high(i, 'bone_density_drop_pct', 2.2);
          low(i, 'grip_strength_kg', b.gripKg - 8);
          high(i, 'muscle_pain_score', 3);
        } else if (sev === 3) {
          high(i, 'bone_density_drop_pct', 3.4);
          low(i, 'grip_strength_kg', b.gripKg - 15);
          high(i, 'muscle_pain_score', 5);
          high(i, 'back_pain_severity', 5);
        }
      }
    },
    {
      id: 'impact',
      icon: 'bandage',
      name: 'Impact injury',
      blurb: 'A hard landing, or a strike against structure.',
      system: 'Injury',
      levels: [
        { label: 'Mild', text: 'Limb struck, possible fracture, pain 4 of 10.' },
        { label: 'Moderate', text: 'Fracture suspected, pain 7 of 10, heart rate up.' },
        { label: 'Severe', text: 'Chest impact, pain 9 of 10, controlled bleeding, pressure down.' }
      ],
      apply: function (i, sev, b) {
        if (sev === 1) {
          set(i, 'suspected_fracture', true);
          set(i, 'injury_location', 'LIMB');
          set(i, 'injury_type', 'BLUNT_TRAUMA');
          high(i, 'pain_severity_scale', 4);
        } else if (sev === 2) {
          set(i, 'suspected_fracture', true);
          set(i, 'injury_location', 'LIMB');
          set(i, 'injury_type', 'BLUNT_TRAUMA');
          high(i, 'pain_severity_scale', 7);
          high(i, 'heart_rate', b.restHr + 12);
        } else if (sev === 3) {
          set(i, 'suspected_fracture', true);
          set(i, 'injury_location', 'CHEST');
          set(i, 'injury_type', 'BLUNT_TRAUMA');
          high(i, 'pain_severity_scale', 9);
          high(i, 'heart_rate', b.restHr + 26);
          low(i, 'systolic_bp', b.sbp - 16);
          if (i.bleeding_status === 'NONE' || i.bleeding_status === 'MINOR') {
            set(i, 'bleeding_status', 'CONTROLLED');
          }
        }
      }
    },
    {
      id: 'sensors',
      icon: 'signal',
      name: 'Sensor dropout',
      blurb: 'The wearable stops reporting, so some numbers are simply missing.',
      system: 'Data quality',
      levels: [
        { label: 'Mild', text: 'Oxygen and CO2 sensors drop out.' },
        { label: 'Moderate', text: 'Heart rate and blood pressure join them.' },
        { label: 'Severe', text: 'Everything drops out: vitals, ECG, cognition.' }
      ],
      apply: function (i, sev) {
        set(i, 'spo2_signal_valid', false);
        set(i, 'etco2_signal_valid', false);
        if (sev >= 2) {
          set(i, 'hr_signal_valid', false);
          set(i, 'bp_measurement_valid', false);
          set(i, 'heart_rate', null);
          set(i, 'systolic_bp', null);
          set(i, 'diastolic_bp', null);
        }
        if (sev >= 3) {
          set(i, 'ecg_signal_valid', false);
          set(i, 'st_interpretation_valid', false);
          set(i, 'resp_rate_signal_valid', false);
          set(i, 'reaction_time_ms', null);
          set(i, 'cognitive_accuracy_pct', null);
          set(i, 'memory_test_accuracy_pct', null);
          set(i, 'fatigue_pv_lapses', null);
          set(i, 'daily_radiation_signal_valid', false);
          set(i, 'cumulative_dose_measurement_valid', false);
          set(i, 'radiation_symptom_assessment_valid', false);
          set(i, 'cabin_co2_measurement_valid', false);
          set(i, 'injury_assessment_valid', false);
        }
      }
    }
  ];

  var BY_ID = {};
  INSULTS.forEach(function (ins) { BY_ID[ins.id] = ins; });

  /* ---- crew baseline ---- */

  var DEFAULT_PROFILE = {
    name: '',
    role: 'Mission specialist',
    missionDay: 42,
    restHr: 68,
    sbp: 118,
    dbp: 76,
    sleepH: 7.5,
    exerciseMin: 60,
    priorDose: 120,
    gripKg: 48
  };

  function normaliseProfile(p) {
    var out = {};
    Object.keys(DEFAULT_PROFILE).forEach(function (k) {
      var v = (p && p[k] !== undefined && p[k] !== null && p[k] !== '') ? p[k] : DEFAULT_PROFILE[k];
      if (typeof DEFAULT_PROFILE[k] === 'number') {
        v = Number(v);
        if (!isFinite(v)) { v = DEFAULT_PROFILE[k]; }
      }
      out[k] = v;
    });
    return out;
  }

  function baselineInputs(profile) {
    var p = normaliseProfile(profile);
    var i = C.scenarios.baseline();
    i.heart_rate = p.restHr;
    i.systolic_bp = p.sbp;
    i.diastolic_bp = p.dbp;
    i.sleep_duration_hours = p.sleepH;
    i.daily_exercise_min = p.exerciseMin;
    i.prescribed_daily_exercise_min = p.exerciseMin;
    i.previous_cumulative_radiation_msv = p.priorDose;
    i.career_cumulative_effective_dose_msv = p.priorDose + i.daily_radiation_msv;
    i.grip_strength_kg = p.gripKg;
    i.baseline_grip_strength = p.gripKg;
    return i;
  }

  /* ---- composition ---- */

  function compose(profile, selection, configOverrides) {
    var p = normaliseProfile(profile);
    var inputs = baselineInputs(p);
    var baseline = {
      restHr: p.restHr,
      sbp: p.sbp,
      dbp: p.dbp,
      gripKg: p.gripKg,
      baselineReaction: inputs.baseline_reaction_time
    };

    var active = [];
    INSULTS.forEach(function (ins) {
      var sev = selection && selection[ins.id];
      if (!sev) { return; }
      sev = Math.max(1, Math.min(3, Number(sev)));
      ins.apply(inputs, sev, baseline);
      active.push({ id: ins.id, severity: sev, insult: ins });
    });

    var out = C.orchestrator.runPipeline(inputs, configOverrides || {});
    return { profile: p, inputs: inputs, out: out, active: active };
  }

  var PRESETS = [
    { id: 'quiet', name: 'Quiet shift', selection: {} },
    {
      id: 'tired', name: 'Long week',
      selection: { sleep: 2, cognition: 2, co2: 1 }
    },
    {
      id: 'spec-example', name: 'The bad day I planned',
      selection: { rhythm: 3, bleeding: 2, cognition: 2, radiation: 2, head: 2 }
    },
    {
      id: 'worst', name: 'Everything at once',
      selection: { rhythm: 3, hypoxia: 3, bleeding: 3, head: 3, radiation: 3, co2: 3, bone: 2 }
    }
  ];

  C.insults = {
    list: INSULTS,
    byId: function (id) { return BY_ID[id] || null; },
    compose: compose,
    baselineInputs: baselineInputs,
    normaliseProfile: normaliseProfile,
    PRESETS: PRESETS,
    DEFAULT_PROFILE: DEFAULT_PROFILE
  };
})(window);
