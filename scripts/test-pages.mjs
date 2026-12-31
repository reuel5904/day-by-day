import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
await build({
  entryPoints: ['web/src/training-model.ts', 'web/src/exercises.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outdir: '.work/pages-test',
  outExtension: { '.js': '.mjs' },
});
const {
  calendar,
  programAt,
  programsIn,
  canUndoRepeat,
  defaultRepeat,
  earliestRepeat,
  lastLoggedDate,
  previewRepeat,
  repeatableProgramAt,
  repeatChanges,
  repeatKey,
  setCount,
  undoRepeatChanges,
  undoRepeatNotice,
  validEventData,
  heads,
  latest,
  streaks,
  onTime,
  deadline,
  effectiveDate,
  moveWorkout,
  mergeEvents,
  validateEvents,
  resultEntries,
  completionChanges,
  completionKey,
  currentVariation,
  isOtherCardio,
  isSetComplete,
  otherCardioChanges,
  setKey,
  untickChanges,
  workoutStatus,
  prescriptionLine,
  finishedProgramAt,
  finishedPrograms,
  screenFromHash,
  hashForScreen,
  clockOf,
  clockSeconds,
  clockStops,
  startClock,
  pauseClock,
  workoutDuration,
  formatClock,
  formatDuration,
  weekStep,
  workoutDueOn,
} = await import('../.work/pages-test/training-model.mjs');
const { EXERCISES } = await import('../.work/pages-test/exercises.mjs');
const days = calendar({});
let count = 0;
function test(name, fn) {
  fn();
  count++;
  console.log('✓ ' + name);
}
const event = (id, entity, data, parents = []) => ({
  id,
  entity,
  data,
  parents,
  at: '2026-10-19T12:00:00.000Z',
});
const moved = (date, due) =>
  event(`move-${date}`, `schedule:${date}`, { due, originalDate: date, lateMove: false });
const requiredSets = (date) =>
  days
    .find((d) => d.date === date)
    .sections.filter((s) => s.kind !== 'prep')
    .flatMap((s) =>
      s.exercises.flatMap((e) => Array.from({ length: e.count }, (_, i) => `${e.id}:${i}`)),
    );
const tick = (date, sets, actualDate = date) =>
  sets.map((set) =>
    event(`tick-${date}-${set}`, `completion:${date}:${set}`, {
      completed: true,
      day: date,
      actualDate,
    }),
  );
const exerciseOf = (date, id) =>
  days
    .find((d) => d.date === date)
    .sections.flatMap((s) => s.exercises)
    .find((e) => e.id === id);
let changeId = 0;
const changeEvents = (changes, map = {}) =>
  changes.map((c) =>
    event(
      'change' + changeId++,
      c.entity,
      c.data,
      (map[c.entity] || []).map((e) => e.id),
    ),
  );
const advancedTo = (name, variation) =>
  heads([event('advance-' + name, `stage:${name}`, { variation, previous: '' })]);
const sectionWith = (text) => days.flatMap((d) => d.sections).find((s) => s.text.startsWith(text));
// What the original text parser produced for every workout up to Oct 22, as
// "sectionExerciseId:sets:unit". Saved results are keyed by these IDs, so they must not change.
const beforeConversion = {
  '2026-10-13':
    'b0e0:1:check b1e0:1:run b2e0:3:sec b3e0:2:sec b4e0:3:reps b5e0:3:reps b6e0:1:check',
  '2026-10-14':
    'b0e0:1:check b1e0:4:reps b2e0:3:reps b2e1:3:reps b3e0:3:reps b4e0:3:reps b4e1:3:reps',
  '2026-10-15':
    'b0e0:1:check b1e0:1:run b2e0:3:sec b3e0:2:sec b4e0:3:reps b5e0:3:reps b6e0:1:check',
  '2026-10-16':
    'b0e0:1:check b1e0:4:reps b2e0:3:reps b2e1:3:reps b3e0:3:reps b4e0:3:reps b4e1:3:reps b5e0:1:sec',
  '2026-10-17': 'b0e0:1:run b1e0:1:check',
  '2026-10-18': '',
  '2026-10-19':
    'b0e0:1:check b1e0:4:reps b2e0:3:reps b2e1:3:reps b3e0:3:reps b4e0:3:reps b4e1:3:reps',
  '2026-10-20':
    'b0e0:1:check b1e0:1:run b2e0:3:sec b3e0:3:sec b4e0:2:sec b5e0:3:reps b6e0:3:reps b7e0:1:check',
  '2026-10-21':
    'b0e0:1:check b1e0:4:reps b2e0:3:reps b2e1:3:reps b3e0:3:reps b4e0:3:reps b4e1:3:reps',
  '2026-10-22':
    'b0e0:1:check b1e0:1:run b2e0:3:sec b3e0:3:sec b4e0:2:sec b5e0:3:reps b6e0:3:reps b7e0:1:check',
};
test('Workouts up to Oct 22 keep the IDs, set counts and units their history uses', () => {
  for (const [date, expected] of Object.entries(beforeConversion)) {
    const d = days.find((d) => d.date === date);
    const actual = d.sections
      .flatMap((s) => s.exercises.map((e) => `${e.id}:${e.count}:${e.unit}`))
      .join(' ');
    assert.equal(actual, expected, date);
  }
});
const daysOf = (program) => days.filter((d) => d.program === program);
const fundamentals = daysOf('2026-11-16');
const squareOne = daysOf('2027-01-04');
test('The earlier program keeps all 34 dated days with their written prescriptions', () => {
  const earlier = daysOf('2026-10-13');
  assert.equal(earlier.length, 34);
  assert.equal(earlier[0].date, '2026-10-13');
  assert.equal(earlier.at(-1).date, '2026-11-15');
  assert.equal(programsIn({})[0].weeks.join(), 'R1,R2,R3,W1,W2');
  for (const d of days) for (const s of d.sections) assert.ok(s.text && s.exercises.length, d.date);
});
test('Fundamentals ends after F1, on Nov 22, and nothing is scheduled until Square One', () => {
  assert.equal(fundamentals.length, 7);
  assert.equal(fundamentals[0].date, '2026-11-16');
  assert.equal(fundamentals.at(-1).date, '2026-11-22');
  assert.deepEqual(
    programsIn({}).map((p) => [p.id, p.title, p.start, p.end]),
    [
      ['2026-10-13', 'Stronger by January', '2026-10-13', '2026-11-15'],
      ['2026-11-16', 'Fundamentals', '2026-11-16', '2026-11-22'],
      ['2027-01-04', 'Square One', '2027-01-04', '2027-03-28'],
    ],
  );
  assert.deepEqual(programsIn({})[1].weeks, ['F1']);
  assert.deepEqual(
    days.filter((d) => d.date > '2026-11-22' && d.date < '2027-01-04'),
    [],
  );
  // No date belongs to two programs.
  assert.equal(new Set(days.map((d) => d.date)).size, days.length);
});
// What the owner sees for each exercise on a date: variation, sets × number, tempo, rest.
const written = (date) =>
  days
    .find((d) => d.date === date)
    .sections.filter((s) => s.kind !== 'prep')
    .flatMap((s) =>
      s.exercises.map((e) =>
        [
          `${e.name} [${e.variation}] ${e.count}×${e.target || 'max'}`,
          e.unit === 'sec' ? 's' : e.unit === 'run' ? ' mi' : '',
          e.sides ? '/side' : '',
          e.tempo && ` @ ${e.tempo}`,
          s.rest ? ` · rest ${s.rest}` : '',
          e.test ? ' · test' : '',
        ].join(''),
      ),
    );
test('F1 starts every exercise at its written number', () => {
  const lower = [
    'Pike Push-Ups [Standard] 3×8 · rest 90',
    'Bulgarian Split Squats [Standard] 3×12/side · rest 90',
    'Glute Bridge [Single-Leg] 3×8/side · rest 60',
  ];
  const monday = [
    'Negative Pull-Ups [Standard] 4×3 @ 5s · rest 120',
    'Rows [Standard] 3×8 · rest 90',
    'Push-Ups [Standard] 3×16 · rest 90',
    ...lower,
  ];
  const core = [
    'Hanging Knee Raises [Standard] 3×8 · rest 60',
    'Hollow Hold [tucked] 3×30s · rest 45',
    'Side Plank [Standard] 2×50s/side · rest 45',
    'Calf Raises [single-leg] 3×12/side · rest 45',
  ];
  assert.deepEqual(written('2026-11-16'), monday);
  assert.deepEqual(written('2026-11-17'), [
    'Run [Easy run] 1×2.5 mi',
    'Strides [Standard] 4×15s',
    ...core,
  ]);
  assert.deepEqual(written('2026-11-18'), [
    'Negative Pull-Ups [chin-up grip] 4×3 @ 5s · rest 120',
    'Rows [Standard] 3×8 · rest 90',
    'Push-Ups [Decline] 3×10 · rest 90',
    ...lower,
  ]);
  assert.deepEqual(written('2026-11-19'), ['Run [Easy run] 1×2.5 mi', ...core]);
  assert.deepEqual(written('2026-11-20'), [
    ...monday,
    'Pull-Ups [Standard] 1×max · rest 120 · test',
    'Dead Hang [Standard] 1×maxs · test',
  ]);
  assert.deepEqual(written('2026-11-21'), ['Run [Easy run] 1×2.5 mi']);
  assert.deepEqual(written('2026-11-22'), []);
});
const exercisesIn = (programDays) =>
  programDays.flatMap((d) =>
    d.sections.flatMap((s) => s.exercises.map((e) => ({ ...e, date: d.date }))),
  );
const fundamentalsExercises = exercisesIn(fundamentals);
const squareOneExercises = exercisesIn(squareOne);
test('Every Fundamentals and Square One set has one fixed number, except the tests', () => {
  for (const d of [...fundamentals, ...squareOne])
    for (const s of d.sections) assert.equal(s.alternatives, undefined);
  for (const e of [...fundamentalsExercises, ...squareOneExercises]) {
    const where = `${e.date} ${e.name}`;
    assert.equal(e.progression, false, where);
    if (e.unit === 'check') continue;
    if (e.test) assert.equal(e.target, '', where);
    else assert.match(e.target, /^\d+(\.\d+)?$/, where);
  }
});
test('Ticking a Fundamentals set records its number and written variation, whatever was stored', () => {
  const decline = fundamentalsExercises.find((e) => e.date === '2026-11-18' && e.id === 'b2e1');
  const stored = advancedTo('Push-Ups', 'Archer');
  assert.equal(currentVariation(stored, decline), 'Decline');
  const key = setKey('2026-11-18', decline, 0);
  const events = changeEvents(
    completionChanges(stored, [{ key, exercise: decline }], '2026-11-18', '2026-11-18'),
  );
  assert.equal(validateEvents(events), true);
  const [result] = resultEntries(heads(events));
  assert.equal(result.name, 'Push-Ups');
  assert.equal(result.value, 10);
  assert.equal(result.variation, 'Decline');
  const monday = fundamentalsExercises.find((e) => e.date === '2026-11-16' && e.id === 'b2e1');
  assert.equal(currentVariation(stored, monday), 'Standard');
});
test('Square One runs 84 days from Jan 4 to Mar 28, five workouts a week with weekends off', () => {
  assert.equal(squareOne.length, 84);
  assert.equal(squareOne[0].date, '2027-01-04');
  assert.equal(squareOne.at(-1).date, '2027-03-28');
  const week = ['Strength', 'Run + Core', 'Strength', 'Run + Core', 'Strength', 'Rest', 'Rest'];
  for (const [i, d] of squareOne.entries()) {
    assert.equal(d.code, `S${Math.floor(i / 7) + 1}`, d.date);
    assert.equal(d.title, week[i % 7], d.date);
    assert.equal(d.sections.length === 0, d.title === 'Rest', d.date);
  }
});
test('S1 starts every exercise low', () => {
  assert.deepEqual(written('2027-01-04'), [
    'Negative Pull-Ups [Standard] 3×2 @ 3s · rest 90',
    'Calf Raises [single-leg] 3×8/side · rest 90',
    'Push-Ups [Standard] 3×8 · rest 90',
    'Split Squats [Standard] 3×8/side · rest 90',
    'Rows [Standard] 3×8 · rest 90',
    'Glute Bridge [Standard] 3×8 @ 3s hold · rest 90',
  ]);
  assert.deepEqual(written('2027-01-05'), [
    'Run [Easy run] 1×1.5 mi',
    'Hollow Hold [tucked] 3×20s · rest 45',
    'Side Plank [Standard] 3×20s/side · rest 45',
  ]);
});
test('S5 and S9 move to harder versions and start again at 8 reps', () => {
  assert.deepEqual(written('2027-02-01'), [
    'Negative Pull-Ups [Standard] 3×2 @ 5s · rest 90',
    'Calf Raises [single-leg] 3×8/side @ 3s · rest 90',
    'Push-Ups [Decline] 3×8 · rest 90',
    'Bulgarian Split Squats [Standard] 3×8/side · rest 90',
    'Rows [feet further forward] 3×8 · rest 90',
    'Glute Bridge [Single-Leg] 3×8/side · rest 90',
  ]);
  assert.deepEqual(written('2027-02-02'), [
    'Run [Easy run] 1×2 mi',
    'Hanging Knee Raises [Standard] 3×8 · rest 45',
    'Side Plank [Standard] 3×35s/side · rest 45',
  ]);
  assert.deepEqual(written('2027-03-01'), [
    'Negative Pull-Ups [Standard] 3×2 @ 7s · rest 90',
    'Calf Raises [single-leg, 10 lb backpack] 3×8/side @ 3s · rest 90',
    'Push-Ups [Decline] 3×8 @ 3s · rest 90',
    'Bulgarian Split Squats [Standard] 3×8/side @ 3s · rest 90',
    'Rows [body nearly flat] 3×8 · rest 90',
    'Glute Bridge [Single-Leg, foot on the bed] 3×8/side · rest 90',
  ]);
  assert.deepEqual(written('2027-03-02'), [
    'Run [Easy run] 1×2.5 mi',
    'Hanging Knee Raises [Standard] 3×8 @ 3s · rest 45',
    'Side Plank [top leg raised] 3×20s/side · rest 45',
  ]);
});
// The Monday, Tuesday and so on of each Square One week, S1 to S12.
const weekdays = (weekday) => squareOne.filter((_, i) => i % 7 === weekday);
const [mondays, tuesdays, wednesdays, thursdays, fridays] = [0, 1, 2, 3, 4].map(weekdays);
test('Square One climbs for three weeks and eases off in the fourth, every month', () => {
  // An exercise's sets × number in each week that has it.
  const weekly = (name) =>
    squareOneExercises
      .filter((e) => e.name === name && [...mondays, ...tuesdays].some((d) => d.date === e.date))
      .map((e) => `${e.count}×${e.target}`);
  const reps = ['3×8', '3×10', '3×12', '2×8'];
  const negatives = ['3×2', '3×3', '3×4', '2×2'];
  assert.deepEqual(weekly('Negative Pull-Ups'), [...negatives, ...negatives, ...negatives]);
  for (const name of ['Calf Raises', 'Push-Ups', 'Rows', 'Glute Bridge'])
    assert.deepEqual(weekly(name), [...reps, ...reps, ...reps], name);
  assert.deepEqual(weekly('Split Squats'), reps);
  assert.deepEqual(weekly('Bulgarian Split Squats'), [...reps, ...reps]);
  assert.deepEqual(weekly('Hollow Hold'), ['3×20', '3×25', '3×30', '2×20']);
  assert.deepEqual(weekly('Hanging Knee Raises'), [...reps, ...reps]);
  assert.deepEqual(
    weekly('Side Plank'),
    [20, 25, 30, 20, 35, 40, 45, 30, 20, 25, 30, 20].map((s, i) => `${i % 4 === 3 ? 2 : 3}×${s}`),
  );
  // The version stays the same for the whole month.
  const versions = (d) => written(d.date).map((line) => line.replace(/\d+×[\d.]+/, ''));
  for (const list of [mondays, tuesdays])
    for (const [i, d] of list.entries())
      assert.deepEqual(versions(d), versions(list[i - (i % 4)]), d.date);
});
test('A Square One week repeats one strength workout and one run, changing only the grip', () => {
  const onChinUpGrip = (line) =>
    line.replace('Negative Pull-Ups [Standard]', 'Negative Pull-Ups [chin-up grip]');
  const withoutTests = (d) => written(d.date).filter((line) => !line.endsWith('test'));
  for (const [i, monday] of mondays.entries()) {
    assert.deepEqual(written(wednesdays[i].date), written(monday.date).map(onChinUpGrip));
    assert.deepEqual(withoutTests(fridays[i]), written(monday.date));
    // S12's two runs differ.
    if (i < 11) assert.deepEqual(written(thursdays[i].date), written(tuesdays[i].date));
  }
});
test('Square One runs trade walking for running until S12 has none', () => {
  const run = (d) => d.sections.find((s) => s.kind === 'run');
  const lines = [
    'Run: 1.5 mi easy, run 1 min, walk 1 min, repeat',
    'Run: 1.75 mi easy, run 2 min, walk 1 min, repeat',
    'Run: 2 mi easy, run 3 min, walk 1 min, repeat',
    'Run: 1.5 mi easy, run 3 min, walk 1 min, repeat',
    'Run: 2 mi easy, run 4 min, walk 1 min, repeat',
    'Run: 2.25 mi easy, run 5 min, walk 1 min, repeat',
    'Run: 2.5 mi easy, run 8 min, walk 1 min, repeat',
    'Run: 1.75 mi easy, run 8 min, walk 1 min, repeat',
    'Run: 2.5 mi easy, run 10 min, walk 1 min, repeat',
    'Run: 2.75 mi easy, run 15 min, walk 1 min, repeat',
    'Run: 2.75 mi easy, run 20 min, walk 1 min, repeat',
  ];
  const miles = [1.5, 1.75, 2, 1.5, 2, 2.25, 2.5, 1.75, 2.5, 2.75, 2.75];
  for (const [list, lastLine, lastMiles] of [
    [tuesdays, 'Run: 2 mi easy, no walking', 2],
    [thursdays, 'Run: 3 mi easy, no walking', 3],
  ]) {
    assert.deepEqual(
      list.map((d) => run(d).text),
      [...lines, lastLine],
    );
    assert.deepEqual(
      list.map((d) => Number(run(d).exercises[0].target)),
      [...miles, lastMiles],
    );
  }
});
test('Square One tests one strict Pull-Up, after the warm-up on the last Friday of each month', () => {
  assert.deepEqual(
    squareOneExercises.filter((e) => e.test).map((e) => [e.date, e.name, e.id]),
    [
      ['2027-01-29', 'Pull-Ups', 'b1e0'],
      ['2027-02-26', 'Pull-Ups', 'b1e0'],
      ['2027-03-26', 'Pull-Ups', 'b1e0'],
    ],
  );
  assert.equal(written('2027-01-29')[0], 'Pull-Ups [Standard] 1×max · rest 120 · test');
});
test('The numbers in each Square One superset line are the ones its sets record', () => {
  for (const s of squareOne.flatMap((d) => d.sections).filter((s) => s.kind === 'superset')) {
    const [, rounds, pair] = s.text.match(/Superset ×(\d): (.+) · rest \d+s$/);
    const numbers = pair.split(' → ').map((part) => part.match(/ (\d+)s?(?:\/\w+)?(?: @ .+)?$/)[1]);
    assert.deepEqual(
      s.exercises.map((e) => [e.count, e.target]),
      numbers.map((n) => [Number(rounds), n]),
      s.text,
    );
  }
});
for (const [id, title] of [
  ['2026-11-16', 'Fundamentals'],
  ['2027-01-04', 'Square One'],
])
  test(`The ${title} roadmap and its structured data agree line for line`, () => {
    const programDays = daysOf(id);
    const file = `web/src/programs/${id}/roadmap.md`;
    const lines = readFileSync(file, 'utf8').replaceAll('**', '').split('\n');
    assert.deepEqual(
      lines.filter((l) => l.startsWith('- ')).map((l) => l.slice(2)),
      programDays.flatMap((d) => d.sections.map((s) => s.text)),
    );
    const label = (date, opts) => new Date(date + 'T12:00:00').toLocaleDateString('en-US', opts);
    assert.deepEqual(
      lines.filter((l) => /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) /.test(l)),
      programDays.map(
        (d) =>
          `${label(d.date, { weekday: 'short' })} ${label(d.date, { month: 'short', day: 'numeric' })} · ${d.title}`,
      ),
    );
    // Each week's heading, with the note under it.
    assert.deepEqual(
      lines.flatMap((l, i) =>
        l.startsWith('## ') ? [`${l.replace(/^## (\w+) · .* · /, '$1 ')}: ${lines[i + 2]}`] : [],
      ),
      [...new Set(programDays.map((d) => `${d.code} ${d.phase}: ${d.note}`))],
    );
    // The program's own note, after the sentence that gives its dates.
    assert.equal(
      lines[2].replace(/^Every (?:session|workout) from .+? through .+?\. /, ''),
      programsIn({}).find((p) => p.id === id).note,
    );
  });
