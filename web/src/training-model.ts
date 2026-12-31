import type { ExerciseName } from './exercises';
import { programs as programData } from './programs';

export type Unit = 'reps' | 'sec' | 'run' | 'check';
// How a program is written. Optional fields fall back to the defaults in toExercise/toSection.
export type ExerciseData = {
  id: string;
  name: ExerciseName;
  variation?: string;
  count: number;
  unit: Unit;
  target?: string;
  sides?: boolean;
  tempo?: string;
  progression?: boolean;
  // A test whose result the program summary reports, such as a max set.
  test?: boolean;
};
export type SectionData = {
  id: string;
  kind: 'superset' | 'exercise' | 'run' | 'prep';
  text: string;
  rest?: number;
  alternatives?: { count: number; target: string }[];
  exercises: ExerciseData[];
};
export type ProgramData = {
  id: string;
  title: string;
  summary: string;
  note: string;
  weeks: {
    code: string;
    title: string;
    note: string;
    days: { date: string; title: string; sections: SectionData[] }[];
  }[];
};
export type Exercise = {
  id: string;
  name: string;
  variation: string;
  count: number;
  unit: Unit;
  target: string;
  top: number | null;
  sides: boolean;
  tempo: string;
  progression: boolean;
  test: boolean;
};
export type Section = Omit<SectionData, 'rest' | 'exercises'> & {
  name: string;
  rest: number;
  exercises: Exercise[];
};
export type Day = {
  date: string;
  title: string;
  program: string;
  // The week as the program writes it; code tells its runs apart, such as "W1 (repeat)".
  week: string;
  code: string;
  phase: string;
  note: string;
  sections: Section[];
};
export type Program = Omit<ProgramData, 'weeks'> & { start: string; end: string; weeks: string[] };
export type Event = { id: string; entity: string; parents: string[]; data: any; at: string };
export const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dateLabel = (
  s: string,
  opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' },
) => new Date(s + 'T12:00:00').toLocaleDateString('en-US', opts);
export const addDays = (s: string, n: number) => {
  const d = new Date(s + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return localDate(d);
};
export const mondayOf = (s: string) => {
  const d = new Date(s + 'T12:00:00');
  return addDays(s, -((d.getDay() + 6) % 7));
};
export const formatTime = (s: number) =>
  `${Math.floor(s / 60)
    .toString()
    .padStart(2, '0')}:${Math.floor(s % 60)
    .toString()
    .padStart(2, '0')}`;
export const topOf = (target: string) =>
  target.includes('-') ? Number(target.split('-')[1]) : null;
const toExercise = (e: ExerciseData): Exercise => ({
  id: e.id,
  name: e.name,
  variation: e.variation ?? 'Standard',
  count: e.count,
  unit: e.unit,
  target: e.target ?? '',
  top: topOf(e.target ?? ''),
  sides: e.sides ?? false,
  tempo: e.tempo ?? '',
  progression: e.progression ?? false,
  test: e.test ?? false,
});
const toSection = ({ rest, exercises, ...section }: SectionData): Section => ({
  ...section,
  name: [...new Set(exercises.map((e) => e.name))].join(' + '),
  rest: rest ?? 0,
  exercises: exercises.map(toExercise),
});
const writtenDays: Day[] = programData.flatMap((p) =>
  p.weeks.flatMap((w) =>
    w.days.map((d) => ({
      date: d.date,
      title: d.title,
      program: p.id,
      week: w.code,
      code: w.code,
      phase: w.title,
      note: w.note,
      sections: d.sections.map(toSection),
    })),
  ),
);
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to + 'T12:00:00') - Date.parse(from + 'T12:00:00')) / 86400000);
// A repeated week (ADR-0009): from `start` on, the program runs again from `week`.
export type Repeat = { program: string; week: string; start: string };
export const repeatKey = (start: string) => `repeat:${start}`;
// Concurrent edits stay conflicts for review, but the newest version applies meanwhile.
const repeatsIn = (map: Record<string, Event[]>): Repeat[] =>
  Object.keys(map)
    .filter((key) => key.startsWith('repeat:'))
    .map((key) => map[key].at(-1)!.data as Repeat | null)
    .filter((repeat) => repeat !== null)
    .sort((a, b) => a.start.localeCompare(b.start));
