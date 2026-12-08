/* ============================================================
   CardiOrbit - orchestrator

   This is the piece the pseudocode was missing: the triage module expects
   six module results, but nothing in the repository ran the six modules.

   Order is her merge order in section 8 of "6th-triage & management.txt":
     CARDIAC -> RESPIRATORY -> NEUROCOGNITIVE -> MUSCULOSKELETAL
     -> RADIATION -> TRAUMA -> INTEGRATED TRIAGE

   The modules do not depend on each other, so the order is fixed for
   determinism and for the order alerts appear in the merged list.

   One real dependency is handled here: career_cumulative_effective_dose_msv
   is an OUTPUT of UPDATE_CUMULATIVE_RADIATION in her catalogue but an INPUT
   to the radiation module. The orchestrator calls UPDATE_CUMULATIVE_RADIATION
   (previous_cumulative_radiation_msv + final_daily_radiation_msv) and feeds
   the result into the module; if the update cannot be computed (missing or
   negative values) it falls back to the dose supplied by the scenario, so the
   module still gets a chance to report an invalid measurement itself.
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit = global.CardiOrbit || {};

  var MODULE_META = [
    { key: 'cardiac', source: 'CARDIAC', title: 'Cardiovascular / haemodynamics', file: 'js/modules/cardiac.js', fn: 'ASSESS_CARDIOVASCULAR' },
    { key: 'respiratory', source: 'RESPIRATORY', title: 'Pulmonary / respiratory', file: 'js/modules/pulmonary.js', fn: 'ASSESS_PULMONARY' },
    { key: 'neurocognitive', source: 'NEUROCOGNITIVE', title: 'Neurocognition', file: 'js/modules/neuro.js', fn: 'ASSESS_NEUROCOGNITION' },
    { key: 'musculoskeletal', source: 'MUSCULOSKELETAL', title: 'Musculoskeletal', file: 'js/modules/musculoskeletal.js', fn: 'ASSESS_MUSCULOSKELETAL' },
    { key: 'radiation', source: 'RADIATION', title: 'Radiation & cabin environment', file: 'js/modules/radiation.js', fn: 'ASSESS_RADIATION_AND_CABIN' },
    { key: 'trauma', source: 'TRAUMA', title: 'Injury / trauma / bleeding', file: 'js/modules/trauma.js', fn: 'ASSESS_TRAUMA' }
  ];

  function runPipeline(inputs, configOverrides) {
    var cfg = C.config.merge(configOverrides);

    /* 1. cardiovascular */
    var cardiac = C.cardiac.assess(inputs);

    /* 2. pulmonary */
    var respiratory = C.pulmonary.assess(inputs, cfg.pulmonary);

    /* 3. neurocognitive */
    var neurocognitive = C.neuro.assess(inputs, cfg.neuro);

    /* 4. musculoskeletal */
    var musculoskeletal = C.musculoskeletal.assess(inputs, cfg.musculoskeletal);

    /* 5. radiation & cabin - career dose is derived first */
    var career_updated = C.radiation.updateCumulativeRadiation(
      inputs.previous_cumulative_radiation_msv,
      inputs.final_daily_radiation_msv
    );
    var career_dose_used = (career_updated !== null)
      ? career_updated
      : inputs.career_cumulative_effective_dose_msv;

    var radiation_inputs = {};
    Object.keys(inputs).forEach(function (k) { radiation_inputs[k] = inputs[k]; });
    radiation_inputs.career_cumulative_effective_dose_msv = career_dose_used;

    var radiation = C.radiation.assess(radiation_inputs, cfg.radiation);

    /* 6. trauma */
    var trauma = C.trauma.assess(inputs);

    /* 7. integrated triage */
    var results = {
      cardiac: cardiac,
      respiratory: respiratory,
      neurocognitive: neurocognitive,
      musculoskeletal: musculoskeletal,
      radiation: radiation,
      trauma: trauma
    };

    var triage = C.triage.assess(results);

    var modules = MODULE_META.map(function (meta) {
      return {
        key: meta.key,
        source: meta.source,
        title: meta.title,
        file: meta.file,
        fn: meta.fn,
        result: results[meta.key]
      };
    });

    return {
      inputs: inputs,
      config: cfg,
      modules: modules,
      results: results,
      triage: triage,
      career_dose: {
        previous: inputs.previous_cumulative_radiation_msv,
        daily: inputs.final_daily_radiation_msv,
        updated: career_updated,
        used: career_dose_used
      }
    };
  }

  C.orchestrator = {
    runPipeline: runPipeline,
    MODULE_META: MODULE_META
  };
})(window);