test('Every exercise is on the shared exercise list', () => {
  for (const d of days)
    for (const s of d.sections)
      for (const e of s.exercises) assert.ok(EXERCISES.includes(e.name), `${d.date} ${e.name}`);
});
test('Keep the unmatched extra push-up set', () => {
  const s = days.find((d) => d.date === '2026-10-26').sections[2];
  assert.equal(s.exercises[0].count, 4);
  assert.equal(s.exercises[1].count, 3);
});
test('Keep negative tempo separate from rep count', () => {
  const [e] = sectionWith('C. Negative Pull-Ups: 3×2 @ 4s').exercises;
  assert.equal(e.count, 3);
  assert.equal(e.unit, 'reps');
  assert.equal(e.target, '2');
  assert.equal(e.tempo, '4s');
});
test('A max dead hang is one hold, not three guessed sets', () => {
  const [e] = sectionWith('Max Dead Hang: 1× max.').exercises;
  assert.equal(e.count, 1);
  assert.equal(e.name, 'Dead Hang');
  assert.equal(e.unit, 'sec');
});
test('Do not confuse a two-leg variation with unilateral work', () => {
  const bridge = sectionWith(
    'D. Superset ×3: Pike chain 6-12 [Floor Pike] → Glute Bridge chain 15-20 [two-leg]',
  );
  assert.equal(bridge.exercises[1].sides, false);
});
test('Progression suggestions apply only to W1 and W2 rep ranges, never to pull-ups or chin-ups', () => {
  const advancing = days.flatMap((d) =>
    d.sections.flatMap((s) => s.exercises.filter((e) => e.progression).map(() => d.code)),
  );
  assert.deepEqual([...new Set(advancing)], ['W1', 'W2']);
  for (const d of days)
    for (const s of d.sections)
      for (const e of s.exercises.filter((e) => e.progression)) {
        assert.notEqual(e.top, null);
        assert.doesNotMatch(e.name, /Pull-Ups|Chin-Ups/);
      }
});
test('A workout is complete once every exercise set is ticked; warm-ups are optional', () => {
  const d = days.find((d) => d.date === '2026-10-19');
  const status = workoutStatus(d, heads(tick(d.date, requiredSets(d.date))), '2026-10-19');
  assert.equal(status.id, 'complete');
  assert.equal(status.actualDate, '2026-10-19');
});
test('A started workout becomes partial once its scheduled date passes', () => {
  const d = days.find((d) => d.date === '2026-10-19');
  const map = heads(tick(d.date, requiredSets(d.date).slice(0, 3)));
  assert.equal(workoutStatus(d, map, '2026-10-19').id, 'started');
  assert.equal(workoutStatus(d, map, '2026-10-20').id, 'partial');
  assert.equal(workoutStatus(d, {}, '2026-10-20').id, 'empty');
});
test('A workout finished on a later day is complete but not on time', () => {
  const d = days.find((d) => d.date === '2026-10-19');
  const [first, ...rest] = requiredSets(d.date);
  const map = heads([...tick(d.date, [first]), ...tick(d.date, rest, '2026-10-20')]);
  assert.equal(workoutStatus(d, map, '2026-10-21').actualDate, '2026-10-20');
  assert.equal(onTime(d, map), false);
});
test('Concurrent offline edits remain conflicts until explicitly resolved', () => {
  const root = event('a', 'notes:2026-10-19', { text: 'old' });
  const left = event('b', root.entity, { text: 'left' }, ['a']);
  const right = event('c', root.entity, { text: 'right' }, ['a']);
  const all = mergeEvents([root, left], [root, right]);
  assert.equal(all.length, 3);
  const map = heads(all);
  assert.equal(map[root.entity].length, 2);
  assert.equal(latest(map, root.entity), undefined);
  const resolved = event('d', root.entity, { text: 'selected' }, ['b', 'c']);
  assert.equal(latest(heads([...all, resolved]), root.entity).text, 'selected');
});
test('Scheduled rest preserves a streak without a check-in; today is not prematurely missed', () => {
  const events = ['2026-10-16', '2026-10-17'].flatMap((d) => tick(d, requiredSets(d)));
  assert.deepEqual(streaks(heads(events), '2026-10-19'), { current: 2, best: 2 });
  assert.equal(streaks(heads(events), '2026-10-20').current, 0);
});
test('Partial and late workouts are activity, not on-time completion', () => {
  const d = days.find((d) => d.date === '2026-10-19');
  const partial = event('p', 'session:' + d.date, { status: 'partial', actualDate: d.date });
  assert.equal(onTime(d, heads([...tick(d.date, requiredSets(d.date).slice(1)), partial])), false);
  assert.equal(onTime(d, heads(tick(d.date, requiredSets(d.date), '2026-10-20'))), false);
});
test('Moving an already-missed workout does not erase its original deadline', () => {
  const d = days.find((d) => d.date === '2026-10-19');
  const events = [
    event('m', 'schedule:' + d.date, { due: '2026-10-21', originalDate: d.date, lateMove: true }),
    ...tick(d.date, requiredSets(d.date), '2026-10-21'),
  ];
  assert.equal(onTime(d, heads(events)), false);
});
test('Moving a workout again before its scheduled date passes keeps it on time', () => {
  const d = days.find((d) => d.date === '2026-10-21');
  const first = event(
    'move1',
    'schedule:' + d.date,
    moveWorkout(d, heads([]), '2026-10-20', '2026-10-23'),
  );
  const second = event(
    'move2',
    'schedule:' + d.date,
    moveWorkout(d, heads([first]), '2026-10-22', '2026-10-24'),
    [first.id],
  );
  const done = tick(d.date, requiredSets(d.date), '2026-10-24');
  assert.equal(second.data.lateMove, false);
  assert.equal(deadline(d, heads([first, second])), '2026-10-24');
  assert.equal(onTime(d, heads([first, second, ...done])), true);
});
test('A workout missed twice keeps the first scheduled date it missed as its deadline', () => {
  const d = days.find((d) => d.date === '2026-10-21');
  const moves = [];
  for (const [today, due] of [
    ['2026-10-20', '2026-10-23'],
    ['2026-10-25', '2026-10-27'],
    ['2026-10-28', '2026-10-30'],
  ]) {
    const parents = moves.length ? [moves.at(-1).id] : [];
    const data = moveWorkout(d, heads(moves), today, due);
    moves.push(event('move' + moves.length, 'schedule:' + d.date, data, parents));
  }
  assert.equal(validateEvents(moves), true);
  assert.equal(effectiveDate(d, heads(moves)), '2026-10-30');
  assert.equal(deadline(d, heads(moves)), '2026-10-23');
});
test('Imported completion never creates measured performance or an assumed training date', () => {
  const events = [
    event('v1', 'session:2026-10-16', { status: 'legacy-complete', actualDate: null }),
  ];
  assert.equal(validateEvents(events), true);
  assert.equal(resultEntries(heads(events)).length, 0);
  assert.equal(streaks(heads(events), '2026-10-19').current, 0);
});
test('Reject malformed imported results and unsafe entity names', () => {
  assert.equal(validateEvents([event('bad', '__proto__', { text: 'bad' })]), false);
  assert.equal(
    validateEvents([event('bad', 'set:2026-10-19:b1e0:0', { value: { bad: 'shape' } })]),
    false,
  );
  assert.equal(validateEvents([event('bad', 'notes:2026-10-19', { text: 23 })]), false);
});
test('Ticking a fixed-target set records that target as its result', () => {
  const hold = exerciseOf('2026-10-13', 'b2e0');
  const key = setKey('2026-10-13', hold, 0);
  const events = changeEvents(
    completionChanges({}, [{ key, exercise: hold }], '2026-10-13', '2026-10-13'),
  );
  assert.equal(validateEvents(events), true);
  const map = heads(events);
  assert.equal(isSetComplete(map, key), true);
  const [result] = resultEntries(map);
  assert.equal(result.value, 20);
  assert.equal(result.unit, 'sec');
  assert.equal(result.variation, 'tucked');
  assert.equal(result.asPrescribed, true);
});
test('Ticking a set that Finish early marked skipped still records its target', () => {
  const hold = exerciseOf('2026-10-13', 'b2e0');
  const key = setKey('2026-10-13', hold, 0);
  const skipped = [event('skipped', key, { skipped: true, day: '2026-10-13' })];
  const map = heads(skipped);
  const ticked = changeEvents(
    completionChanges(map, [{ key, exercise: hold }], '2026-10-13', '2026-10-13'),
    map,
  );
  assert.equal(resultEntries(heads([...skipped, ...ticked]))[0].value, 20);
});
test('An exercise without a progression rule shows its written variation, whatever was stored', () => {
  const hold = exerciseOf('2026-10-13', 'b2e0');
  assert.equal(currentVariation(advancedTo('Hollow Hold', 'one-leg'), hold), 'tucked');
});
test('Ticking a fixed-target set records the written variation, whatever was stored', () => {
  const hold = exerciseOf('2026-10-13', 'b2e0');
  const key = setKey('2026-10-13', hold, 0);
  const stored = advancedTo('Hollow Hold', 'one-leg');
  const events = changeEvents(
    completionChanges(stored, [{ key, exercise: hold }], '2026-10-13', '2026-10-13'),
  );
  assert.equal(resultEntries(heads(events))[0].variation, 'tucked');
});
test('An exercise with a progression rule shows and records its stored current variation', () => {
  const pushUps = exerciseOf('2026-11-02', 'b2e0');
  assert.equal(currentVariation({}, pushUps), 'Standard');
  const stored = advancedTo('Push-Ups', 'Decline');
  assert.equal(currentVariation(stored, pushUps), 'Decline');
  // A ticked fixed target records it too. No written exercise pairs a rule with a fixed target.
  const fixed = { ...pushUps, target: '12' };
  const key = setKey('2026-11-02', fixed, 0);
  const events = changeEvents(
    completionChanges(stored, [{ key, exercise: fixed }], '2026-11-02', '2026-11-02'),
  );
  assert.equal(resultEntries(heads(events))[0].variation, 'Decline');
});
test('Ticking a range or a max test records completion without a number', () => {
  for (const [date, id] of [
    ['2026-11-02', 'b2e0'],
    ['2026-10-16', 'b5e0'],
  ]) {
    const e = exerciseOf(date, id);
    const key = setKey(date, e, 0);
    const map = heads(changeEvents(completionChanges({}, [{ key, exercise: e }], date, date)));
    assert.equal(isSetComplete(map, key), true);
    assert.deepEqual(resultEntries(map), []);
  }
});
test('Ticking a run records its planned distance without a time', () => {
  const run = exerciseOf('2026-10-13', 'b1e0');
  const key = setKey('2026-10-13', run, 0);
  const events = changeEvents(
    completionChanges({}, [{ key, exercise: run }], '2026-10-13', '2026-10-13'),
  );
  assert.equal(validateEvents(events), true);
  const [result] = resultEntries(heads(events));
  assert.equal(result.value, 1);
  assert.equal(result.seconds, undefined);
});
const firstSetOf = (date, id) => {
  const exercise = exerciseOf(date, id);
  return [{ key: setKey(date, exercise, 0), exercise }];
};
const runSets = firstSetOf('2026-10-20', 'b1e0');
const runKey = runSets[0].key;
const didOtherCardio = () =>
  changeEvents(otherCardioChanges({}, runSets, '2026-10-20', '2026-10-20'));