function runProgram(written: Day[], repeats: Repeat[]): Day[] {
  const runs = [
    { first: written[0].date, start: written[0].date },
    ...repeats.flatMap(({ week, start }) => {
      const first = written.find((d) => d.week === week)?.date;
      return first ? [{ first, start }] : [];
    }),
  ];
  const timesRun = new Map<string, number>();
  return runs.flatMap(({ first, start }, i) => {
    const until = runs[i + 1]?.start;
    const offset = daysBetween(first, start);
    const running = written
      .filter((d) => d.date >= first)
      .map((d) => ({ ...d, date: addDays(d.date, offset) }))
      .filter((d) => !until || d.date < until);
    const runCodes = new Map<string, string>();
    for (const { week } of running) {
      if (runCodes.has(week)) continue;
      const times = (timesRun.get(week) ?? 0) + 1;
      timesRun.set(week, times);
      runCodes.set(
        week,
        times === 1 ? week : times === 2 ? `${week} (repeat)` : `${week} (repeat ${times - 1})`,
      );
    }
    return running.map((d) => ({ ...d, code: runCodes.get(d.week)! }));
  });
}
function buildSchedule(map: Record<string, Event[]>) {
  const repeats = repeatsIn(map);
  // Results are keyed by date, so a date holds one workout: a program whose repeats would carry
  // it into the next program stops where that one starts.
  const cutShort = new Set<string>();
  const days = programData.flatMap((p, i) => {
    const run = runProgram(
      writtenDays.filter((d) => d.program === p.id),
      repeats.filter((r) => r.program === p.id),
    );
    const next = programData[i + 1]?.weeks[0].days[0].date;
    if (!next || run.at(-1)!.date < next) return run;
    cutShort.add(p.id);
    return run.filter((d) => d.date < next);
  });
  const programs: Program[] = programData.map(({ weeks: _weeks, ...p }) => {
    const own = days.filter((d) => d.program === p.id);
    return {
      ...p,
      start: own[0].date,
      end: own.at(-1)!.date,
      weeks: [...new Set(own.map((d) => d.code))],
    };
  });
  return { days, programs, cutShort };
}
const schedules = new WeakMap<object, ReturnType<typeof buildSchedule>>();
function scheduleOf(map: Record<string, Event[]>) {
  let schedule = schedules.get(map);
  if (!schedule) schedules.set(map, (schedule = buildSchedule(map)));
  return schedule;
}
// Every day the programs now cover: as written, except where a repeated week has changed them.
export const calendar = (map: Record<string, Event[]>) => scheduleOf(map).days;
export const programsIn = (map: Record<string, Event[]>) => scheduleOf(map).programs;
// The program running on a date or, when none is, the next one to start; after the last, the last.
export function programAt(date: string, map: Record<string, Event[]>) {
  const programs = programsIn(map);
  return programs.find((p) => date <= p.end) ?? programs.at(-1)!;
}
// The program Today summarizes: the last one, once its last day has passed.
export function finishedProgramAt(date: string, map: Record<string, Event[]>) {
  const program = programAt(date, map);
  return program.end < date ? program : null;
}
// The program whose weeks can repeat: the last to have started, even once it has ended.
export const repeatableProgramAt = (date: string, map: Record<string, Event[]>) =>
  programsIn(map)
    .filter((p) => p.start <= date)
    .at(-1);
// Every program whose last day has passed, oldest first.
export const finishedPrograms = (date: string, map: Record<string, Event[]>) =>
  programsIn(map).filter((p) => p.end < date);
export const programDays = (program: Program, map: Record<string, Event[]>) =>
  calendar(map).filter((d) => d.program === program.id);
