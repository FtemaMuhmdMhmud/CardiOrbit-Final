/* ============================================================
   CardiOrbit - steps for each management protocol, branched

   Written from the crew surgeon's own description of what the protocols
   cover. Guidance only, not a treatment protocol: no doses, no timings, no
   numbers, and no decision the crew cannot make on their own. Every line
   observes, monitors, repeats a measurement, protects, or hands over.

   Shape:
     frame       the survey lines, shown once at the top of the panel
     escalation  the closing lines of every protocol block
     protocols[NAME].branches[]  one branch per condition cluster;
                 codes lists the alert codes that select it, or
                 codeContains lists substrings for families of codes.
   The panel shows a branch only when one of its codes fired, and a code
   that matches two branches stays with the first one listed.

   Code coverage is checked against the modules: every alert code the
   engine can emit routes to exactly one branch.
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit = global.CardiOrbit || {};

  C.protocolSteps = {
    frame: {
      title: 'Shared first steps',
      lines: [
        'Primary survey: airway, breathing, circulation, disability, exposure.',
        'Secondary survey.',
        'Assess the findings the engine reported.',
      ],
      appliesLine: 'Applies to every protocol below except Data Quality.'
    },

    escalation: {
      withImaging: [
        'Call the doctors by telemedicine and hand over what you found.',
        'Offer them the imaging: CT, MRI or ultrasound, whichever they decide.',
      ],
      handover: [
        'Call the doctors by telemedicine and hand over the reading to them and to the ground.'
      ]
    },

    protocols: {
      'CARDIAC_ASSESSMENT_PROTOCOL': {
        escalation: 'withImaging',
        branches: [
          {
            label: 'a life-threatening rhythm',
            codes: ['LIFE_THREATENING_RHYTHM', 'VENTRICULAR_TACHYCARDIA', 'HIGH_GRADE_AV_BLOCK'],
            lines: [
              'Keep the crew member still and do not leave them alone.',
              'Watch the rhythm and the pulse without a break.',
              'Repeat the blood pressure and the oxygen reading.',
              'Hand over to the doctors now.',
            ]
          },
          {
            label: 'a suspected ischaemic event',
            codes: ['ST_SEGMENT_ABNORMALITY', 'CHEST_PAIN'],
            lines: [
              'Rest the crew member and keep them still.',
              'Monitor the rhythm, the heart rate and the blood pressure.',
              'Repeat the ECG and ask about the chest pain again.',
              'Record what the crew member reports about the pain.',
            ]
          },
          {
            label: 'low blood pressure or fainting',
            codes: ['CRITICALLY_LOW_BP', 'LOW_BP', 'SYNCOPE'],
            lines: [
              'Keep the crew member lying down and do not let them stand.',
              'Check the pulse, the breathing and the level of response.',
              'Repeat the blood pressure.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'a very slow or very fast heart rate',
            codes: ['CRITICALLY_LOW_HR', 'VERY_HIGH_RESTING_HR'],
            lines: [
              'Confirm the sensor is on and repeat the reading.',
              'Monitor the rhythm alongside the heart rate.',
              'Ask about dizziness, chest discomfort and breathlessness.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'an abnormal rhythm on the ECG',
            codes: ['SIGNIFICANT_ARRHYTHMIA'],
            lines: [
              'Repeat the ECG reading.',
              'Monitor the rhythm and the heart rate.',
              'Record what the crew member reports.',
              'Hand over to the doctors.',
            ]
          },
        ]
      },
      'CARDIAC_MONITORING_PROTOCOL': {
        escalation: 'withImaging',
        branches: [
          {
            label: 'the blood pressure reading is high',
            codes: ['HIGH_BP_READING', 'ELEVATED_BP_READING'],
            lines: [
              'Repeat the blood pressure at rest.',
              'Monitor the reading over the shift.',
              'Hand over if it stays high.',
            ]
          },
          {
            label: 'the heart rate is outside the resting range',
            codes: ['LOW_RESTING_HR', 'HIGH_RESTING_HR'],
            lines: [
              'Confirm the activity state and repeat the heart rate.',
              'Monitor the rhythm.',
              'Hand over if it stays out of range.',
            ]
          },
          {
            label: 'a very low heart rate during sleep',
            codes: ['VERY_LOW_HR_DURING_SLEEP'],
            lines: [
              'Confirm the sensor and repeat the reading in the same state.',
              'Monitor through the sleep period.',
              'Hand over the finding.',
            ]
          },
          {
            label: 'an ECG abnormality, breathlessness or near-fainting',
            codes: ['OTHER_ECG_ABNORMALITY', 'PROLONGED_PR_INTERVAL', 'DYSPNEA', 'PRESYNCOPE'],
            lines: [
              'Repeat the ECG.',
              'Monitor the breathing and the rhythm.',
              'Hand over to the doctors.',
            ]
          },
        ]
      },
      'RESPIRATORY_ASSESSMENT_PROTOCOL': {
        escalation: 'withImaging',
        branches: [
          {
            label: 'breathing is not detected or the oxygen is critically low',
            codes: ['RESPIRATION_NOT_DETECTED', 'CRITICAL_HYPOXEMIA', 'SEVERELY_LOW_RESP_RATE'],
            lines: [
              'Check the level of response and check the sensor.',
              'Watch the breathing and the oxygen reading without a break.',
              'Repeat the reading with the sensor confirmed.',
              'Hand over to the doctors now.',
            ]
          },
          {
            label: 'the oxygen is low',
            codes: ['LOW_SPO2', 'HYPOXEMIA_WITH_TACHYPNEA', 'MILDLY_REDUCED_SPO2'],
            lines: [
              'Repeat the oxygen reading.',
              'Monitor the breathing rate and the effort of breathing.',
              'Ask about breathlessness.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'the carbon dioxide at the mouth is raised',
            codes: ['HIGH_ETCO2', 'ELEVATED_ETCO2', 'POSSIBLE_HYPOVENTILATION'],
            lines: [
              'Repeat the CO2 reading.',
              'Monitor the breathing rate and the level of response.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'the breathing is fast or deep with low CO2',
            codes: ['POSSIBLE_HYPERVENTILATION', 'LOW_ETCO2'],
            lines: [
              'Repeat the reading.',
              'Monitor the breathing rate.',
              'Record what the crew member reports.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'the breathing rate is abnormal for the activity',
            codes: ['ABNORMAL_RESTING_RESP_RATE', 'LOW_SLEEP_RESP_RATE', 'POSSIBLY_LOW_SLEEP_RESP_RATE', 'LOW_RESP_RATE_DURING_EXERCISE'],
            lines: [
              'Repeat the reading in the same activity state.',
              'Monitor over the shift.',
              'Hand over if it repeats.',
            ]
          },
        ]
      },
      'CABIN_CO2_SAFETY_PROTOCOL': {
        escalation: 'handover',
        branches: [
          {
            label: 'the cabin CO2 is above the warning line',
            codes: ['CABIN_CO2_WARNING'],
            lines: [
              'Confirm the cabin CO2 reading.',
              'Monitor the crew for headache, drowsiness and breathlessness.',
              'Repeat the cabin reading.',
              'Hand over to the doctors and the ground.',
            ]
          },
          {
            label: 'the cabin CO2 reading is missing, invalid or has no threshold',
            codes: ['CABIN_CO2_UNAVAILABLE', 'CABIN_CO2_INVALID', 'CABIN_CO2_THRESHOLD_UNCONFIGURED'],
            lines: [
              'Treat the cabin air as unassessed, not as safe.',
              'Monitor the crew for symptoms.',
              'Hand over to the ground so the reading or the threshold is restored.',
            ]
          },
        ]
      },
      'TRAUMA_EMERGENCY_PROTOCOL': {
        escalation: 'withImaging',
        branches: [
          {
            label: 'the bleeding is not controlled',
            codes: ['UNCONTROLLED_BLEEDING'],
            lines: [
              'Press on the wound and keep pressing.',
              'Keep the crew member still.',
              'Monitor the pulse, the blood pressure and the level of response.',
              'Hand over to the doctors now.',
            ]
          },
          {
            label: 'the shock index is high',
            codes: ['HIGH_SHOCK_INDEX'],
            lines: [
              'Keep the crew member still and lying down.',
              'Repeat the pulse and the blood pressure.',
              'Monitor the level of response.',
              'Hand over to the doctors now.',
            ]
          },
          {
            label: 'a penetrating injury in a high-risk place',
            codes: ['PENETRATING_INJURY_HIGH_RISK_LOCATION'],
            lines: [
              'Leave the object in place and keep it still.',
              'Monitor the pulse, the blood pressure and the breathing.',
              'Hand over to the doctors now.',
            ]
          },
        ]
      },
      'TRAUMA_ASSESSMENT_PROTOCOL': {
        escalation: 'withImaging',
        branches: [
          {
            label: 'bleeding that needs watching',
            codes: ['BLEEDING_REQUIRES_MONITORING', 'MINOR_BLEEDING'],
            lines: [
              'Cover the wound.',
              'Monitor the bleeding and the pulse.',
              'Repeat the blood pressure.',
              'Hand over if the bleeding starts again.',
            ]
          },
          {
            label: 'the shock index is rising',
            codes: ['ELEVATED_SHOCK_INDEX'],
            lines: [
              'Repeat the pulse and the blood pressure.',
              'Monitor the level of response.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'a suspected fracture',
            codes: ['SUSPECTED_FRACTURE'],
            lines: [
              'Keep the limb still and supported.',
              'Monitor the pain and the swelling.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'a head injury',
            codes: ['HEAD_TRAUMA'],
            lines: [
              'Monitor the level of response and the breathing.',
              'Repeat the response check.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'a chest injury',
            codes: ['CHEST_INJURY'],
            lines: [
              'Monitor the breathing and the oxygen reading.',
              'Repeat the reading.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'an injury to a critical region or an eye',
            codes: ['CRITICAL_REGION_INJURY', 'EYE_INJURY'],
            lines: [
              'Protect the area and keep it still.',
              'Monitor the pain and the findings.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'a burn, chemical exposure or electrical injury',
            codes: ['THERMAL_BURN', 'CHEMICAL_INJURY_OR_EXPOSURE', 'ELECTRICAL_INJURY'],
            lines: [
              'Keep the crew member clear of the source.',
              'Protect the injured area.',
              'Monitor the pain and the response.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'pain is reported',
            codes: ['SEVERE_PAIN', 'MODERATE_PAIN'],
            lines: [
              'Note where the pain is and how bad the crew member says it is.',
              'Monitor the pain alongside the other findings.',
              'Hand over to the doctors.',
            ]
          },
        ]
      },
      'NEUROLOGICAL_EMERGENCY_PROTOCOL': {
        escalation: 'withImaging',
        branches: [
          {
            label: 'the crew member is unresponsive',
            codes: ['UNRESPONSIVE'],
            lines: [
              'Check the breathing and the pulse.',
              'Keep the crew member still and do not leave them alone.',
              'Monitor the level of response without a break.',
              'Hand over to the doctors now.',
            ]
          },
          {
            label: 'the crew member responds to pain only',
            codes: ['RESPONDS_TO_PAIN_ONLY'],
            lines: [
              'Monitor the level of response and the breathing.',
              'Repeat the response check.',
              'Hand over to the doctors now.',
            ]
          },
        ]
      },
      'NEUROLOGICAL_ASSESSMENT_PROTOCOL': {
        escalation: 'withImaging',
        branches: [
          {
            label: 'the crew member responds to voice',
            codes: ['RESPONDS_TO_VOICE'],
            lines: [
              'Monitor the level of response, the breathing and the pulse.',
              'Repeat the response check.',
              'Hand over to the doctors.',
            ]
          },
        ]
      },
      'COGNITIVE_AND_FATIGUE_MONITORING_PROTOCOL': {
        escalation: 'withImaging',
        branches: [
          {
            label: 'the cognitive slowing is moderate or severe',
            codes: ['MODERATE_COGNITIVE_SLOWING', 'SEVERE_COGNITIVE_SLOWING'],
            lines: [
              'Repeat the cognitive test in the same conditions.',
              'Monitor the result over the shift.',
              'Hand over to the doctors.',
            ]
          },
        ]
      },
      'MUSCULOSKELETAL_ASSESSMENT_PROTOCOL': {
        escalation: 'withImaging',
        branches: [
          {
            label: 'pain in a muscle or a joint',
            codes: ['SEVERE_MSK_PAIN', 'MODERATE_MSK_PAIN'],
            lines: [
              'Rest the area and keep it still.',
              'Monitor the pain report.',
              'Repeat the assessment.',
            ]
          },
          {
            label: 'the grip strength is falling',
            codes: ['HIGH_GRIP_STRENGTH_DECLINE', 'MODERATE_GRIP_STRENGTH_DECLINE'],
            lines: [
              'Repeat the grip measurement.',
              'Monitor the trend across the shift.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'the bone density is falling',
            codes: ['HIGH_BONE_DENSITY_DECLINE', 'MODERATE_BONE_DENSITY_DECLINE'],
            lines: [
              'Note the reading for the doctors.',
              'Monitor the trend.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'a joint is swollen',
            codes: ['JOINT_SWELLING'],
            lines: [
              'Keep the joint still.',
              'Monitor the swelling and the pain.',
              'Hand over to the doctors.',
            ]
          },
        ]
      },
      'RADIATION_PROTECTION_PROTOCOL': {
        escalation: 'withImaging',
        branches: [
          {
            label: 'the exposure is above the daily threshold',
            codes: ['HIGH_DAILY_RADIATION_EXPOSURE', 'ELEVATED_DAILY_RADIATION_EXPOSURE'],
            lines: [
              'Put on the radiation shield.',
              'Confirm the exposure reading.',
              'Monitor the dose for the rest of the day.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'the career dose limit is reached or close to it',
            codes: ['CAREER_EFFECTIVE_DOSE_LIMIT_REACHED', 'CAREER_EFFECTIVE_DOSE_APPROACHING_LIMIT'],
            lines: [
              'Put on the radiation shield.',
              'Record the reading for the doctors and the ground.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'symptoms are reported',
            codes: ['SYMPTOMS_REQUIRE_MEDICAL_ASSESSMENT'],
            lines: [
              'Note the symptoms and when they started.',
              'Monitor the crew member.',
              'Hand over to the doctors.',
            ]
          },
        ]
      },
      'CABIN_ENVIRONMENTAL_SAFETY_PROTOCOL': {
        escalation: 'handover',
        branches: [
          {
            label: 'the cabin CO2 is above target',
            codes: ['HIGH_CABIN_CO2_LEVEL', 'CABIN_CO2_ABOVE_TARGET'],
            lines: [
              'Confirm the cabin reading.',
              'Monitor the crew for symptoms.',
              'Hand over to the doctors and the ground.',
            ]
          },
        ]
      },
      'GENERAL_MEDICAL_REVIEW_PROTOCOL': {
        escalation: 'withImaging',
        branches: [
          {
            label: 'there is a headache',
            codes: ['HEADACHE_REPORTED', 'HEADACHE_WITH_VISUAL_BLURRING'],
            lines: [
              'Note the headache and whether the vision is affected.',
              'Monitor the crew member and repeat the finding.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'there is visual blurring',
            codes: ['VISUAL_BLURRING_REPORTED'],
            lines: [
              'Note what the crew member sees and when it started.',
              'Monitor the vision and repeat the finding.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'the cognitive accuracy is falling',
            codes: ['HIGH_COGNITIVE_ACCURACY_DECLINE', 'MODERATE_COGNITIVE_ACCURACY_DECLINE'],
            lines: [
              'Repeat the cognitive test in the same conditions.',
              'Monitor the result over the shift.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'the memory performance is falling',
            codes: ['HIGH_MEMORY_PERFORMANCE_DECLINE', 'MODERATE_MEMORY_PERFORMANCE_DECLINE'],
            lines: [
              'Repeat the memory test in the same conditions.',
              'Monitor the result over the shift.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'the reaction time is delayed or attention lapses',
            codes: ['HIGH_REACTION_TIME_DELAY', 'MODERATE_REACTION_TIME_DELAY', 'HIGH_PVT_LAPSES', 'INCREASED_PVT_LAPSES'],
            lines: [
              'Repeat the reaction test.',
              'Monitor the trend across the shift.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'sleep is shorter than usual',
            codes: ['SHORT_SLEEP_DURATION', 'REDUCED_SLEEP_DURATION'],
            lines: [
              'Note the sleep period and the workload around it.',
              'Monitor the crew member over the shift.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'the blood pressure is severely elevated',
            codes: ['SEVERELY_ELEVATED_BP'],
            lines: [
              'Repeat the blood pressure at rest.',
              'Monitor the reading and the crew member.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'the ECG interpretation is unreliable',
            codes: ['ECG_INTERPRETATION_UNRELIABLE'],
            lines: [
              'Treat the ECG as unread, not as normal.',
              'Repeat the ECG with the sensor confirmed.',
              'Hand over to the doctors.',
            ]
          },
          {
            label: 'the exercise target is not met',
            codes: ['EXERCISE_TARGET_NOT_MET'],
            lines: [
              'Note the exercise period and the target for the doctors.',
              'Monitor the trend.',
              'Hand over to the doctors.',
            ]
          },
        ]
      },
      'DATA_QUALITY_PROTOCOL': {
        escalation: 'handover',
        branches: [
          {
            label: 'a reading is missing',
            codeContains: ['UNAVAILABLE'],
            lines: [
              'Connect the sensor.',
              'Re-run the assessment once the signal is back.',
            ]
          },
          {
            label: 'a reading is invalid',
            codeContains: ['INVALID'],
            lines: [
              'Check the sensor placement.',
              'Re-run the assessment.',
              'Do not read the missing value as normal.',
            ]
          },
          {
            label: 'a setting or threshold is not configured',
            codeContains: ['UNCONFIGURED'],
            lines: [
              'Leave the value unassessed.',
              'Hand it to the ground to configure.',
            ]
          },
          {
            label: 'a status or the activity state is unknown',
            codeContains: ['UNKNOWN'],
            lines: [
              'Confirm the activity state or the status with the crew member.',
              'Re-run the assessment.',
              'Do not read the unknown value as normal.',
            ]
          },
          {
            label: 'the assessment is incomplete',
            codeContains: ['INCOMPLETE'],
            lines: [
              'Repeat the missing measurement.',
              'Re-run the assessment.',
              'Treat the missing pieces as missing, not as normal.',
            ]
          },
        ]
      },
    }
  };
})(window);