const ran = (id, value) =>
  event(id, runKey, {
    value,
    unit: 'run',
    name: 'Run',
    variation: 'Easy run',
    assistance: '',
    sides: false,
    day: '2026-10-20',
    actualDate: '2026-10-20',
  });
test('Other cardio completes a run without a distance, and the workout can be on time', () => {
  const events = didOtherCardio();
  assert.equal(isSetComplete(heads(events), runKey), true);
  assert.equal(isOtherCardio(heads(events), runKey), true);
  assert.deepEqual(resultEntries(heads(events)), []);
  const rest = requiredSets('2026-10-20').filter((set) => set !== 'b1e0:0');
  const map = heads([...events, ...tick('2026-10-20', rest)]);
  const day = days.find((d) => d.date === '2026-10-20');
  assert.equal(workoutStatus(day, map, '2026-10-20').id, 'complete');
  assert.equal(onTime(day, map), true);
});
test('Unticking other cardio leaves the run open with nothing recorded', () => {
  const events = didOtherCardio();
  const map = heads(events);
  const unticked = heads([
    ...events,
    ...changeEvents(untickChanges(map, runKey, '2026-10-20', '2026-10-20'), map),
  ]);
  assert.equal(isSetComplete(unticked, runKey), false);
  assert.equal(isOtherCardio(unticked, runKey), false);
  assert.deepEqual(resultEntries(unticked), []);
});
test('A distance saved after other cardio makes it a run again', () => {
  const map = heads([...didOtherCardio(), ran('after-all', 1.2)]);
  assert.equal(isSetComplete(map, runKey), true);
  assert.equal(isOtherCardio(map, runKey), false);
  assert.equal(resultEntries(map)[0].value, 1.2);
  const twoToReview = heads([...didOtherCardio(), ran('left', 1.2), ran('right', 1.5)]);
  assert.equal(isOtherCardio(twoToReview, runKey), false);
});
test('Check all leaves a run done as other cardio as it is', () => {
  const map = heads(didOtherCardio());
  assert.deepEqual(completionChanges(map, runSets, '2026-10-20', '2026-10-20'), []);
});
test('Only an open run with nothing recorded can be other cardio', () => {
  const offered = (events, sets = runSets) =>
    otherCardioChanges(heads(events), sets, '2026-10-20', '2026-10-20').length > 0;
  const mark = (id, completed) =>
    event(id, completionKey(runKey), {
      completed,
      day: '2026-10-20',
      actualDate: '2026-10-20',
    });
  assert.equal(offered([]), true);
  // Finishing early marks an open set skipped, which records nothing.
  assert.equal(offered([event('skipped', runKey, { skipped: true })]), true);
  assert.equal(offered([mark('ticked', true)]), false);
  // Unticking keeps a distance you entered, so this run is open but not empty.
  assert.equal(offered([ran('entered', 1.2), mark('unticked', false)]), false);
  assert.equal(offered([mark('here', true), mark('there', false)]), false);
  assert.equal(offered([ran('left', 1.2), ran('right', 1.5)]), false);
  // The warm-up, a hold and an exercise counted in reps.
  for (const id of ['b0e0', 'b2e0', 'b6e0'])
    assert.equal(offered([], firstSetOf('2026-10-20', id)), false, id);
});
test('A history with other cardio validates, and a malformed mark is rejected', () => {
  const [marked] = didOtherCardio();
  assert.equal(validateEvents([marked]), true);
  assert.equal(
    validateEvents([{ ...marked, data: { ...marked.data, otherCardio: 'dancing' } }]),
    false,
  );
});
test('Unticking removes a number that ticking recorded but keeps one you entered', () => {
  const hold = exerciseOf('2026-10-13', 'b2e0');
  const key = setKey('2026-10-13', hold, 0);
  const untick = (events) => {
    const map = heads(events);
    return [...events, ...changeEvents(untickChanges(map, key, '2026-10-13', '2026-10-13'), map)];
  };
  const ticked = changeEvents(
    completionChanges({}, [{ key, exercise: hold }], '2026-10-13', '2026-10-13'),
  );
  const afterTick = heads(untick(ticked));
  assert.equal(isSetComplete(afterTick, key), false);
  assert.deepEqual(resultEntries(afterTick), []);
  const entered = event('entered', key, {
    value: 25,
    unit: 'sec',
    name: 'Hollow Hold',
    variation: 'tucked',
    assistance: '',
    sides: false,
    day: '2026-10-13',
    actualDate: '2026-10-13',
  });
  const unticked = heads(untick([entered]));
  assert.equal(resultEntries(unticked)[0].value, 25);
  // Ticking the set again keeps that number instead of recording the target.
  const again = completionChanges(unticked, [{ key, exercise: hold }], '2026-10-13', '2026-10-13');
  assert.deepEqual(
    again.map((c) => c.entity),
    [completionKey(key)],
  );
});
test('Bulk completion only changes the requested incomplete sets', () => {
  const numeric = event('numeric', 'set:2026-10-19:b1e0:0', {
    value: 3,
    unit: 'reps',
    name: 'Pull-Ups',
    variation: 'Standard',
    assistance: '',
    sides: false,
    day: '2026-10-19',
    actualDate: '2026-10-19',
  });
  const map = heads([numeric]);
  const pullUps = exerciseOf('2026-10-19', 'b1e0');
  const changes = completionChanges(
    map,
    [0, 1].map((i) => ({ key: setKey('2026-10-19', pullUps, i), exercise: pullUps })),
    '2026-10-19',
    '2026-10-19',
  );
  assert.deepEqual(
    changes.map((c) => c.entity),
    ['completion:2026-10-19:b1e0:1', 'set:2026-10-19:b1e0:1'],
  );
  assert.equal(latest(map, numeric.entity).value, 3);
});
test('Unchecking a completion preserves recorded performance', () => {
  const key = 'set:2026-10-19:b1e0:0';
  const numeric = event('number', key, {
    value: 3,
    unit: 'reps',
    name: 'Pull-Ups',
    variation: 'Standard',
    assistance: '',
    sides: false,
    day: '2026-10-19',
    actualDate: '2026-10-19',
  });
  const unchecked = event('uncheck', completionKey(key), {
    completed: false,
    day: '2026-10-19',
    actualDate: '2026-10-19',
  });
  const map = heads([numeric, unchecked]);
  assert.equal(isSetComplete(map, key), false);
  assert.equal(resultEntries(map)[0].value, 3);
});
test('Bulk completion cannot silently resolve a conflicting measurement', () => {
  const key = 'set:2026-10-19:b1e0:0';
  const map = heads([event('left', key, { value: 2 }), event('right', key, { value: 3 })]);
  const pullUps = exerciseOf('2026-10-19', 'b1e0');
  assert.equal(
    completionChanges(map, [{ key, exercise: pullUps }], '2026-10-19', '2026-10-19').length,
    0,
  );
  assert.equal(isSetComplete(map, key), false);
});
test('Undoing a bulk check restores the prior explicit incomplete state', () => {
  const key = 'set:2026-10-19:b1e0:0';
  const before = event('before', completionKey(key), {
    completed: false,
    day: '2026-10-19',
    actualDate: '2026-10-19',
  });
  const checked = event('checked', before.entity, { ...before.data, completed: true }, [before.id]);
  const undone = event('undone', before.entity, before.data, [checked.id]);
  assert.equal(isSetComplete(heads([before, checked]), key), true);
  assert.equal(isSetComplete(heads([before, checked, undone]), key), false);
});
test('A prescription line leaves out the exercise name its heading already shows', () => {
  const line = (text) => prescriptionLine(sectionWith(text));
  assert.equal(line('Run: 1 mi easy'), '1 mi easy, walk breaks OK');
  assert.equal(line('A. Chin-Ups: 4×1'), '4×1 · rest 2 min');
  assert.equal(
    line('Mobility 10 min: hip'),
    'hip flexor stretch, deep squat hold, thoracic rotations',
  );
});
test('A prescription line keeps the variation named in its lead-in', () => {
  const line = (text) => prescriptionLine(sectionWith(text));
  assert.equal(line('Hollow Hold (tucked): 3×20s · rest 45s'), 'tucked · 3×20s · rest 45s');
  assert.equal(line('L-Sit (tuck hold, floor)'), 'tuck hold, floor · 3×10s · rest 60s');
  assert.equal(line('Max Dead Hang'), 'Max · 1× max. Log it.');
});
test('Superset lines keep their wording, since it pairs names with numbers', () => {
  for (const text of [
    'B. Superset ×3: Push-Ups 10 → Bulgarian Split Squats 6/leg · rest 90s',
    'B. Superset ×3: Push-Ups 12 → Bulgarian Split Squats 10/leg · rest 90s, then 1 more set of Push-Ups 12',
  ])
    assert.equal(prescriptionLine(sectionWith(text)), text);
});
test('A superset is headed by the names of both its exercises', () => {
  assert.equal(
    sectionWith('B. Superset ×3: Push-Ups 10').name,
    'Push-Ups + Bulgarian Split Squats',
  );
});
test('Between programs the next one leads, and after the last one it still does', () => {
  const at = (date, ...events) => programAt(date, heads(events)).id;
  assert.equal(at('2026-10-01'), '2026-10-13');
  assert.equal(at('2026-11-15'), '2026-10-13');
  assert.equal(at('2026-11-16'), '2026-11-16');
  assert.equal(at('2026-11-22'), '2026-11-16');
  assert.equal(at('2026-11-23'), '2027-01-04');
  assert.equal(at('2027-01-03'), '2027-01-04');
  assert.equal(at('2027-04-10'), '2027-01-04');
  const f1Again = event('f1-again', 'repeat:2026-11-23', {
    program: '2026-11-16',
    week: 'F1',
    start: '2026-11-23',
  });
  assert.equal(at('2026-11-29', f1Again), '2026-11-16');
  assert.equal(at('2026-11-30', f1Again), '2027-01-04');
});
test('Today summarizes a program once its last day has passed and none follows it', () => {
  assert.equal(finishedProgramAt('2026-10-01', {}), null);
  assert.equal(finishedProgramAt('2026-11-16', {}), null);
  // Square One follows Fundamentals, weeks later.
  assert.equal(finishedProgramAt('2026-11-23', {}), null);
  assert.equal(finishedProgramAt('2027-01-03', {}), null);
  assert.equal(finishedProgramAt('2027-03-28', {}), null);
  assert.equal(finishedProgramAt('2027-03-29', {}).id, '2027-01-04');
});
test('The workout due on a date is its own, or with none, one moved there', () => {
  const dueOn = (date, ...moves) => workoutDueOn(date, heads(moves))?.date;
  assert.equal(dueOn('2027-01-08'), '2027-01-08');
  assert.equal(dueOn('2027-01-08', moved('2027-01-07', '2027-01-08')), '2027-01-08');
  assert.equal(dueOn('2027-01-08', moved('2027-01-11', '2027-01-08')), '2027-01-08');
  const pushedBack = [moved('2027-01-08', '2027-01-09'), moved('2027-01-07', '2027-01-08')];
  assert.equal(dueOn('2027-01-08', ...pushedBack), '2027-01-07');
  assert.equal(dueOn('2027-01-07', ...pushedBack), undefined);
  // Square One sends a missed workout to Saturday, a rest day.
  assert.equal(dueOn('2027-01-09'), undefined);
  assert.equal(dueOn('2027-01-09', moved('2027-01-06', '2027-01-09')), '2027-01-06');
  // No program covers Jan 2.
  assert.equal(dueOn('2027-01-02'), undefined);
  assert.equal(dueOn('2027-01-02', moved('2027-01-04', '2027-01-02')), '2027-01-04');
});
test('Progress lists every program whose last day has passed', () => {
  const ids = (date) => finishedPrograms(date, {}).map((program) => program.id);
  assert.deepEqual(ids('2026-11-15'), []);
  // The earlier programs are listed from the day after they end, though Today never shows them.
  assert.deepEqual(ids('2026-11-16'), ['2026-10-13']);
  assert.deepEqual(ids('2026-11-22'), ['2026-10-13']);
  assert.deepEqual(ids('2026-11-23'), ['2026-10-13', '2026-11-16']);
  assert.deepEqual(ids('2027-03-28'), ['2026-10-13', '2026-11-16']);
  assert.deepEqual(ids('2027-03-29'), ['2026-10-13', '2026-11-16', '2027-01-04']);
});
test('The week arrows open the same weekday a week away, or the nearest day a program covers', () => {
  assert.equal(weekStep(days, '2027-01-13', -1), '2027-01-06');
  assert.equal(weekStep(days, '2027-01-13', 1), '2027-01-20');
  // Fundamentals ends Sun Nov 22 and Square One starts Mon Jan 4.
  assert.equal(weekStep(days, '2026-11-18', 1), '2027-01-04');
  assert.equal(weekStep(days, '2027-01-06', -1), '2026-11-22');
  // The first program starts on a Tuesday, so its first Monday has no day a week before it.
  assert.equal(weekStep(days, '2026-10-19', -1), '2026-10-13');
});
test('The URL keeps the screen and the chosen day', () => {
  assert.deepEqual(screenFromHash('#/workout/2026-10-22'), { view: 'today', date: '2026-10-22' });
  assert.deepEqual(screenFromHash('#/progress'), { view: 'progress' });
  assert.deepEqual(screenFromHash('#/schedule'), { view: 'schedule' });
  assert.deepEqual(screenFromHash(''), { view: 'today' });
  assert.equal(hashForScreen({ view: 'today', date: '2026-10-22' }), '#/workout/2026-10-22');
  assert.equal(hashForScreen({ view: 'progress' }), '#/progress');
  assert.equal(hashForScreen({ view: 'today' }), '#/');
});
test('The URL keeps the program whose summary Progress is showing', () => {
  const screen = { view: 'progress', program: '2026-10-13' };
  assert.deepEqual(screenFromHash('#/progress/2026-10-13'), screen);
  assert.equal(hashForScreen(screen), '#/progress/2026-10-13');
  assert.deepEqual(screenFromHash('#/progress/oops'), { view: 'progress' });
});
test('A URL with an unknown screen or a malformed date opens Today', () => {
  for (const hash of ['#/workout/oops', '#/settings', '#'])
    assert.deepEqual(screenFromHash(hash), { view: 'today' });
});
test('A history with imported completions still validates', () => {
  const events = [
    event('legacy-v1-legacy-2026-10-16', 'legacy:2026-10-16', {
      checks: [true, true],
      complete: true,
      originalNotes: '',
    }),
    event('legacy-v1-session-2026-10-16', 'session:2026-10-16', {
      status: 'legacy-complete',
      actualDate: null,
      source: 'v1',
    }),
  ];
  assert.equal(validateEvents(events), true);
});
const at = (time) => `2026-10-19T${time}:00.000Z`;
const loggedAt = (date, sets, time) =>
  sets.map((set) => ({
    ...event(`tick-${date}-${set}-${time}`, `completion:${date}:${set}`, {
      completed: true,
      day: date,
      actualDate: date,
    }),
    at: at(time),
  }));