// The day a week arrow opens: the same weekday a week away or, where no program covers that date,
// the nearest day in that direction that one does.
export function weekStep(days: Day[], date: string, weeks: 1 | -1) {
  const target = addDays(date, weeks * 7);
  return weeks > 0
    ? (days.find((d) => d.date >= target) ?? days.at(-1)!).date
    : (days.filter((d) => d.date <= target).at(-1) ?? days[0]).date;
}
// The section's wording without the "A. Name:" lead-in that its heading already shows. A
// variation in the lead-in stays: "Hollow Hold (tucked): 3×20s" becomes "tucked · 3×20s".
export function prescriptionLine(section: Section) {
  const [, lead = '', rest] = section.text.match(/^(?:[A-Z]\. )?(.+?): (.*)$/) ?? [];
  for (const { name } of section.exercises) {
    const variation =
      lead === name
        ? ''
        : lead.startsWith(name + ' (') && lead.endsWith(')')
          ? lead.slice(name.length + 2, -1)
          : lead.endsWith(' ' + name)
            ? lead.slice(0, -name.length - 1)
            : null;
    if (variation !== null) return variation ? `${variation} · ${rest}` : rest;
  }
  return section.text;
}
export const setKey = (day: string, e: Exercise, i: number) => `set:${day}:${e.id}:${i}`;
// One prescribed set: the entity its result is saved under, and its exercise.
export type WorkoutSet = { key: string; exercise: Exercise };
export const completionKey = (key: string) => key.replace(/^set:/, 'completion:');
const hasResult = (map: Record<string, Event[]>, key: string): boolean => {
  const result = latest(map, key);
  return Boolean(result && !result.skipped);
};
export function isSetComplete(map: Record<string, Event[]>, key: string): boolean {
  const completion = map[completionKey(key)];
  if (completion?.length > 1 || map[key]?.length > 1) return false;
  const explicit = latest(map, completionKey(key));
  if (explicit) return explicit.completed === true;
  return hasResult(map, key);
}
export const fixedTarget = (e: Exercise) =>
  e.unit !== 'check' && /^\d+(\.\d+)?$/.test(e.target) ? Number(e.target) : null;
// Only an exercise with a progression rule follows a confirmed advancement; any other keeps the
// variation its program writes, so one exercise can fill two slots at different variations.
export const currentVariation = (map: Record<string, Event[]>, e: Exercise): string =>
  (e.progression && latest(map, `stage:${e.name}`)?.variation) || e.variation;
// Ticking a fixed-target set confirms its prescribed number (ADR-0007).
export function prescribedResult(
  map: Record<string, Event[]>,
  e: Exercise,
  day: string,
  actualDate: string,
) {
  const value = fixedTarget(e);
  if (value === null) return null;
  return {
    value,
    ...(e.sides ? { right: value } : {}),
    name: e.name,
    variation: currentVariation(map, e),
    assistance: '',
    unit: e.unit,
    sides: e.sides,
    tempo: e.tempo,
    day,
    actualDate,
    skipped: false,
    asPrescribed: true,
  };
}
const conflicted = (map: Record<string, Event[]>, key: string) =>
  map[key]?.length > 1 || map[completionKey(key)]?.length > 1;
const isOpen = (map: Record<string, Event[]>, key: string) =>
  !isSetComplete(map, key) && !conflicted(map, key);
export function completionChanges(
  map: Record<string, Event[]>,
  sets: WorkoutSet[],
  day: string,
  actualDate: string,
) {
  return sets
    .filter(({ key }) => isOpen(map, key))
    .flatMap(({ key, exercise }) => {
      const result = hasResult(map, key) ? null : prescribedResult(map, exercise, day, actualDate);
      return [
        { entity: completionKey(key), data: { completed: true, day, actualDate } },
        ...(result ? [{ entity: key, data: result }] : []),
      ];
    });
}
// Other cardio completes an open run without a distance (ADR-0007). A run that already has a
// distance stays a run.
export function otherCardioChanges(
  map: Record<string, Event[]>,
  sets: WorkoutSet[],
  day: string,
  actualDate: string,
) {
  return sets
    .filter(
      ({ key, exercise }) => exercise.unit === 'run' && isOpen(map, key) && !hasResult(map, key),
    )
    .map(({ key }) => ({
      entity: completionKey(key),
      data: { completed: true, otherCardio: true, day, actualDate },
    }));
}
export const isOtherCardio = (map: Record<string, Event[]>, key: string): boolean =>
  isSetComplete(map, key) &&
  !hasResult(map, key) &&
  latest(map, completionKey(key))?.otherCardio === true;
export function untickChanges(
  map: Record<string, Event[]>,
  key: string,
  day: string,
  actualDate: string,
) {
  return [
    { entity: completionKey(key), data: { completed: false, day, actualDate } },
    ...(latest(map, key)?.asPrescribed ? [{ entity: key, data: null }] : []),
  ];
}

