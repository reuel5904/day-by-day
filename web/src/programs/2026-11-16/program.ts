import type { ProgramData } from '../../training-model';

export default {
  id: '2026-11-16',
  title: 'Fundamentals',
  summary: 'One week of fixed-number strength work toward a first strict pull-up, with rows added.',
  note: 'Every set has one fixed number: follow it, and repeat the week if you miss it. Supersets: do one set of the first exercise, go straight into the second, then rest.',
  weeks: [
    {
      code: 'F1',
      title: 'Build',
      note: 'Fixed numbers. Hit the written number on every set, even when it feels easy.',
      days: [
        {
          date: '2026-11-16',
          title: 'Strength',
          sections: [
            {
              id: 'b0',
              kind: 'prep',
              text: 'Warm-up: arm circles, 15 bodyweight squats, scapular pull-ups 2×8',
              exercises: [{ id: 'b0e0', name: 'Warm-up', count: 1, unit: 'check' }],
            },
            {
              id: 'b1',
              kind: 'exercise',
              text: 'A. Negative Pull-Ups: 4×3 @ 5s · rest 2 min',
              rest: 120,
              exercises: [
                {
                  id: 'b1e0',
                  name: 'Negative Pull-Ups',
                  count: 4,
                  unit: 'reps',
                  target: '3',
                  tempo: '5s',
                },
              ],
            },
            {
              id: 'b2',
              kind: 'superset',
              text: 'B. Superset ×3: Rows 8 → Push-Ups 16 · rest 90s',
              rest: 90,
              exercises: [
                { id: 'b2e0', name: 'Rows', count: 3, unit: 'reps', target: '8' },
                { id: 'b2e1', name: 'Push-Ups', count: 3, unit: 'reps', target: '16' },
              ],
            },
            {
              id: 'b3',
              kind: 'superset',
              text: 'C. Superset ×3: Pike Push-Ups 8 → Bulgarian Split Squats 12/leg · rest 90s',
              rest: 90,
              exercises: [
                { id: 'b3e0', name: 'Pike Push-Ups', count: 3, unit: 'reps', target: '8' },
                {
                  id: 'b3e1',
                  name: 'Bulgarian Split Squats',
                  count: 3,
                  unit: 'reps',
                  target: '12',
                  sides: true,
                },
              ],
            },
            {
              id: 'b4',
              kind: 'exercise',
              text: 'D. Glute Bridge (Single-Leg): 3×8/leg · rest 60s',
              rest: 60,
              exercises: [
                {
                  id: 'b4e0',
                  name: 'Glute Bridge',
                  variation: 'Single-Leg',
                  count: 3,
                  unit: 'reps',
                  target: '8',
                  sides: true,
                },
              ],
            },
          ],
        },
        {
          date: '2026-11-17',
          title: 'Run + Core',
          sections: [
            {
              id: 'b0',
              kind: 'prep',
              text: 'Warm-up: Pelvic Tilts 2×10, Cat-Cow 1×10',
              exercises: [{ id: 'b0e0', name: 'Warm-up', count: 1, unit: 'check' }],
            },
            {
              id: 'b1',
              kind: 'run',
              text: 'Run: 2.5 mi easy, then Strides 4×15s',
              exercises: [
                {
                  id: 'b1e0',
                  name: 'Run',
                  variation: 'Easy run',
                  count: 1,
                  unit: 'run',
                  target: '2.5',
                },
                { id: 'b1e1', name: 'Strides', count: 4, unit: 'sec', target: '15' },
              ],
            },
            {
              id: 'b2',
              kind: 'exercise',
              text: 'Hanging Knee Raises: 3×8 · rest 60s',
              rest: 60,
              exercises: [
                { id: 'b2e0', name: 'Hanging Knee Raises', count: 3, unit: 'reps', target: '8' },
              ],
            },
            {
              id: 'b3',
              kind: 'exercise',
              text: 'Hollow Hold (tucked): 3×30s · rest 45s',
              rest: 45,
              exercises: [
                {
                  id: 'b3e0',
                  name: 'Hollow Hold',
                  variation: 'tucked',
                  count: 3,
                  unit: 'sec',
                  target: '30',
                },
              ],
            },
            {
              id: 'b4',
              kind: 'exercise',
              text: 'Side Plank: 2×50s/side · rest 45s',
              rest: 45,
              exercises: [
                {
                  id: 'b4e0',
                  name: 'Side Plank',
                  count: 2,
                  unit: 'sec',
                  target: '50',
                  sides: true,
                },
              ],
            },
            {
              id: 'b5',
              kind: 'exercise',
              text: 'Calf Raises (single-leg): 3×12/leg · rest 45s',
              rest: 45,
              exercises: [
                {
                  id: 'b5e0',
                  name: 'Calf Raises',
                  variation: 'single-leg',
                  count: 3,
                  unit: 'reps',
                  target: '12',
                  sides: true,
                },
              ],
            },
            {
              id: 'b6',
              kind: 'prep',
              text: 'Cool-down: Hip Flexor Stretch 2×30s/side',
              exercises: [{ id: 'b6e0', name: 'Cool-down', count: 1, unit: 'check' }],
            },
          ],
        },
        {
          date: '2026-11-18',
          title: 'Strength',
          sections: [
            {
              id: 'b0',
              kind: 'prep',
              text: 'Warm-up: arm circles, 15 bodyweight squats, scapular pull-ups 2×8',
              exercises: [{ id: 'b0e0', name: 'Warm-up', count: 1, unit: 'check' }],
            },
            {
              id: 'b1',
              kind: 'exercise',
              text: 'A. Negative Pull-Ups (chin-up grip): 4×3 @ 5s · rest 2 min',
              rest: 120,
              exercises: [
                {
                  id: 'b1e0',
                  name: 'Negative Pull-Ups',
                  variation: 'chin-up grip',
                  count: 4,
                  unit: 'reps',
                  target: '3',
                  tempo: '5s',
                },
              ],
            },
            {
              id: 'b2',
              kind: 'superset',
              text: 'B. Superset ×3: Rows 8 → Decline Push-Ups 10 · rest 90s',
              rest: 90,
              exercises: [
                { id: 'b2e0', name: 'Rows', count: 3, unit: 'reps', target: '8' },
                {
                  id: 'b2e1',
                  name: 'Push-Ups',
                  variation: 'Decline',
                  count: 3,
                  unit: 'reps',
                  target: '10',
                },
              ],
            },
            {
              id: 'b3',
              kind: 'superset',
              text: 'C. Superset ×3: Pike Push-Ups 8 → Bulgarian Split Squats 12/leg · rest 90s',
              rest: 90,
              exercises: [
                { id: 'b3e0', name: 'Pike Push-Ups', count: 3, unit: 'reps', target: '8' },
                {
                  id: 'b3e1',
                  name: 'Bulgarian Split Squats',
                  count: 3,
                  unit: 'reps',
                  target: '12',
                  sides: true,
                },
              ],
            },
            {
              id: 'b4',
              kind: 'exercise',
              text: 'D. Glute Bridge (Single-Leg): 3×8/leg · rest 60s',
              rest: 60,
              exercises: [
                {
                  id: 'b4e0',
                  name: 'Glute Bridge',
                  variation: 'Single-Leg',
                  count: 3,
                  unit: 'reps',
                  target: '8',
                  sides: true,
                },
              ],
            },
          ],
        },
        {
          date: '2026-11-19',
          title: 'Run + Core',
          sections: [
            {
              id: 'b0',
              kind: 'prep',
              text: 'Warm-up: Pelvic Tilts 2×10, Cat-Cow 1×10',
              exercises: [{ id: 'b0e0', name: 'Warm-up', count: 1, unit: 'check' }],
            },
            {
              id: 'b1',
              kind: 'run',
              text: 'Run: 2.5 mi easy',
              exercises: [
                {
                  id: 'b1e0',
                  name: 'Run',
                  variation: 'Easy run',
                  count: 1,
                  unit: 'run',
                  target: '2.5',
                },
              ],
            },
            {
              id: 'b2',
              kind: 'exercise',
              text: 'Hanging Knee Raises: 3×8 · rest 60s',
              rest: 60,
              exercises: [
                { id: 'b2e0', name: 'Hanging Knee Raises', count: 3, unit: 'reps', target: '8' },
              ],
            },
            {
              id: 'b3',
              kind: 'exercise',
              text: 'Hollow Hold (tucked): 3×30s · rest 45s',
              rest: 45,
              exercises: [
                {
                  id: 'b3e0',
                  name: 'Hollow Hold',
                  variation: 'tucked',
                  count: 3,
                  unit: 'sec',
                  target: '30',
                },
              ],
            },
            {
              id: 'b4',
              kind: 'exercise',
              text: 'Side Plank: 2×50s/side · rest 45s',
              rest: 45,
              exercises: [
                {
                  id: 'b4e0',
                  name: 'Side Plank',
                  count: 2,
                  unit: 'sec',
                  target: '50',
                  sides: true,
                },
              ],
            },
            {
              id: 'b5',
              kind: 'exercise',
              text: 'Calf Raises (single-leg): 3×12/leg · rest 45s',
              rest: 45,
              exercises: [
                {
                  id: 'b5e0',
                  name: 'Calf Raises',
                  variation: 'single-leg',
                  count: 3,
                  unit: 'reps',
                  target: '12',
                  sides: true,
                },
              ],
            },
            {
              id: 'b6',
              kind: 'prep',
              text: 'Cool-down: Hip Flexor Stretch 2×30s/side',
              exercises: [{ id: 'b6e0', name: 'Cool-down', count: 1, unit: 'check' }],
            },
          ],
        },
        {
          date: '2026-11-20',
          title: 'Strength',
          sections: [
            {
              id: 'b0',
              kind: 'prep',
              text: 'Warm-up: arm circles, 15 bodyweight squats, scapular pull-ups 2×8',
              exercises: [{ id: 'b0e0', name: 'Warm-up', count: 1, unit: 'check' }],
            },
            {
              id: 'b1',
              kind: 'exercise',
              text: 'A. Negative Pull-Ups: 4×3 @ 5s · rest 2 min',
              rest: 120,
              exercises: [
                {
                  id: 'b1e0',
                  name: 'Negative Pull-Ups',
                  count: 4,
                  unit: 'reps',
                  target: '3',
                  tempo: '5s',
                },
              ],
            },
            {
              id: 'b2',
              kind: 'superset',
              text: 'B. Superset ×3: Rows 8 → Push-Ups 16 · rest 90s',
              rest: 90,
              exercises: [
                { id: 'b2e0', name: 'Rows', count: 3, unit: 'reps', target: '8' },
                { id: 'b2e1', name: 'Push-Ups', count: 3, unit: 'reps', target: '16' },
              ],
            },
            {
              id: 'b3',
              kind: 'superset',
              text: 'C. Superset ×3: Pike Push-Ups 8 → Bulgarian Split Squats 12/leg · rest 90s',
              rest: 90,
              exercises: [
                { id: 'b3e0', name: 'Pike Push-Ups', count: 3, unit: 'reps', target: '8' },
                {
                  id: 'b3e1',
                  name: 'Bulgarian Split Squats',
                  count: 3,
                  unit: 'reps',
                  target: '12',
                  sides: true,
                },
              ],
            },
            {
              id: 'b4',
              kind: 'exercise',
              text: 'D. Glute Bridge (Single-Leg): 3×8/leg · rest 60s',
              rest: 60,
              exercises: [
                {
                  id: 'b4e0',
                  name: 'Glute Bridge',
                  variation: 'Single-Leg',
                  count: 3,
                  unit: 'reps',
                  target: '8',
                  sides: true,
                },
              ],
            },
            {
              id: 'b5',
              kind: 'exercise',
              text: 'Strict Pull-Ups: 1× max from a dead hang. Log it. Rest 2 min',
              rest: 120,
              exercises: [{ id: 'b5e0', name: 'Pull-Ups', count: 1, unit: 'reps', test: true }],
            },
            {
              id: 'b6',
              kind: 'exercise',
              text: 'Max Dead Hang: 1× max. Log it.',
              exercises: [{ id: 'b6e0', name: 'Dead Hang', count: 1, unit: 'sec', test: true }],
            },
          ],
        },
        {
          date: '2026-11-21',
          title: 'Long Run',
          sections: [
            {
              id: 'b0',
              kind: 'run',
              text: 'Run: 2.5 mi easy',
              exercises: [
                {
                  id: 'b0e0',
                  name: 'Run',
                  variation: 'Easy run',
                  count: 1,
                  unit: 'run',
                  target: '2.5',
                },
              ],
            },
            {
              id: 'b1',
              kind: 'prep',
              text: 'Mobility 10 min: hip flexor stretch, deep squat hold, thoracic rotations',
              exercises: [{ id: 'b1e0', name: 'Mobility 10 min', count: 1, unit: 'check' }],
            },
          ],
        },
        { date: '2026-11-22', title: 'Rest', sections: [] },
      ],
    },
  ],
} satisfies ProgramData;