const clockEvent = (date, data, time = '10:00') => ({
  ...event(`clock-${date}-${time.replace(':', '')}`, `clock:${date}`, data),
  at: at(time),
});
test('The workout clock adds the running stretch to the time banked before it', () => {
  const started = startClock(undefined, Date.parse(at('10:00')));
  assert.deepEqual(started, { elapsed: 0, since: at('10:00') });
  assert.equal(clockSeconds(started, Date.parse(at('10:30'))), 1800);
  const paused = pauseClock(started, Date.parse(at('10:30')));
  assert.deepEqual(paused, { elapsed: 1800, since: null });
  assert.equal(clockSeconds(paused, Date.parse(at('12:00'))), 1800);
  const resumed = startClock(paused, Date.parse(at('11:00')));
  assert.equal(clockSeconds(resumed, Date.parse(at('11:15'))), 2700);
  assert.equal(clockSeconds(undefined, Date.now()), 0);
});
test('The workout clock stops at the tick that completes the workout', () => {
  const sets = requiredSets('2026-10-19');
  const map = heads([
    clockEvent('2026-10-19', { elapsed: 0, since: at('10:00') }),
    ...loggedAt('2026-10-19', sets.slice(0, -1), '10:20'),
    ...loggedAt('2026-10-19', sets.slice(-1), '10:48'),
  ]);
  assert.deepEqual(clockStops(map, Date.parse(at('11:00'))), [
    { entity: 'clock:2026-10-19', data: { elapsed: 2880, since: null }, idle: false },
  ]);
  assert.equal(
    workoutDuration(
      days.find((d) => d.date === '2026-10-19'),
      map,
    ),
    null,
  );
});
test('A clock resumed after the workout is complete keeps running, e.g. for a cool-down', () => {
  const map = heads([
    ...loggedAt('2026-10-19', requiredSets('2026-10-19'), '10:48'),
    clockEvent('2026-10-19', { elapsed: 2880, since: at('10:50') }, '10:50'),
  ]);
  assert.deepEqual(clockStops(map, Date.parse(at('11:00'))), []);
});
test('An incomplete workout keeps its clock running until nothing is logged for 3 hours', () => {
  const sets = requiredSets('2026-10-19');
  const map = heads([
    clockEvent('2026-10-19', { elapsed: 0, since: at('10:00') }),
    ...loggedAt('2026-10-19', sets.slice(0, 2), '10:30'),
  ]);
  assert.deepEqual(clockStops(map, Date.parse(at('13:29'))), []);
  assert.deepEqual(clockStops(map, Date.parse(at('13:31'))), [
    { entity: 'clock:2026-10-19', data: { elapsed: 1800, since: null }, idle: true },
  ]);
  const untouched = heads([clockEvent('2026-10-19', { elapsed: 600, since: at('10:00') })]);
  assert.deepEqual(clockStops(untouched, Date.parse(at('13:01'))), [
    { entity: 'clock:2026-10-19', data: { elapsed: 600, since: null }, idle: true },
  ]);
});
test('A workout duration counts only a stopped clock with time on it', () => {
  const day = days.find((d) => d.date === '2026-10-19');
  const of = (data) => workoutDuration(day, heads([clockEvent(day.date, data)]));
  assert.equal(of({ elapsed: 2880, since: null }), 2880);
  assert.equal(of({ elapsed: 0, since: null }), null);
  assert.equal(of({ elapsed: 600, since: at('10:00') }), null);
  assert.equal(workoutDuration(day, {}), null);
});
test('Conflicting clock edits stay for review while the clock reads the newest', () => {
  const map = heads([
    clockEvent('2026-10-19', { elapsed: 600, since: null }, '10:10'),
    clockEvent('2026-10-19', { elapsed: 900, since: null }, '10:15'),
  ]);
  assert.equal(map['clock:2026-10-19'].length, 2);
  assert.deepEqual(clockOf(map, '2026-10-19'), { elapsed: 900, since: null });
});
test('Clock records validate, and malformed ones are rejected', () => {
  assert.equal(
    validateEvents([clockEvent('2026-10-19', { elapsed: 0, since: at('10:00') })]),
    true,
  );
  assert.equal(validateEvents([clockEvent('2026-10-19', { elapsed: 2880, since: null })]), true);
  for (const data of [
    { elapsed: -1, since: null },
    { elapsed: 90000, since: null },
    { elapsed: 10, since: 'later' },
    { elapsed: 10 },
  ])
    assert.equal(validateEvents([clockEvent('2026-10-19', data)]), false);
});
test('Workout times read as a clock while running and in minutes once recorded', () => {
  assert.equal(formatClock(754), '12:34');
  assert.equal(formatClock(3725), '1:02:05');
  assert.equal(formatDuration(2880), '48 min');
  assert.equal(formatDuration(4380), '1 h 13 min');
});
const repeatEvent = (start, week = 'S1') =>
  event(`repeat-${start}`, repeatKey(start), { program: '2027-01-04', week, start });