export function heads(events: Event[]) {
  const referenced = new Set(events.flatMap((e) => e.parents));
  const map: Record<string, Event[]> = {};
  for (const event of events) if (!referenced.has(event.id)) (map[event.entity] ??= []).push(event);
  for (const values of Object.values(map))
    values.sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  return map;
}
export const latest = (map: Record<string, Event[]>, key: string) =>
  map[key]?.length === 1 ? map[key][0].data : undefined;
export const mergeEvents = (a: Event[], b: Event[]) =>
  Array.from(new Map([...a, ...b].map((e) => [e.id, e])).values());
export const effectiveDate = (d: Day, map: Record<string, Event[]>) =>
  latest(map, `schedule:${d.date}`)?.due || d.date;
// The workout due on a date: its own or, on a rest day or between programs, one moved there.
export function workoutDueOn(date: string, map: Record<string, Event[]>) {
  const due = calendar(map).filter((d) => d.sections.length && effectiveDate(d, map) === date);
  return due.find((d) => d.date === date) ?? due[0];
}
export function deadline(d: Day, map: Record<string, Event[]>) {
  const s = latest(map, `schedule:${d.date}`);
  if (!s) return d.date;
  if (s.missedDeadline) return s.missedDeadline;
  // Late moves recorded before missedDeadline existed fall back to the original date.
  return s.lateMove ? d.date : s.due;
}
export function moveWorkout(d: Day, map: Record<string, Event[]>, today: string, due: string) {
  const current = latest(map, `schedule:${d.date}`);
  const scheduled = effectiveDate(d, map);
  const missedDeadline = current?.lateMove
    ? current.missedDeadline
    : scheduled < today
      ? scheduled
      : undefined;
  return {
    due,
    originalDate: d.date,
    lateMove: Boolean(current?.lateMove) || scheduled < today,
    ...(missedDeadline ? { missedDeadline } : {}),
  };
}
// Whether an event records something done, as opposed to a tick or a clock taken back, or an
// imported day with nothing on it.
function recordsTraining(entity: string, data: any) {
  if (data === null) return false;
  if (entity.startsWith('completion:')) return data.completed === true;
  if (entity.startsWith('set:')) return !data.skipped;
  if (entity.startsWith('notes:')) return data.text !== '';
  if (entity.startsWith('clock:')) return data.elapsed > 0 || data.since !== null;
  if (entity.startsWith('legacy:'))
    return data.complete || data.checks.includes(true) || Boolean(data.originalNotes);
  return true;
}
// The last workout date with anything logged. Results are saved under that date, so it and
// every earlier date must keep their workouts.
export function lastLoggedDate(map: Record<string, Event[]>) {
  const dates = Object.entries(map).flatMap(([entity, versions]) => {
    const date = entity.match(
      /^(?:set|completion|session|clock|notes|legacy):(\d{4}-\d{2}-\d{2})/,
    )?.[1];
    return date && versions.some((v) => recordsTraining(entity, v.data)) ? [date] : [];
  });
  return dates.sort().at(-1) ?? '';
}
const writtenStart = (program: string, week: string) =>
  writtenDays.find((d) => d.program === program && d.week === week)!.date;
type RepeatWeek = Pick<Repeat, 'program' | 'week'>;
// Whether a week already starts on this date, one of its weekday, so that repeating it from there
// would leave the calendar as it is.
const alreadyStarts = (map: Record<string, Event[]>, { program, week }: RepeatWeek, date: string) =>
  calendar(map).some((d) => d.date === date && d.program === program && d.week === week);
// Whether a chosen repeat's week would start on that date without it.
function startsAnyway(map: Record<string, Event[]>, repeat: Repeat) {
  const { [repeatKey(repeat.start)]: _removed, ...without } = map;
  return alreadyStarts(without, repeat, repeat.start);
}
// The first date from `from` on that a week can run again: on its weekday, so roadmap notes such
// as "Saturday is your 4-mile run" stay true, after everything logged, and not where it already
// starts.
function firstRepeat(map: Record<string, Event[]>, week: RepeatWeek, from: string) {
  const logged = lastLoggedDate(map);
  const open = logged >= from ? addDays(logged, 1) : from;
  const wait = -daysBetween(writtenStart(week.program, week.week), open) % 7;
  let start = addDays(open, wait < 0 ? wait + 7 : wait);
  while (alreadyStarts(map, week, start)) start = addDays(start, 7);
  return start;
}
// The earliest date a week can run again, which may have passed, but only this calendar week.
export const earliestRepeat = (map: Record<string, Event[]>, week: RepeatWeek, today: string) =>
  firstRepeat(map, week, mondayOf(today));
