/* ============================================================
   CardiOrbit - configuration

   Two groups of numbers live here and they are NOT the same thing:

   1) HER_THRESHOLDS - values she wrote in the pseudocode or in the
      catalogue (neurocognitive %, sleep hours, PVT lapses, the 600 mSv
      career limit, the 3.0 mmHg cabin CO2 warning). These are copied
      verbatim. Do not tune them.

   2) PLACEHOLDERS - mission-configurable values she deliberately left
      open ("NASA sets these per mission", "these are personal to each
      astronaut"). She gave no number, so the app needs a demo value to
      run at all. Every one is flagged below and shown in the UI as a
      PLACEHOLDER. Change them in the Mission configuration panel or here.
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit = global.CardiOrbit || {};

  var defaults = {
    neuro: {
      /* her values - section 2 of 2nd-neurocognition.txt */
      REACTION_DELAY_WARNING_PCT: 25,
      REACTION_DELAY_HIGH_PCT: 50,
      COGNITIVE_DECLINE_WARNING_POINTS: 10,
      COGNITIVE_DECLINE_HIGH_POINTS: 20,
      MEMORY_DECLINE_WARNING_POINTS: 10,
      MEMORY_DECLINE_HIGH_POINTS: 20,
      SLEEP_WARNING_HOURS: 6,
      SLEEP_HIGH_RISK_HOURS: 4,
      PVT_WARNING_LAPSES: 3,
      PVT_HIGH_LAPSES: 5
    },
    pulmonary: {
      /* mission-configured in her text; placeholder used for the demo */
      CABIN_CO2_WARNING_THRESHOLD: 3.0
    },
    musculoskeletal: {
      /* she says these are per-astronaut; placeholder used for the demo */
      BMD_CHANGE_WARNING_PCT: 1.0,
      BMD_CHANGE_HIGH_PCT: 2.0
    },
    radiation: {
      /* her values */
      CAREER_DOSE_LIMIT_MSV: 600.0,
      CABIN_CO2_WARNING_THRESHOLD_MMHG: 3.0,
      /* mission-configured in her text; placeholders used for the demo */
      DAILY_RADIATION_WARNING_THRESHOLD_MSV: 1.0,
      DAILY_RADIATION_HIGH_THRESHOLD_MSV: 2.0,
      CABIN_CO2_HIGH_THRESHOLD_MMHG: 4.0
    }
  };

  /* provenance of every value, used by the UI and the README */
  var provenance = [
    { key: 'neuro.REACTION_DELAY_WARNING_PCT', value: 25, unit: '% above baseline', source: 'HER_CODE', note: 'reaction time warning' },
    { key: 'neuro.REACTION_DELAY_HIGH_PCT', value: 50, unit: '% above baseline', source: 'HER_CODE', note: 'reaction time high' },
    { key: 'neuro.COGNITIVE_DECLINE_WARNING_POINTS', value: 10, unit: 'points', source: 'HER_CODE', note: 'accuracy decline warning' },
    { key: 'neuro.COGNITIVE_DECLINE_HIGH_POINTS', value: 20, unit: 'points', source: 'HER_CODE', note: 'accuracy decline high' },
    { key: 'neuro.MEMORY_DECLINE_WARNING_POINTS', value: 10, unit: 'points', source: 'HER_CODE', note: 'memory decline warning' },
    { key: 'neuro.MEMORY_DECLINE_HIGH_POINTS', value: 20, unit: 'points', source: 'HER_CODE', note: 'memory decline high' },
    { key: 'neuro.SLEEP_WARNING_HOURS', value: 6, unit: 'h', source: 'HER_CODE', note: 'short sleep warning' },
    { key: 'neuro.SLEEP_HIGH_RISK_HOURS', value: 4, unit: 'h', source: 'HER_CODE', note: 'short sleep high risk' },
    { key: 'neuro.PVT_WARNING_LAPSES', value: 3, unit: 'lapses', source: 'HER_CODE', note: 'PVT warning' },
    { key: 'neuro.PVT_HIGH_LAPSES', value: 5, unit: 'lapses', source: 'HER_CODE', note: 'PVT high' },
    { key: 'pulmonary.CABIN_CO2_WARNING_THRESHOLD', value: 3.0, unit: 'mmHg', source: 'PLACEHOLDER', note: 'instantaneous cabin CO2; she left this to mission configuration' },
    { key: 'musculoskeletal.BMD_CHANGE_WARNING_PCT', value: 1.0, unit: '% / 30 days', source: 'PLACEHOLDER', note: 'per-astronaut; no number given' },
    { key: 'musculoskeletal.BMD_CHANGE_HIGH_PCT', value: 2.0, unit: '% / 30 days', source: 'PLACEHOLDER', note: 'per-astronaut; no number given' },
    { key: 'radiation.CAREER_DOSE_LIMIT_MSV', value: 600.0, unit: 'mSv', source: 'HER_CODE', note: 'she marked it "default placeholder" but wrote the number' },
    { key: 'radiation.CABIN_CO2_WARNING_THRESHOLD_MMHG', value: 3.0, unit: 'mmHg (1 h avg)', source: 'HER_CODE', note: 'her default' },
    { key: 'radiation.DAILY_RADIATION_WARNING_THRESHOLD_MSV', value: 1.0, unit: 'mSv/day', source: 'PLACEHOLDER', note: 'mission-defined; no number given' },
    { key: 'radiation.DAILY_RADIATION_HIGH_THRESHOLD_MSV', value: 2.0, unit: 'mSv/day', source: 'PLACEHOLDER', note: 'mission-defined; no number given' },
    { key: 'radiation.CABIN_CO2_HIGH_THRESHOLD_MMHG', value: 4.0, unit: 'mmHg (1 h avg)', source: 'PLACEHOLDER', note: 'mission-defined; no number given' }
  ];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function merge(overrides) {
    var cfg = clone(defaults);
    if (!overrides) { return cfg; }
    Object.keys(overrides).forEach(function (group) {
      if (!cfg[group]) { cfg[group] = {}; }
      Object.keys(overrides[group]).forEach(function (k) {
        var v = overrides[group][k];
        if (v !== null && v !== undefined && v !== '') { cfg[group][k] = Number(v); }
      });
    });
    return cfg;
  }

  C.config = {
    defaults: defaults,
    provenance: provenance,
    clone: clone,
    merge: merge
  };
})(window);