const withRepeat = (...events) => heads([repeatEvent('2027-01-11'), ...events]);
test('Repeating S1 from Jan 11 slides the rest of Square One back a week', () => {
  const map = withRepeat();
  const repeated = calendar(map);
  assert.equal(repeated.length, 132);
  assert.equal(new Set(repeated.map((d) => d.date)).size, 132);
  assert.equal(programsIn(map)[0].end, '2026-11-15');
  assert.equal(programsIn(map)[2].end, '2027-04-04');
  // The last run, written for Thu Mar 25.
  assert.equal(
    repeated.find((d) => d.date === '2027-04-01').sections[1].text,
    'Run: 3 mi easy, no walking',
  );
  const jan11 = repeated.find((d) => d.date === '2027-01-11');
  assert.equal(jan11.code, 'S1 (repeat)');
  assert.equal(jan11.week, 'S1');
  assert.equal(
    jan11.sections[2].text,
    'B. Superset ×3: Push-Ups 8 → Split Squats 8/leg · rest 90s',
  );
  assert.equal(repeated.find((d) => d.date === '2027-01-18').code, 'S2');
  assert.equal(programsIn(map)[2].weeks.slice(0, 3).join(), 'S1,S1 (repeat),S2');
});
test('A repeated week leaves earlier workouts and their results alone', () => {
  const map = withRepeat(...tick('2027-01-04', requiredSets('2027-01-04')));
  const original = calendar(map).find((d) => d.date === '2027-01-04');
  assert.equal(original.code, 'S1');
  assert.equal(workoutStatus(original, map, '2027-01-09').id, 'complete');
  const missed = calendar(map).find((d) => d.date === '2027-01-05');
  assert.equal(workoutStatus(missed, map, '2027-01-09').id, 'empty');
  const again = calendar(map).find((d) => d.date === '2027-01-11');
  assert.equal(workoutStatus(again, map, '2027-01-09').id, 'upcoming');
});
test('A second repeat rewinds again and is labeled by how often the week has run', () => {
  const map = heads([repeatEvent('2027-01-11'), repeatEvent('2027-01-18')]);
  const repeated = calendar(map);
  assert.equal(repeated.find((d) => d.date === '2027-01-18').code, 'S1 (repeat 2)');
  assert.equal(repeated.find((d) => d.date === '2027-01-25').code, 'S2');
  assert.equal(programsIn(map)[2].end, '2027-04-11');
});
test('Choosing an earlier week runs every week after it again', () => {
  // Jan 25 is where S4 is written to start.
  const map = heads([repeatEvent('2027-01-25', 'S2')]);
  const repeated = calendar(map);
  assert.equal(repeated.find((d) => d.date === '2027-01-25').code, 'S2 (repeat)');
  assert.equal(repeated.find((d) => d.date === '2027-02-01').code, 'S3 (repeat)');
  assert.equal(repeated.find((d) => d.date === '2027-02-08').code, 'S4');
  assert.equal(programsIn(map)[2].end, '2027-04-11');
});
const s1 = { program: '2027-01-04', week: 'S1' };
test('A repeat starts on its week’s weekday, this calendar week or later, after everything logged', () => {
  assert.equal(earliestRepeat({}, s1, '2027-01-09'), '2027-01-11');
  for (const today of ['2027-01-11', '2027-01-12', '2027-01-17'])
    assert.equal(earliestRepeat({}, s1, today), '2027-01-11');
  assert.equal(earliestRepeat({}, s1, '2027-01-18'), '2027-01-18');
  // R1 starts on a Tuesday, so on a Monday the first one is tomorrow.
  const r1 = { program: '2026-10-13', week: 'R1' };
  assert.equal(earliestRepeat({}, r1, '2026-11-07'), '2026-11-03');
  assert.equal(earliestRepeat({}, r1, '2026-11-02'), '2026-11-03');
  const thisWeek = { ...s1, start: '2027-01-11' };
  assert.equal(previewRepeat({}, thisWeek, '2027-01-12').end, '2027-04-04');
  assert.ok(previewRepeat({}, { ...s1, start: '2027-01-04' }, '2027-01-12').problem);
  const monday = heads(tick('2027-01-11', requiredSets('2027-01-11').slice(0, 1), '2027-01-11'));
  assert.equal(earliestRepeat(monday, s1, '2027-01-12'), '2027-01-18');
  const before = heads(tick('2027-01-05', requiredSets('2027-01-05'), '2027-01-05'));
  assert.equal(earliestRepeat(before, s1, '2027-01-12'), '2027-01-11');
  const logged = heads(tick('2027-01-11', requiredSets('2027-01-11'), '2027-01-09'));
  assert.equal(lastLoggedDate(logged), '2027-01-11');
  assert.equal(earliestRepeat(logged, s1, '2027-01-09'), '2027-01-18');
  assert.ok(previewRepeat(logged, { ...s1, start: '2027-01-11' }, '2027-01-09').problem);
  assert.ok(previewRepeat({}, { ...s1, start: '2027-01-12' }, '2027-01-09').problem);
  assert.equal(previewRepeat({}, { ...s1, start: '2027-01-11' }, '2027-01-09').end, '2027-04-04');
  assert.equal(previewRepeat({}, { ...s1, start: '2027-01-18' }, '2027-01-09').end, '2027-04-11');
});
test('A week cannot repeat on the date it already starts', () => {
  const s2 = { ...s1, week: 'S2' };
  for (const today of ['2027-01-11', '2027-01-12'])
    assert.equal(earliestRepeat({}, s2, today), '2027-01-18');
  assert.ok(previewRepeat({}, { ...s2, start: '2027-01-11' }, '2027-01-12').problem);
  assert.equal(earliestRepeat(withRepeat(), s1, '2027-01-12'), '2027-01-18');
  const twice = heads([repeatEvent('2027-01-11'), repeatEvent('2027-01-18')]);
  assert.equal(earliestRepeat(twice, s1, '2027-01-12'), '2027-01-25');
  // A later repeat leaves Jan 11 open, but S1 already starts Jan 18.
  const later = heads([repeatEvent('2027-01-18')]);
  assert.equal(earliestRepeat(later, s1, '2027-01-12'), '2027-01-11');
  assert.equal(defaultRepeat(later, s1, '2027-01-12'), '2027-01-25');
  assert.equal(
    previewRepeat(later, { ...s1, start: '2027-01-18' }, '2027-01-12').problem,
    'S1 already starts Jan 18.',
  );
});
test('A repeat offers today or later first, and a passed start leaves its earlier days missed', () => {
  assert.equal(defaultRepeat({}, s1, '2027-01-11'), '2027-01-11');
  assert.equal(defaultRepeat({}, s1, '2027-01-12'), '2027-01-18');
  const days = calendar(withRepeat());
  const statusOn = (date) =>
    workoutStatus(
      days.find((d) => d.date === date),
      withRepeat(),
      '2027-01-12',
    ).id;
  assert.equal(statusOn('2027-01-11'), 'empty');
  assert.equal(statusOn('2027-01-12'), 'upcoming');
});
const plannedText = (map, week, start) =>
  previewRepeat(map, { ...s1, week, start }, '2027-01-12').planned;