// The date offered first. A start that has passed is there to choose, never the default.
export const defaultRepeat = (map: Record<string, Event[]>, week: RepeatWeek, today: string) =>
  firstRepeat(map, week, today);
// The program as it would run with this repeat, or why it can't.
export function previewRepeat(map: Record<string, Event[]>, repeat: Repeat, today: string) {
  const earliest = earliestRepeat(map, repeat, today);
  if (repeat.start < earliest) return { problem: `Choose ${dateLabel(earliest)} or later.` };
  if (daysBetween(earliest, repeat.start) % 7)
    return {
      problem: `Choose a ${dateLabel(earliest, { weekday: 'long' })}, the day this week starts.`,
    };
  if (alreadyStarts(map, repeat, repeat.start))
    return { problem: `${repeat.week} already starts ${dateLabel(repeat.start)}.` };
  const event = {
    id: 'preview',
    entity: repeatKey(repeat.start),
    parents: [],
    data: repeat,
    at: '',
  };
  const preview = { ...map, [event.entity]: [event] };
  const { programs, cutShort } = scheduleOf(preview);
  const index = programs.findIndex((p) => p.id === repeat.program);
  const next = programs[index + 1];
  if (next && cutShort.has(repeat.program))
    return { problem: `That would run into ${next.title}, which starts ${dateLabel(next.start)}.` };
  return {
    end: programs[index].end,
    previousEnd: programsIn(map)[index].end,
    planned: plannedNotice(map, repeat, preview),
  };
}
// What this repeat would do to the ones already planned in its program. `preview` is the history
// with it chosen.
function plannedNotice(
  map: Record<string, Event[]>,
  repeat: Repeat,
  preview: Record<string, Event[]>,
) {
  const planned = repeatsIn(map).filter(
    (r) => r.program === repeat.program && canUndoRepeat(map, r.start),
  );
  if (!planned.length) return '';
  const runs = calendar(preview).filter(
    (d) => d.program === repeat.program && d.week === repeat.week,
  );
  const starts = runs.filter((d, i) => d.code !== runs[i - 1]?.code).map((d) => dateLabel(d.date));
  const outcome = (r: Repeat) => {
    if (r.start === repeat.start) return '. This replaces it.';
    return startsAnyway(preview, r) ? ', and would start then anyway.' : ', and that stays.';
  };
  return [
    ...planned.map((r) => `${r.week} already repeats from ${dateLabel(r.start)}${outcome(r)}`),
    `${repeat.week} would run from ${starts.slice(0, -1).join(', ')} and ${starts.at(-1)}.`,
  ].join(' ');
}
const nextRepeat = (map: Record<string, Event[]>, { program, start }: Repeat) =>
  repeatsIn(map).find((r) => r.program === program && r.start > start);
// Choosing or undoing a repeat also clears moves and set counts on the dates it changes, since
// those dates now hold different workouts. From the program's next repeat on they hold the same
// ones, as they do in the next program.
function clearedBy(map: Record<string, Event[]>, repeat: Repeat) {
  const programs = programsIn(map);
  const until =
    nextRepeat(map, repeat)?.start ??
    programs[programs.findIndex((p) => p.id === repeat.program) + 1]?.start;
  return Object.keys(map)
    .filter((entity) => {
      const date = entity.match(/^(?:schedule|config):(\d{4}-\d{2}-\d{2})/)?.[1];
      return (
        date &&
        date >= repeat.start &&
        (!until || date < until) &&
        map[entity].some((v) => v.data !== null)
      );
    })
    .map((entity) => ({ entity, data: null }));
}
export const repeatChanges = (map: Record<string, Event[]>, repeat: Repeat) => [
  { entity: repeatKey(repeat.start), data: repeat },
  ...clearedBy(map, repeat),
];
export const undoRepeatChanges = (map: Record<string, Event[]>, repeat: Repeat) => [
  { entity: repeatKey(repeat.start), data: null },
  ...(startsAnyway(map, repeat) ? [] : clearedBy(map, repeat)),
];
// What undoing a repeat did, worked out from the history before it.
export function undoRepeatNotice(map: Record<string, Event[]>, repeat: Repeat) {
  if (startsAnyway(map, repeat))
    return `Repeat undone. ${repeat.week} still starts ${dateLabel(repeat.start)}.`;
  const next = nextRepeat(map, repeat);
  return next
    ? `Repeat undone. ${next.week} still repeats from ${dateLabel(next.start)}.`
    : 'Repeat undone. The weeks after it moved back into place.';
}
// The repeated week starting on a date, if it can still be undone.
export const canUndoRepeat = (map: Record<string, Event[]>, start: string) =>
  repeatsIn(map).some((r) => r.start === start) && lastLoggedDate(map) < start;
