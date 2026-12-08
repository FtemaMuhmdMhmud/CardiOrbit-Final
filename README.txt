CARDIORBIT - WORKING WEB APP
Six-organ-system astronaut health assessment and integrated triage
========================================================================

WHAT THIS IS
------------------------------------------------------------------------
CardiOrbit started as a specification: seven .txt pseudocode modules, a
shared-functions file and an Excel catalogue (Inputs, Internal Variables,
Outputs, Enums, Alert, Diagnosis Codes), written for the NASA Space Apps
Challenge 2026 (local event, 6th of October).

This folder is that specification turned into running code:

  * all seven modules implemented as real JavaScript, keeping my variable
    names, diagnosis codes, alert codes, messages, severities, priorities,
    protocol names and the thresholds exactly as written;
  * the orchestration that was missing - nothing in the original ran the
    six organ-system modules, so the triage module had no input;
  * a single-page dashboard that shows the live vitals and inputs, each
    module's outputs and flags, every alert with its severity, the triage
    result, the management-protocol labels and the diagnosis codes;
  * eight mocked crew scenarios that drive the whole pipeline;
  * plain HTML + CSS + JavaScript. No build step, no server, no
    frameworks, no npm, no network requests. Open index.html and it runs.

  *** SIMULATION / PROTOTYPE ***
  Every number in this app is simulated. It is a demonstration for a
  student project. It is NOT a clinical tool, NOT a medical device, NOT
  flight-certified, and it must not be used to assess or triage a real
  person. The thresholds are provisional and need review by a flight
  surgeon before any real use. The app says this on screen too.

THE FRIENDLY LAYER (added after the first delivery)
------------------------------------------------------------------------
The page now opens on a crew intake screen instead of the clinical
dashboard. From there you get three views:

  Mission          the friendly dashboard: one priority badge, the six
                   organ systems, the vitals, the protocols and the alerts
  Build a bad day  the insult builder
  Clinical view    the full readout: the eight verified scenarios, every
                   input as a flagged tile, every module's alerts, the
                   integrated triage table, live drift and the raw JSON

Everything the clinical view does still works, and every number it shows is
still produced by the modules. The friendly view reads the same pipeline
output; it is a second way of presenting the same result, not a second
engine.

THE LOOK (css/experience.css)
All three views share one palette: a bright, cheerful sky over a cartoon
solar system, chunky white cards with solid offset shadows, and pastel
tiles per organ system. It is one static inline SVG scene per view - a
starfield, a comet, banded and ringed planets, and layered cloud banks -
plus one tiled grain layer and one tiled starfield layer across the whole
page, all drawn in the page. There are no image files, no network requests,
no filters or animation on the scene, and nothing is fixed behind the
scrolling content, so the illustration costs one paint and no repaint while
you scroll.

The colours carry meaning and the decoration never competes with them:
red is still emergency, amber urgent, yellow prompt, blue monitor, mint
clear, violet "cannot assess". Cards stay white with the same shadows as
the plain version, and the art sits behind and below the content at
z-index -1 with pointer-events none, so it can never take a click from a
card or a button.

THE INSULT BUILDER (js/data/insults.js)
Eleven insults, each with three severities (mild, moderate, severe):

  rhythm      PVC / ventricular tachycardia / torsades de pointes
  hypoxia     SpO2 93 / 89 / 84 % with compensatory tachypnoea
  bleeding    minor / controlled / uncontrolled (shock index rises)
  head        headache / responds to voice / responds only to pain
  cognition   reactions 12 / 30 / 55 % slower than baseline
  sleep       6 / 4.5 / 3 hours
  radiation   1.4 / 4 / 9 mSv in a day
  co2         3.2 / 3.8 / 4.6 mmHg cabin CO2
  bone        1.2 / 2.2 / 3.4 % bone density loss per 30 days
  impact      possible fracture / fracture / chest impact with bleeding
  sensors     some / most / all signals drop out

Any combination is allowed. Two rules keep the result physiological:

  * numeric vitals combine worst-wins: the lowest SpO2, the lowest systolic
    pressure and the highest heart rate among the chosen insults are the
    ones the engine sees;
  * flags and enums are set by the insults that own them, and a later
    insult never clears an earlier one.