test('A repeat before or after one already planned says that one stays, or changes nothing', () => {
  const map = heads([repeatEvent('2027-01-18')]);
  assert.equal(
    plannedText(map, 'S1', '2027-01-11'),
    'S1 already repeats from Jan 18, and that stays. S1 would run from Jan 4, Jan 11 and Jan 18.',
  );
  assert.equal(
    plannedText(map, 'S1', '2027-01-25'),
    'S1 already repeats from Jan 18, and that stays. S1 would run from Jan 4, Jan 18 and Jan 25.',
  );
  assert.equal(
    plannedText(heads([repeatEvent('2027-01-18', 'S2')]), 'S1', '2027-01-11'),
    'S2 already repeats from Jan 18, and would start then anyway. S1 would run from Jan 4 and Jan 11.',
  );
  assert.equal(
    plannedText(
      heads([repeatEvent('2027-01-18', 'S2'), repeatEvent('2027-01-25', 'S2')]),
      'S1',
      '2027-01-11',
    ),
    'S2 already repeats from Jan 18, and would start then anyway. S2 already repeats from Jan 25, and that stays. S1 would run from Jan 4 and Jan 11.',
  );
});
test('A repeat from the date another is planned says it replaces that one', () => {
  assert.equal(
    plannedText(heads([repeatEvent('2027-01-18')]), 'S2', '2027-01-18'),
    'S1 already repeats from Jan 18. This replaces it. S2 would run from Jan 11 and Jan 18.',
  );
  const two = heads([repeatEvent('2027-01-18'), repeatEvent('2027-01-25')]);
  assert.equal(
    plannedText(two, 'S2', '2027-01-18'),
    'S1 already repeats from Jan 18. This replaces it. S1 already repeats from Jan 25, and that stays. S2 would run from Jan 11, Jan 18 and Feb 1.',
  );
});
test('A repeat gives the end it would move the program from as well as to', () => {
  const ends = (map, week, start) => {
    const { previousEnd, end } = previewRepeat(map, { ...s1, week, start }, '2027-01-12');
    return [previousEnd, end];
  };
  const map = heads([repeatEvent('2027-01-18')]);
  assert.deepEqual(ends({}, 'S1', '2027-01-18'), ['2027-03-28', '2027-04-11']);
  assert.deepEqual(ends(map, 'S1', '2027-01-11'), ['2027-04-11', '2027-04-11']);
  assert.deepEqual(ends(map, 'S1', '2027-01-25'), ['2027-04-11', '2027-04-18']);
  assert.deepEqual(ends(map, 'S2', '2027-01-18'), ['2027-04-11', '2027-04-04']);
});
test('A repeat that can no longer be undone is not mentioned, nor one that was undone', () => {
  assert.equal(plannedText({}, 'S1', '2027-01-18'), '');
  assert.equal(
    plannedText(withRepeat(), 'S1', '2027-01-18'),
    'S1 already repeats from Jan 11, and that stays. S1 would run from Jan 4, Jan 11 and Jan 18.',
  );
  const logged = withRepeat(
    ...tick('2027-01-11', requiredSets('2027-01-11').slice(0, 1), '2027-01-11'),
  );
  assert.equal(plannedText(logged, 'S1', '2027-01-18'), '');
  const undone = withRepeat(event('undo', repeatKey('2027-01-11'), null, ['repeat-2027-01-11']));
  assert.equal(plannedText(undone, 'S1', '2027-01-18'), '');
});
test('A repeat that would run the earlier program into Fundamentals is refused', () => {
  const w1 = { program: '2026-10-13', week: 'W1', start: '2026-11-09' };
  assert.equal(
    previewRepeat({}, w1, '2026-11-07').problem,
    'That would run into Fundamentals, which starts Nov 16.',
  );
});
const f1 = { program: '2026-11-16', week: 'F1' };
test('F1 can repeat in the weeks before Square One, but not into it', () => {
  const from = (start) => previewRepeat({}, { ...f1, start }, '2026-12-28');
  assert.equal(from('2026-12-28').end, '2027-01-03');
  assert.equal(from('2027-01-04').problem, 'That would run into Square One, which starts Jan 4.');
});
test('Weeks can repeat in the last program to have started, until the next one starts', () => {
  const at = (date) => repeatableProgramAt(date, {})?.id;
  assert.equal(at('2026-10-12'), undefined);
  assert.equal(at('2026-11-15'), '2026-10-13');
  assert.equal(at('2026-11-16'), '2026-11-16');
  assert.equal(at('2027-01-03'), '2026-11-16');
  assert.equal(at('2027-01-04'), '2027-01-04');
  assert.equal(at('2027-04-10'), '2027-01-04');
});
test('An F1 repeat already in history leaves Square One where it was written', () => {
  const map = heads([event('f1', 'repeat:2026-11-23', { ...f1, start: '2026-11-23' })]);
  assert.deepEqual(
    programsIn(map).map((p) => [p.start, p.end]),
    [
      ['2026-10-13', '2026-11-15'],
      ['2026-11-16', '2026-11-29'],
      ['2027-01-04', '2027-03-28'],
    ],
  );
});
test('A repeat already in history cannot put two workouts on one date', () => {
  const map = heads([
    event('old-repeat', 'repeat:2026-11-09', {
      program: '2026-10-13',
      week: 'W1',
      start: '2026-11-09',
    }),
  ]);
  const dates = calendar(map).map((d) => d.date);
  assert.equal(new Set(dates).size, dates.length);
  assert.equal(calendar(map).find((d) => d.date === '2026-11-16').program, '2026-11-16');
  assert.equal(calendar(map).find((d) => d.date === '2026-11-15').code, 'W1 (repeat)');
});
test('A tick taken back, an empty clock or an empty import does not hold a date', () => {
  const map = heads([
    event('unticked', 'completion:2026-11-09:b1e0:0', {
      completed: false,
      day: '2026-11-09',
      actualDate: '2026-11-07',
    }),
    event('idle', 'clock:2026-11-09', { elapsed: 0, since: null }),
    // The v1 import wrote an entry for every day v1 had a record of, ticked or not.
    event('empty-import', 'legacy:2026-12-28', {
      checks: [false, false, false, false, false],
      complete: false,
      originalNotes: '',
    }),
  ]);
  assert.equal(lastLoggedDate(map), '');
  assert.equal(earliestRepeat(map, f1, '2026-11-23'), '2026-11-23');
});
test('An import with a tick, a completion or a note holds its date', () => {
  for (const data of [
    { checks: [false, true], complete: false, originalNotes: '' },
    { checks: [false, false], complete: true, originalNotes: '' },
    { checks: [false, false], complete: false, originalNotes: 'Felt strong' },
  ])
    assert.equal(lastLoggedDate(heads([event('import', 'legacy:2026-12-28', data)])), '2026-12-28');
});
test('A repeat clears moves and set counts on the dates it takes over, and no others', () => {
  const map = heads([
    event('future-move', 'schedule:2027-01-15', {
      due: '2027-01-16',
      originalDate: '2027-01-15',
      lateMove: false,
    }),
    event('missed-move', 'schedule:2027-01-07', {
      due: '2027-01-12',
      originalDate: '2027-01-07',
      lateMove: true,
    }),
    event('future-count', 'config:2027-01-15:b1e0', { count: 2 }),
  ]);
  const changes = repeatChanges(map, { ...s1, start: '2027-01-11' });
  assert.deepEqual(changes.map((c) => c.entity).sort(), [
    'config:2027-01-15:b1e0',
    'repeat:2027-01-11',
    'schedule:2027-01-15',
  ]);
  assert.equal(changes.find((c) => c.entity === 'schedule:2027-01-15').data, null);
});
test('A repeat before one already planned clears no moves or set counts from that one on', () => {
  const map = heads([
    repeatEvent('2027-01-18'),
    event('taken-over', 'config:2027-01-15:b1e0', { count: 2 }),
    event('first-kept', 'config:2027-01-18:b1e0', { count: 2 }),
    event('kept-move', 'schedule:2027-01-28', {
      due: '2027-01-29',
      originalDate: '2027-01-28',
      lateMove: false,
    }),
  ]);
  const cleared = (week, start) =>
    repeatChanges(map, { ...s1, week, start })
      .filter((c) => c.data === null)
      .map((c) => c.entity)
      .sort();
  assert.deepEqual(cleared('S1', '2027-01-11'), ['config:2027-01-15:b1e0']);
  assert.deepEqual(cleared('S2', '2027-01-18'), ['config:2027-01-18:b1e0', 'schedule:2027-01-28']);
  assert.deepEqual(cleared('S1', '2027-01-25'), ['schedule:2027-01-28']);
});
const counted = (date, count) => event(`count-${date}`, `config:${date}:b1e0`, { count });
// The history after undoing the repeat from a date, as the app would save it.
const afterUndo = (events, start, week = 'S1') => {
  const map = heads(events);
  return heads([...events, ...changeEvents(undoRepeatChanges(map, { ...s1, week, start }), map)]);
};
// What a date's workout is due and how many Negative Pull-Ups sets it shows.
const dueAndSets = (map, date) => {
  const day = calendar(map).find((d) => d.date === date);
  const exercise = day.sections.flatMap((s) => s.exercises).find((e) => e.id === 'b1e0');
  return [day.week, effectiveDate(day, map), setCount(day, map, exercise)];
};
test('Undoing a repeat leaves none of its moves and set counts on the workouts that come back', () => {
  const events = [
    repeatEvent('2027-01-11'),
    moved('2027-01-15', '2027-01-16'),
    counted('2027-01-11', 2),
  ];
  assert.deepEqual(dueAndSets(heads(events), '2027-01-11'), ['S1', '2027-01-11', 2]);
  const map = afterUndo(events, '2027-01-11');
  assert.deepEqual(dueAndSets(map, '2027-01-11'), ['S2', '2027-01-11', 3]);
  const friday = calendar(map).find((d) => d.date === '2027-01-15');
  assert.equal(friday.week, 'S2');
  assert.equal(effectiveDate(friday, map), '2027-01-15');
  assert.equal(programsIn(map)[2].end, '2027-03-28');
});
test('Undoing a repeat keeps moves and set counts before it and from the next planned one on', () => {
  const events = [
    repeatEvent('2027-01-11'),
    repeatEvent('2027-01-18'),
    moved('2027-01-08', '2027-01-16'),
    counted('2027-01-08', 2),
    counted('2027-01-15', 2),
    counted('2027-01-18', 2),
    moved('2027-01-28', '2027-01-29'),
  ];
  const map = afterUndo(events, '2027-01-11');
  assert.deepEqual(dueAndSets(map, '2027-01-08'), ['S1', '2027-01-16', 2]);
  assert.deepEqual(dueAndSets(map, '2027-01-15'), ['S2', '2027-01-15', 3]);
  assert.deepEqual(dueAndSets(map, '2027-01-18'), ['S1', '2027-01-18', 2]);
  assert.equal(latest(map, 'schedule:2027-01-28').due, '2027-01-29');
});
test('Undoing a repeat that changes no workout clears nothing', () => {
  const events = [
    repeatEvent('2027-01-11'),
    repeatEvent('2027-01-18', 'S2'),
    counted('2027-01-18', 2),
    moved('2027-01-22', '2027-01-23'),
  ];
  const map = afterUndo(events, '2027-01-18', 'S2');
  assert.equal(canUndoRepeat(map, '2027-01-18'), false);
  assert.deepEqual(dueAndSets(map, '2027-01-18'), ['S2', '2027-01-18', 2]);
  assert.equal(latest(map, 'schedule:2027-01-22').due, '2027-01-23');
});
test('Choosing or undoing a repeat clears nothing in the next program', () => {
  const w1 = { program: '2026-10-13', week: 'W1', start: '2026-11-09' };
  const events = [
    counted('2026-11-11', 2),
    counted('2026-11-16', 2),
    moved('2026-11-18', '2026-11-19'),
  ];
  const chosen = heads([event('w1', 'repeat:2026-11-09', w1), ...events]);
  for (const changes of [repeatChanges(heads(events), w1), undoRepeatChanges(chosen, w1)])
    assert.deepEqual(
      changes.map((c) => c.entity),
      ['repeat:2026-11-09', 'config:2026-11-11:b1e0'],
    );
});
test('Undoing a repeat says what stays when the weeks after it do not all move', () => {
  const notice = (repeats, start, week = 'S1') =>
    undoRepeatNotice(heads(repeats), { ...s1, week, start });
  const jan11 = repeatEvent('2027-01-11');
  assert.equal(
    notice([jan11], '2027-01-11'),
    'Repeat undone. The weeks after it moved back into place.',
  );
  const twice = [jan11, repeatEvent('2027-01-18')];
  assert.equal(notice(twice, '2027-01-11'), 'Repeat undone. S1 still repeats from Jan 18.');
  assert.equal(
    notice(twice, '2027-01-18'),
    'Repeat undone. The weeks after it moved back into place.',
  );
  assert.equal(
    notice([...twice, repeatEvent('2027-02-01', 'S2')], '2027-01-11'),
    'Repeat undone. S1 still repeats from Jan 18.',
  );
  const redundant = [jan11, repeatEvent('2027-01-18', 'S2')];
  assert.equal(
    notice([...redundant, repeatEvent('2027-02-01')], '2027-01-18', 'S2'),
    'Repeat undone. S2 still starts Jan 18.',
  );
  assert.equal(notice(redundant, '2027-01-11'), 'Repeat undone. S2 still repeats from Jan 18.');
  assert.equal(calendar(afterUndo(redundant, '2027-01-11')).at(-1).date, '2027-04-04');
});
test('A repeat can be undone until something is logged from its start on', () => {
  assert.equal(canUndoRepeat(withRepeat(), '2027-01-11'), true);
  assert.equal(canUndoRepeat(withRepeat(), '2027-01-18'), false);
  const earlier = withRepeat(...tick('2027-01-04', requiredSets('2027-01-04')));
  assert.equal(canUndoRepeat(earlier, '2027-01-11'), true);
  const logged = withRepeat(...tick('2027-01-11', requiredSets('2027-01-11')));
  assert.equal(canUndoRepeat(logged, '2027-01-11'), false);
  const undone = heads([
    repeatEvent('2027-01-11'),
    event('undo', repeatKey('2027-01-11'), null, ['repeat-2027-01-11']),
  ]);
  assert.equal(calendar(undone).length, 125);
  assert.equal(programsIn(undone)[2].end, '2027-03-28');
  assert.equal(canUndoRepeat(undone, '2027-01-11'), false);
});
test('Repeat events validate, and malformed ones are rejected', () => {
  assert.equal(validateEvents([repeatEvent('2027-01-11')]), true);
  assert.equal(validEventData('repeat:2026-11-09', { program: 'x', week: 'W1' }), false);
  assert.equal(validEventData('repeat:2026-11-09', null), true);
});
console.log(`\n${count} domain and data-integrity checks passed.`);