export const setCount = (day: Day, map: Record<string, Event[]>, e: Exercise) =>
  latest(map, `config:${day.date}:${e.id}`)?.count || e.count;
export function workoutSets(day: Day, map: Record<string, Event[]>) {
  const sets = day.sections.flatMap((section) =>
    section.exercises.flatMap((exercise) =>
      Array.from({ length: setCount(day, map, exercise) }, (_, i) => ({
        key: setKey(day.date, exercise, i),
        exercise,
        optional: section.kind === 'prep',
      })),
    ),
  );
  // A workout made only of warm-up, cool-down or mobility items needs those ticked instead.
  return sets.some((set) => !set.optional)
    ? sets
    : sets.map((set) => ({ ...set, optional: false }));
}
const tickDate = (map: Record<string, Event[]>, key: string): string | undefined =>
  latest(map, completionKey(key))?.actualDate || latest(map, key)?.actualDate;
// The actual training date of a completed workout: the day its last required set was ticked.
export function completedOn(day: Day, map: Record<string, Event[]>): string | null {
  const required = workoutSets(day, map).filter((set) => !set.optional);
  if (!required.length || !required.every(({ key }) => isSetComplete(map, key))) return null;
  return (
    required
      .map(({ key }) => tickDate(map, key) ?? '')
      .sort()
      .at(-1) || null
  );
}
export type WorkoutStatus = {
  id: 'rest' | 'conflict' | 'legacy' | 'complete' | 'partial' | 'started' | 'empty' | 'upcoming';
  label: string;
  actualDate: string | null;
};
export function workoutStatus(
  day: Day,
  map: Record<string, Event[]>,
  today: string,
): WorkoutStatus {
  if (!day.sections.length) return { id: 'rest', label: 'Rest day', actualDate: null };
  if (map[`session:${day.date}`]?.length > 1)
    return { id: 'conflict', label: 'Review conflicting edits', actualDate: null };
  const session = latest(map, `session:${day.date}`);
  if (session?.status === 'legacy-complete')
    return { id: 'legacy', label: 'Imported completion', actualDate: null };
  const completed = completedOn(day, map);
  if (completed) return { id: 'complete', label: 'Complete', actualDate: completed };
  const lastTick =
    workoutSets(day, map)
      .filter(({ key }) => isSetComplete(map, key))
      .map(({ key }) => tickDate(map, key) ?? '')
      .sort()
      .at(-1) || null;
  const scheduled = effectiveDate(day, map);
  if (session?.status === 'partial')
    return { id: 'partial', label: 'Partial workout', actualDate: session.actualDate };
  if (lastTick)
    return scheduled < today
      ? { id: 'partial', label: 'Partial workout', actualDate: lastTick }
      : { id: 'started', label: 'In progress', actualDate: lastTick };
  if (scheduled < today) return { id: 'empty', label: 'Missed', actualDate: null };
  return {
    id: 'upcoming',
    label: scheduled === today ? 'Planned for today' : 'Upcoming workout',
    actualDate: null,
  };
}
export const isFinished = (status: WorkoutStatus) =>
  status.id === 'complete' || status.id === 'legacy';