No threshold is invented in the builder. Every number it writes lands on an
input a module already reads, so the triage result still falls out of the
same rules. Four presets are included: Quiet shift, Long week, "The bad day
I planned" (torsades + bleeding + cognitive fog + radiation + head knock)
and Everything at once.

WHAT TO DO
------------------------------------------------------------------------
The specification names a management protocol for each alert and does not
say what happens inside one. The steps in this build therefore come from the
project owner's own written description of the protocols, not from the
specification file and not from general clinical knowledge. Every step
traces to a sentence of that description: the primary and secondary survey,
the ABCDE checks, connecting the sensor when the device is not connected,
putting on the radiation shield, calling the doctors by telemedicine, and
offering them the imaging. No dose, drug, fluid, timing or decision number
appears in any of them, and nothing outside that description was added. The
steps are guidance only.

"What to do" groups the alerts by the protocol they triggered. Inside each
protocol it shows one branch per condition cluster that can actually appear
under that protocol, and shows only the branches whose alert codes fired. A
branch is a condition, the short lines that follow from it, and the codes
that selected it. The alert list in the engine's own wording follows, three
per protocol with a "show all" toggle, and each block closes with the lines
that apply in every case.

Steps live in js/data/protocol-steps.js:

  C.protocolSteps = {
    frame:      the survey lines, rendered once at the top of the panel
    escalation: the closing lines, one set per kind of protocol
    protocols:  { 'CARDIAC_ASSESSMENT_PROTOCOL': { escalation: 'withImaging',
                  branches: [ { label, codes, lines } ] } }
  }

A branch selects itself by exact alert code. Families of codes that share one
answer use codeContains instead: Data Quality receives 75 codes across the
modules and four rules on the code text cover all of them. Where two branches
could match the same code, the first one listed wins, so no code is ever
shown twice.

Fourteen protocols carry branches, 53 in total. The three survey lines render
once at the top as "Shared first steps", so each protocol shows only what is
its own. Eleven protocols close with the telemedicine handover and the imaging
offer, where the doctors choose CT, MRI or ultrasound. Cabin CO2 Safety,
Cabin Environmental Safety and Data Quality close with a single line handing
the reading to the doctors and the ground, because offering imaging for a
disconnected sensor or a cabin reading is not what those protocols are for.

Coverage is checked, not assumed: loading the modules and asking
GET_MANAGEMENT_PROTOCOL for every alert code they can emit gives 166 codes,
and each one routes to exactly one branch. Every protocol is reachable.
COGNITIVE_AND_FATIGUE_MONITORING_PROTOCOL has one branch, on the cognitive
slowing codes the neurocognitive module raises next to the accuracy decline
it already measured. Its two fatigue grades were removed: the module has no
fatigue grade to read, only sleep duration and PVT lapses, and grading fatigue
from either would have meant inventing a cut-off. Sleep and vigilance stay
observations under General Medical Review.

PRESENTATION DECISIONS
  * A data-quality-only result never reads as "all clear". When the triage
    returns priority 5 with assessment_incomplete set, the friendly
    dashboard shows "Assessment incomplete / no data" in a violet dashed
    panel with missing tiles marked "no signal", exactly like the clinical
    view's ASSESSMENT INCOMPLETE panel.
  * An input the engine flags invalid is never shown as a reading. The
    friendly tiles say "no signal", and the clinical tiles show "--" with
    the stale value kept, labelled, in the reference line underneath
    ("last reading 98 % - normal 95-100"). Nothing is hidden and nothing
    that failed its signal check reads as a live measurement.
  * A red emergency stays red. The friendly theme is light and rounded, but
    priority 1 is a solid red badge with the word EMERGENCY next to it.
  * Transitions: views slide, numbers count to their new value, and the
    vitals bars grow. All motion is disabled under
    prefers-reduced-motion: reduce.
  * The crew member's name, role, mission day and baseline numbers come
    from the intake form and become the engine's starting inputs. They are
    kept in the browser's localStorage only; nothing is sent anywhere.
  * The logo is used exactly as sent: the white background is keyed out to
    transparency, the artwork is otherwise untouched, and both the mark and
    the full lockup are embedded in the single-file build as data URIs. The
    doubled O in the wordmark is deliberate.