// The workout clock: seconds banked by earlier stretches, plus the stretch running since `since`.
export type Clock = { elapsed: number; since: string | null };
export const CLOCK_IDLE_LIMIT = 3 * 60 * 60 * 1000;
export const clockKey = (date: string) => `clock:${date}`;
// Concurrent edits keep both versions for review, but the clock reads the newest meanwhile.
export const clockOf = (map: Record<string, Event[]>, date: string): Clock | undefined =>
  map[clockKey(date)]?.at(-1)?.data ?? undefined;
export const clockSeconds = (clock: Clock | undefined, now: number) =>
  !clock
    ? 0
    : clock.elapsed + (clock.since ? Math.max(0, (now - Date.parse(clock.since)) / 1000) : 0);
export const startClock = (clock: Clock | undefined, now: number): Clock => ({
  elapsed: clock?.elapsed ?? 0,
  since: new Date(now).toISOString(),
});
export const pauseClock = (clock: Clock, at: number): Clock => ({
  elapsed: Math.min(86400, Math.round(clockSeconds(clock, at))),
  since: null,
});
// When anything in a workout was last ticked, unticked or recorded.
export function lastLoggedAt(map: Record<string, Event[]>, date: string): number | null {
  const times = Object.entries(map)
    .filter(([key]) => key.startsWith(`set:${date}:`) || key.startsWith(`completion:${date}:`))
    .flatMap(([, versions]) => versions.map((v) => Date.parse(v.at)));
  return times.length ? Math.max(...times) : null;
}
// Running clocks that should stop: at the tick that completed their workout, or at the last
// thing logged once nothing has been logged for CLOCK_IDLE_LIMIT.
export function clockStops(map: Record<string, Event[]>, now: number) {
  return Object.keys(map)
    .filter((key) => key.startsWith('clock:'))
    .flatMap((entity) => {
      const date = entity.slice('clock:'.length);
      const clock = clockOf(map, date);
      const day = calendar(map).find((d) => d.date === date);
      if (!clock?.since || !day) return [];
      const since = Date.parse(clock.since);
      const logged = lastLoggedAt(map, date);
      if (logged !== null && logged > since && completedOn(day, map))
        return [{ entity, data: pauseClock(clock, logged), idle: false }];
      const active = Math.max(since, logged ?? since);
      return now - active > CLOCK_IDLE_LIMIT
        ? [{ entity, data: pauseClock(clock, active), idle: true }]
        : [];
    });
}
// A finished workout's recorded duration in seconds, or null when it was not timed.
export function workoutDuration(day: Day, map: Record<string, Event[]>): number | null {
  const clock = clockOf(map, day.date);
  return clock && !clock.since && clock.elapsed > 0 ? clock.elapsed : null;
}
export const formatClock = (s: number) =>
  s >= 3600 ? `${Math.floor(s / 3600)}:${formatTime(s % 3600)}` : formatTime(s);
export const formatDuration = (s: number) => {
  const minutes = Math.round(s / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`;
};
export function onTime(d: Day, map: Record<string, Event[]>) {
  const completed = completedOn(d, map);
  return completed !== null && completed <= deadline(d, map);
}
export function streaks(map: Record<string, Event[]>, today: string, program?: Program) {
  const scheduled = (program ? programDays(program, map) : calendar(map))
    .filter((d) => d.sections.length && deadline(d, map) <= today)
    .sort(
      (a, b) => deadline(a, map).localeCompare(deadline(b, map)) || a.date.localeCompare(b.date),
    );
  let run = 0,
    best = 0;
  for (const d of scheduled) {
    if (onTime(d, map)) {
      run++;
      best = Math.max(best, run);
    } else if (deadline(d, map) < today) run = 0;
  }
  return { current: run, best };
}
export function resultEntries(map: Record<string, Event[]>) {
  return Object.entries(map)
    .filter(
      ([k, v]) =>
        k.startsWith('set:') &&
        v.length === 1 &&
        v[0].data &&
        !v[0].data.skipped &&
        v[0].data.unit !== 'check',
    )
    .map(([key, v]) => ({ key, ...v[0].data, at: v[0].at }));
}
export function validEventData(entity: string, data: any): boolean {
  if (data === null) return true;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const date = (v: unknown) =>
    typeof v === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    Number.isFinite(Date.parse(v + 'T12:00:00'));
  const str = (v: unknown, max = 100) => typeof v === 'string' && v.length <= max;
  if (entity.startsWith('set:'))
    return (
      data.skipped === true ||
      (Number.isFinite(data.value) &&
        data.value >= 0 &&
        data.value <= 100000 &&
        ['reps', 'sec', 'run', 'check'].includes(data.unit) &&
        str(data.name) &&
        str(data.variation) &&
        str(data.assistance) &&
        typeof data.sides === 'boolean' &&
        (!data.sides || (Number.isFinite(data.right) && data.right >= 0 && data.right <= 100000)) &&
        (data.unit !== 'run' ||
          (data.value > 0 &&
            (data.seconds === undefined || (Number.isFinite(data.seconds) && data.seconds > 0)))) &&
        date(data.day) &&
        date(data.actualDate))
    );
  if (entity.startsWith('completion:'))
    return (
      typeof data.completed === 'boolean' &&
      (data.otherCardio === undefined || typeof data.otherCardio === 'boolean') &&
      date(data.day) &&
      date(data.actualDate)
    );
  if (entity.startsWith('session:'))
    return (
      ['complete', 'partial', 'legacy-complete'].includes(data.status) &&
      ((data.actualDate === null && data.status === 'legacy-complete') || date(data.actualDate))
    );
  if (entity.startsWith('notes:')) return str(data.text, 10000);
  if (entity.startsWith('schedule:'))
    return (
      date(data.due) &&
      date(data.originalDate) &&
      typeof data.lateMove === 'boolean' &&
      (data.missedDeadline === undefined || date(data.missedDeadline))
    );
  if (entity.startsWith('legacy:'))
    return (
      Array.isArray(data.checks) &&
      data.checks.length <= 100 &&
      data.checks.every((v: any) => typeof v === 'boolean') &&
      typeof data.complete === 'boolean'
    );
  if (entity.startsWith('config:'))
    return Number.isInteger(data.count) && data.count >= 1 && data.count <= 20;
  if (entity.startsWith('stage:')) return str(data.variation) && data.variation.length > 0;
  if (entity.startsWith('repeat:')) return date(data.start) && str(data.program) && str(data.week);
  if (entity.startsWith('clock:'))
    return (
      Number.isFinite(data.elapsed) &&
      data.elapsed >= 0 &&
      data.elapsed <= 86400 &&
      (data.since === null || (str(data.since, 64) && Number.isFinite(Date.parse(data.since))))
    );
  return false;
}
export function validateEvents(value: unknown): value is Event[] {
  return (
    Array.isArray(value) &&
    value.length <= 30000 &&
    value.every(
      (e) =>
        e &&
        typeof e.id === 'string' &&
        /^[\w-]{1,100}$/.test(e.id) &&
        typeof e.entity === 'string' &&
        e.entity.length < 250 &&
        /^(set|completion|session|config|stage|notes|schedule|legacy|clock|repeat):/.test(
          e.entity,
        ) &&
        validEventData(e.entity, e.data) &&
        Array.isArray(e.parents) &&
        e.parents.length <= 100 &&
        e.parents.every((p: unknown) => typeof p === 'string' && p.length <= 100) &&
        typeof e.at === 'string' &&
        Number.isFinite(Date.parse(e.at)) &&
        e.data !== undefined &&
        JSON.stringify(e.data).length < 50000,
    )
  );
}
export const isRunDay = (d: Day) => d.sections.some((s) => s.kind === 'run');
// The screen lives after # in the URL: #/, #/workout/2026-10-22, #/schedule, #/progress, or
// #/progress/2026-10-13 for the summary of the program with that ID.
export type Screen = {
  view: 'today' | 'schedule' | 'progress';
  date?: string;
  program?: string;
};
export function screenFromHash(hash: string): Screen {
  // A workout's date or a program's ID, which is its start date.
  const [, view, id] = hash.replace(/^#/, '').split('/');
  const isDate = /^\d{4}-\d{2}-\d{2}$/.test(id);
  if (view === 'progress' && isDate) return { view, program: id };
  if (view === 'schedule' || view === 'progress') return { view };
  if (view === 'workout' && isDate) return { view: 'today', date: id };
  return { view: 'today' };
}
export const hashForScreen = ({ view, date, program }: Screen) =>
  view === 'progress' && program
    ? `#/progress/${program}`
    : view !== 'today'
      ? `#/${view}`
      : date
        ? `#/workout/${date}`
        : '#/';