HOW TO RUN IT
------------------------------------------------------------------------
1. Simplest: double-click index.html. It runs from file:// with no server,
   which is why the scripts are plain <script> tags and not ES modules
   (browsers block ES modules loaded from file://).

2. Optional local server (needed only if you later convert to modules):

     cd CardiOrbit
     python3 -m http.server 8000
     # then open http://localhost:8000

3. Pick a scenario in the left rail. "Combined (triage test)" is the one
   that exercises every triage tier at once.

4. You can link straight to a scenario:

     index.html#hypoxia
     index.html#arrhythmia
     index.html#cabin_co2
     index.html#radiation
     index.html#trauma
     index.html#combined
     index.html#sensor_dropout
     index.html#nominal

5. Two display toggles in the rail:
   * Live drift - adds a slow random walk to the vitals so you can watch
     the pipeline re-run every 2.5 s. Off by default.
   * Raw pipeline JSON - shows the exact object the pipeline returns.

HOW TO PUBLISH IT ON GITHUB PAGES
------------------------------------------------------------------------
1. Create a new repository, for example CardiOrbit.
2. Upload the CONTENTS of this folder to the root of the repository, so
   the repository root contains index.html, css/, js/, img/ and README.txt.
   (Keep the folder names exactly: js/, css/ and img/. GitHub Pages paths
   are case-sensitive.)
3. In the repository: Settings -> Pages.
4. Under "Build and deployment": Source = "Deploy from a branch",
   Branch = main, Folder = / (root). Save.
5. Wait about a minute. The site appears at

     https://<your-github-username>.github.io/CardiOrbit/

   If the repository is named <your-username>.github.io the site appears
   at https://<your-username>.github.io/ instead.
6. No .nojekyll file is needed: there are no files or folders starting
   with an underscore.

FILES
------------------------------------------------------------------------
  index.html                     the page: header, rail, section containers
  css/styles.css                 all styling, no external fonts or images
  js/core/common.js              ADD_DIAGNOSIS / ADD_ALERT (the shared file)
  js/core/config.js              thresholds: fixed values (locked) + placeholders
  js/core/orchestrator.js        runs the six modules, then triage
  js/modules/cardiac.js          ASSESS_CARDIOVASCULAR
  js/modules/pulmonary.js        ASSESS_PULMONARY
  js/modules/neuro.js            ASSESS_NEUROCOGNITION
  js/modules/musculoskeletal.js  ASSESS_MUSCULOSKELETAL
  js/modules/radiation.js        UPDATE_CUMULATIVE_RADIATION +
                                 ASSESS_RADIATION_AND_CABIN
  js/modules/trauma.js           ASSESS_TRAUMA
  js/modules/triage.js           GET_PRIORITY_COLOR, GET_ALERT_PRIORITY,
                                 GET_MANAGEMENT_PROTOCOL, ADD_TRIAGE_ALERT,
                                 MERGE_MODULE_RESULT + integrated triage
  js/data/scenarios.js           the eight mocked scenarios
  js/data/insults.js             the insult catalogue + combination builder
                                 (composes engine INPUTS only)
  js/data/protocol-steps.js      branched steps per protocol, from the project
                                 owner's description (see WHAT TO DO below)
  js/ui/app.js                   clinical dashboard rendering
  js/ui/experience.js            entry screen, builder, friendly dashboard
  js/ui/icons.js                 inline SVG icon set (no emoji fonts needed)
  css/experience.css             the light friendly theme
  img/logo-mark.png              logo, mark only, transparent
  img/logo-lockup.png            logo, full lockup, transparent
  README.txt                     this file

  CardiOrbit-source.txt (next to this folder) is every one of these files
  concatenated into a single plain-text document, for sending by chat.

WHAT EACH MODULE DOES
------------------------------------------------------------------------
COMMON (js/core/common.js)
  The two shared functions from "common function for all systems":
  ADD_DIAGNOSIS appends a code only if it is not already in
  diagnosis_list; ADD_ALERT appends an alert only if no alert with the
  same code exists, then adds the severity to total_score and raises
  max_alert_severity. Both are used unchanged by all six modules.

1. CARDIOVASCULAR / HAEMODYNAMICS (cardiac.js)
   Inputs: heart rate, systolic/diastolic BP, ECG rhythm class, ST flag,
   PR interval, activity state, chest pain / dyspnoea / syncope /
   presyncope, plus five signal-validity flags.
   Checks: activity state validity; heart rate interpreted per activity
   state (rest 30/50/100/150 bpm, sleep < 30, no exercise rule in the
   spec); blood pressure with MAP = DBP + (SBP-DBP)/3 and low
   (80 / 65 mmHg) and high (130/140/180 systolic, 80/90/120 diastolic,
   suppressed during exercise) bands; ECG rhythm in five severity groups
   (life-threatening, VT, high-grade AV block, significant arrhythmia,
   other abnormality, unreliable); ST-segment screening (a flag, not a
   diagnosis); PR interval > 200 ms; the four symptoms; and an
   "assessment incomplete" fallback that never lets missing data read as
   normal.

2. PULMONARY / RESPIRATORY (pulmonary.js)
   Inputs: respiratory rate, SpO2, EtCO2, instantaneous cabin CO2,
   activity state, four validity flags and the mission's cabin CO2 warning
   threshold.
   Checks: SpO2 < 88 / < 92 / < 95; EtCO2 > 50 / > 45 / < 35 (deliberately
   not called hypercapnia here: EtCO2 is end-expiratory,
   not arterial); respiratory rate per activity state (rest 0 / < 8 /
   outside 12-20, sleep 0 / < 8 / < 10, exercise 0 / < 8); cabin CO2
   against the mission threshold; and three combined patterns (low SpO2
   with tachypnoea, hypoventilation, hyperventilation).

3. NEUROCOGNITION (neuro.js)
   Inputs: AVPU, reaction time and baseline, cognitive accuracy and
   baseline, memory accuracy and baseline, sleep duration, PVT lapses,
   headache, visual blurring.
   Checks: consciousness (unresponsive / pain / voice); symptom pairs;
   reaction-time delay +25 % / +50 % over baseline; cognitive and memory
   decline 10 / 20 points; sleep < 6 h / < 4 h; PVT 3 / 5 lapses. Each
   finding sets an internal flag (cognitive_impaired, memory_impaired,
   fatigued) and the final classification re-adds the diagnosis.

4. MUSCULOSKELETAL (musculoskeletal.js)
   Inputs: back and muscle pain (0-10), daily and prescribed exercise
   minutes, rest-day and end-of-day flags, bone density change, grip
   strength and baseline, joint swelling, plus the two bone-density
   thresholds.
   Checks: pain >= 8 / >= 5; exercise target missed (skipped on rest days
   and outside the end-of-day check, by design); grip strength drop
   >= 15 % / >= 25 %; bone density change against configurable thresholds;
   joint swelling.

5. RADIATION & CABIN ENVIRONMENT (radiation.js)
   Two functions. UPDATE_CUMULATIVE_RADIATION returns previous + final
   daily dose, or NULL for missing/negative values. ASSESS_RADIATION_AND_
   CABIN checks the daily dose against the warning and high thresholds,
   the career effective dose against the limit (and 80 % of it), reported
   radiation symptoms, and the cabin CO2 1-hour average against its
   warning and high thresholds.

6. INJURY / TRAUMA / BLEEDING / PAIN (trauma.js)
   Inputs: heart rate, systolic BP, activity state, bleeding status,
   suspected fracture, head trauma, injury location, injury mechanism,
   pain score, three validity flags.
   Checks: Shock Index (HR/SBP, only at rest or sleep - exercise is
   explicitly excluded), bleeding status, penetrating injury in a critical
   region, fracture, head trauma, chest / neck / abdomen / eye injuries,
   burns / chemical / electrical mechanisms, and pain. The most severe
   pattern names the diagnosis; every alert is still reported.

7. INTEGRATED TRIAGE & MANAGEMENT (triage.js)
   Merges the six module results in the documented order (CARDIAC, RESPIRATORY,
   NEUROCOGNITIVE, MUSCULOSKELETAL, RADIATION, TRAUMA), de-duplicating
   diagnoses and alerts (alerts are unique per source + code, so the same
   code from two modules stays two alerts). Every alert gets a priority
   1-5 from GET_ALERT_PRIORITY, a colour from GET_PRIORITY_COLOR and a
   management protocol from GET_MANAGEMENT_PROTOCOL, and is filed into
   emergency / urgent / environmental / monitoring / informational. The
   overall priority is the highest tier present; overall_color follows it.
   If any module is incomplete, INTEGRATED_ASSESSMENT_INCOMPLETE is added
   with a data-quality alert.

ORCHESTRATION (orchestrator.js)
   The missing piece. Runs cardiac -> pulmonary -> neurocognitive ->
   musculoskeletal -> radiation -> trauma -> triage, and resolves the one
   real dependency: career_cumulative_effective_dose_msv is an OUTPUT of
   UPDATE_CUMULATIVE_RADIATION in the catalogue but an INPUT to the
   radiation module, so the orchestrator computes it (previous + final
   daily) and feeds it in, falling back to the scenario value when the
   update returns NULL.

MOCKED SCENARIOS (js/data/scenarios.js)
   All values are simulated but chosen to be physiologically plausible for
   a crewed spacecraft, and they drive the modules (not just the display).
   Verified results:

   Nominal               priority 5 GREY, no alerts, all six modules clear
   Hypoxia               SpO2 86 %, RR 26, EtCO2 32 -> critical hypoxaemia,
                         tachypnoea, hyperventilation; priority 1 RED
   Arrhythmia (VT)       172 bpm VT, SBP 88, presyncope -> VT + very high
                         resting HR + low BP; priority 1 RED (the PR
                         interval cannot be measured in VT, so the data-
                         quality path also fires)
   Cabin CO2 rise        3.4 mmHg instantaneous and 1-hour average ->
                         CABIN_CO2_WARNING (respiratory) + above target
                         (radiation) + headache; priority 2 ORANGE
   Radiation event (SPE) 8.5 mSv in one day, symptoms reported ->
                         high daily exposure + symptom protocol;
                         priority 2 ORANGE
   Trauma (haemorrhage)  uncontrolled bleeding, Shock Index 1.33 ->
                         trauma emergency; priority 1 RED
   Combined              chest pain + AF + hypoxaemia + reduced
                         consciousness + chest trauma + fatigue + high
                         radiation day -> priority 1 RED with 34 alerts
                         across all five tiers and 11 protocols
   Sensor dropout        HR/BP/SpO2/EtCO2/ECG all invalid -> nothing can be
                         excluded: the headline reads ASSESSMENT INCOMPLETE -
                         MISSING SENSOR DATA (not a bare priority), with 22
                         data-quality alerts. The triage result underneath is
                         still priority 5 GREY

FIXES AND JUDGEMENT CALLS
------------------------------------------------------------------------
A. SYNTAX AND STRUCTURAL DEFECTS THAT STOPPED THE PSEUDOCODE RUNNING

 1. Malformed token "NULLOR" (1st-hemodynamics cardiology.txt line 47):
      IF activity_state IS NULLOR activity_state NOT IN [...]
    Fixed to "IS NULL OR". As written the condition cannot be parsed and
    the whole activity-state validation is lost.

 2. Unclosed string literal in the EXERCISE branch (cardiology line 55):
      ELSE IF activity_state == "EXERCISE
    Fixed to "EXERCISE" and given its missing THEN. As written it swallows
    the rest of the block.

 3. Missing THEN keywords: 167 of the 266 IF / ELSE IF conditions in the
    seven files have no THEN on the closing line of their condition.
    Per file: cardiology 35 of 53, pulmonary 37 of 39, neurocognition 11
    of 37, musculoskeletal 15 of 33, radiation 10 of 21, trauma 12 of 36,
    triage 44 of 44, shared functions 3 of 3. Every one was completed in
    the JavaScript. This is the single largest defect class: as written,
    none of the modules is executable pseudocode.

 4. Unquoted enum literals (cardiology lines 69, 85, 91, 126):
      ELSE IF activity_state == REST
      ELSE IF activity_state == SLEEP
      ELSE IF activity_state == UNKNOWN
      IF activity_state != EXERCISE
    REST / SLEEP / UNKNOWN / EXERCISE were bare identifiers there but
    quoted strings everywhere else. Quoted, so the comparisons match the
    enum values.

 5. Broken syncope / presyncope block (cardiology section 27.c / 27.d).
    The syncope IF/END IF was followed by a dangling
      ELSE IF syncope == TRUE
    then an entire presyncope block, then
      ELSE IF syncope != FALSE
    and then the presyncope block appeared a second time. Rebuilt as two
    clean chains: syncope (unavailable / TRUE / invalid) and presyncope
    (unavailable / TRUE / invalid). One alert per symptom, which is what
    the spec comments describe.

 6. Two ELSE branches on one IF in the ECG rhythm section (cardiology
    section 24). An END IF came before
      ELSE
          ADD_ALERT(... "ECG rhythm value is unrecognized.")
    so the chain had a premature close plus an orphan ELSE. Merged into a
    single chain whose final ELSE is the unrecognized-value branch.

 7. Dangling ELSE IF in the ST-segment section (cardiology section 25).
      ELSE IF st_abnormality_detected != FALSE
    sat after the inner chain had already closed, so it belonged to no IF.
    It is now the last ELSE IF of the same chain (the "invalid value"
    branch).

 8. Unscoped variable in the musculoskeletal fallback (line 279):
      AND assessment_incomplete == FALSE
    refers to a variable that does not exist at that scope; it is
    musculo_result.assessment_incomplete. As written the no-abnormality
    code is added even when the assessment was incomplete.

 9. Trailing full stop inside a diagnosis code (pulmonary line 165):
      "POSSIBLY_LOW_SLEEP_RESPIRATORY_RATE."
    The same dot is in the Diagnosis Codes sheet. Removed, so the code
    matches its alert code (POSSIBLY_LOW_SLEEP_RESP_RATE) and can be used
    as a key.

10. "IS NOT AN INTEGER" (neurocognition section 37) is not executable:
    implemented as an integer check on fatigue_pv_lapses.

11. Triage de-duplication was written as prose (section 6):
      IF NO ALERT IN triage_result.alerts HAS BOTH: alert.source == source
      AND alert.code == code
    Implemented as a test on the (source, code) pair.

12. Bare fragment in the triage final status (section 10):
      IF "INTEGRATED_ASSESSMENT_INCOMPLETE" NOT IN triage_result.diagnosis_list
    had no THEN and no body. Implemented as "append if not already present".

13. Inconsistent call syntax: ADD_ALERT (...), ADD_DIAGNOSIS( cardiac_result,
    "X"), ADD_DIAGNOSIS(musculo_result,"X") and similar. Harmless in
    pseudocode, normalised in the JavaScript.

B. LOGIC GAPS AND JUDGEMENT CALLS

14. No orchestration existed. The triage module expects six module results
    and nothing produced them. Built js/core/orchestrator.js, which runs
    the modules in the documented merge order and passes their outputs to
    triage. Career dose resolution is described under ORCHESTRATION above.

15. No value for a normal ECG rhythm. The Enums sheet says "Normal sinus
    rhythm (no value defined in code)", so a healthy crew member's rhythm
    could not be represented: any value that is not one of the abnormal
    classes falls into the "unrecognized rhythm" branch, which sets
    assessment_incomplete and raises ECG_INTERPRETATION_UNRELIABLE. Every
    nominal run would therefore look incomplete. Added NORMAL_SINUS_RHYTHM
    as an accepted normal value that produces no finding. This is the only
    value added to the enums; no threshold and no code was changed.

16. assessment_incomplete placement in the ECG rhythm chain. The spec line
      cardiac_result.assessment_incomplete = TRUE
    sits after the END IF of the unreliable-rhythm branch, so read
    literally it applies to every rhythm class including normal ones.
    Scoped it to the NOISE_ARTIFACT / LEAD_OFF / UNCLASSIFIED branch and
    the unrecognized-value branch, which is what the Enums sheet says
    ("Unreliable = incomplete") and what the comment intends.

17. Triage protocol table and neurocognitive module did not share one
    vocabulary. The table sent ALTERED_CONSCIOUSNESS and
    ELEVATED_ICP_INDICATORS to NEUROLOGICAL_ASSESSMENT_PROTOCOL and
    HIGH_ICP_OR_SEVERE_SANS_RISK to NEUROLOGICAL_EMERGENCY_PROTOCOL, none
    of which the module can emit, while the module reported consciousness
    as the AVPU answer, RESPONDS_TO_VOICE, RESPONDS_TO_PAIN_ONLY and
    UNRESPONSIVE. So "responds to pain only", a priority-1 finding, fell
    through to GENERAL_MEDICAL_REVIEW_PROTOCOL. Fixed in the table, which
    is the smaller change: those three rows now carry the AVPU codes, and
    the two rows that named the unemittable codes were dropped from the
    priority table as well. No module threshold changed.

    The same table sent SEVERE_COGNITIVE_SLOWING and
    MODERATE_COGNITIVE_SLOWING to COGNITIVE_AND_FATIGUE_MONITORING_
    PROTOCOL, and the module never emitted them either, so that protocol
    was unreachable. Fixed in the module instead, because the condition it
    describes is already measured there: where the accuracy decline is
    raised, the module now raises the matching slowing code on the same
    band and the same severity (moderate 1, high 2), so no threshold moved
    and the protocol is reachable through the table as written.

    CRITICAL_FATIGUE and MODERATE_FATIGUE were removed from the table
    entirely, at the author's decision. The module has no fatigue grade of
    its own, only sleep duration and PVT lapses, so turning either into
    "moderate" or "critical" fatigue would have meant inventing a cut-off,
    and adding a self-rating input would have put a question on the entry
    screen for one alert. Fatigue therefore stays what the module measures:
    SHORT_SLEEP_DURATION, REDUCED_SLEEP_DURATION, HIGH_PVT_LAPSES and
    INCREASED_PVT_LAPSES, all answered by GENERAL_MEDICAL_REVIEW_PROTOCOL,
    plus the SLEEP_DEPRIVATION_OR_FATIGUE diagnosis. No protocol lost a
    branch: the cognitive one never read them.

18. Neurocognitive symptom and performance codes (HEADACHE_REPORTED,
    VISUAL_BLURRING_REPORTED, COGNITIVE_PERFORMANCE_CHANGE,
    SLEEP_DEPRIVATION_OR_FATIGUE, HEADACHE_WITH_VISUAL_BLURRING, ...) have
    no entry in the protocol table, so they fall through to
    GENERAL_MEDICAL_REVIEW_PROTOCOL, which is the protocol that answers
    them in this build. Noted here so it is not mistaken for a bug. Adding
    protocols for them would have been inventing clinical management
    content.

19. Thresholds deliberately left open cannot be left open in a running
    app. These are placeholders, every one labelled PLACEHOLDER in the
    interface and editable there:
      pulmonary.CABIN_CO2_WARNING_THRESHOLD        3.0 mmHg
      musculoskeletal.BMD_CHANGE_WARNING_PCT       1.0 % / 30 days
      musculoskeletal.BMD_CHANGE_HIGH_PCT          2.0 % / 30 days
      radiation.DAILY_RADIATION_WARNING_THRESHOLD  1.0 mSv/day
      radiation.DAILY_RADIATION_HIGH_THRESHOLD     2.0 mSv/day
      radiation.CABIN_CO2_HIGH_THRESHOLD_MMHG      4.0 mmHg
    The numbers taken from the spec are locked in the interface and labelled SPEC:
      neurocognitive 25 / 50 %, 10 / 20 points, 6 / 4 h, 3 / 5 lapses
      radiation.CAREER_DOSE_LIMIT_MSV              600.0 mSv (written for the competition the
        number but called it a default placeholder - kept as written)
      radiation.CABIN_CO2_WARNING_THRESHOLD_MMHG   3.0 mmHg
    Every other clinical cut-off in the modules is a literal in the module code
    and is unchanged; the full list is printed under the threshold table in
    the app.

20. Thresholds passed as parameters. The musculoskeletal function takes
    BMD_CHANGE_WARNING_PCT and BMD_CHANGE_HIGH_PCT as arguments, and the
    pulmonary module reads CABIN_CO2_WARNING_THRESHOLD as an input. They
    are passed in from configuration rather than hard-coded, which is what
    the original signatures say.

21. Asymmetry kept: the pulmonary module raises no alert for an incomplete
    assessment, only the diagnosis RESPIRATORY_ASSESSMENT_INCOMPLETE, while
    the other five modules also raise a severity-0 alert. Kept as written.

22. The trauma module computes the Shock Index from heart rate and systolic
    BP whether or not an injury was reported. A tachycardic, hypotensive
    cardiac event therefore also produces HIGH_SHOCK_INDEX and a
    POTENTIALLY_LIFE_THREATENING_TRAUMA_PATTERN diagnosis. Kept, because it
    is by design and the Shock Index is a circulatory signal, but the
    Arrhythmia scenario shows it happening so it is not a surprise.

23. Musculoskeletal can report both SIGNIFICANT_GRIP_STRENGTH_DECLINE and
    GRIP_STRENGTH_DECLINE for the same reading (the severity-specific code
    is added in the grip block, then the generic flag is added again in the
    final classification). Same for bone density. ADD_DIAGNOSIS only
    de-duplicates identical codes, so both appear. Kept; the interface
    shows both rather than hiding one.

24. Additive, display-only fields. Each module now also returns its own
    internal variables (cardiac map_mmhg and is_exercise, neuro
    reaction_delay_pct / cognitive_decline_points / memory_decline_points /
    flags, musculoskeletal grip_drop_pct / flags, trauma shock_index /
    flags, radiation flags, pulmonary context flags) so the dashboard can
    show the numbers behind each decision. No module reads them, no
    threshold changed, and the result shape defined in the spec is untouched.

25. Headline state for a data-quality-only result (presentation only, added
    after the first build). A crew member whose sensors have all dropped out
    produces priority 5 GREY - correctly, because the triage rules only escalate
    on clinical alerts - which on screen looked identical to the healthy
    nominal crew member. Read cold, that says "fine" when in fact nothing
    could be assessed. So when the triage result carries no alert above
    priority 5 and assessment_incomplete is true, the headline area now
    reads "NO DATA / ASSESSMENT INCOMPLETE - MISSING SENSOR DATA" in a
    violet dashed panel with a hazard stripe, clearly unlike both the grey
    low-priority panel and the red emergency panel, and the underlying
    priority 5 GREY is still shown in the same panel. Any clinical alert
    (priority 1-4) keeps the ordinary priority headline. The triage logic,
    thresholds, tiers and colours are unchanged - this is a rendering
    decision in js/ui/app.js, not a change to the model.

C. DELIBERATELY NOT CHANGED
   * Every clinical threshold, band and severity value in the six modules
     and the triage mapping (see item 19 for the list).
   * Every diagnosis code, alert code, alert message, severity, priority,
     colour and protocol name.
   * Variable names, module names and function names.
   * The triage merge order and tier names, including the fact that
     priority 3 is called "environmental" even though it also carries
     clinical findings (significant arrhythmia, low SpO2). That is the name
     I gave it, so the interface uses it.

KNOWN LIMITS
------------------------------------------------------------------------
  * Thresholds are provisional and Earth-derived. I say so in the spec
    (SpO2/EtCO2/ respiratory-rate numbers "will change in space"), and the
    placeholders in item 19 are demo values, not mission values.
  * The data is mocked. There is no sensor integration, no persistence and
    no history; each render is a fresh evaluation of the current inputs.
  * The Shock Index and every other derived value are computed exactly as
    the spec specifies, not clinically validated.
  * Nothing here has been reviewed by a clinician or a flight surgeon.

CREDITS
------------------------------------------------------------------------
Specification, pseudocode, catalogue, thresholds and clinical reasoning:
Fatema Muhamad Mahmoud, for the NASA Space Apps Challenge 2026 local event
(6th of October). This build implements that design; the fixes and
judgement calls listed above are the only places it departs from the text.
