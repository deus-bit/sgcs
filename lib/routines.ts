import 'server-only';
import { getDb } from './db';

type Routine = { id: string; name: string };
type Exercise = {
  id: string;
  name: string;
  sets: number;
  reps: number;
  rest_seconds: number;
};
export type RoutineDay = { id: string; title: string; exercises: Exercise[] };

export type RoutineInput = {
  title: string;
  exercises: Omit<Exercise, 'id'>[];
}[];

export async function listRoutines(gymId: string) {
  const { rows } = await getDb().query<Routine>(
    'SELECT id, name FROM routines WHERE gym_id = $1 ORDER BY name, id',
    [gymId],
  );
  return rows;
}

export async function getRoutine(gymId: string, routineId: string) {
  const { rows: [routine] } = await getDb().query<Routine>(
    'SELECT id, name FROM routines WHERE gym_id = $1 AND id = $2',
    [gymId, routineId],
  );
  return routine ?? null;
}

export async function getAssignedRoutine(gymId: string, memberId: string) {
  const { rows: [routine] } = await getDb().query<Routine>(
    `SELECT r.id, r.name
       FROM routine_assignments a
       JOIN routines r ON r.gym_id = a.gym_id AND r.id = a.routine_id
      WHERE a.gym_id = $1 AND a.member_id = $2`,
    [gymId, memberId],
  );
  return routine ?? null;
}

export async function listRoutineDays(gymId: string, routineId: string) {
  const { rows } = await getDb().query<RoutineDay>(
    `SELECT d.id, d.title, jsonb_agg(
              jsonb_build_object('id', e.id::text, 'name', e.name, 'sets', e.sets,
                                 'reps', e.reps, 'rest_seconds', e.rest_seconds)
              ORDER BY e.position
            ) AS exercises
       FROM routines r
       JOIN routine_days d ON d.routine_id = r.id
       JOIN routine_exercises e ON e.day_id = d.id
      WHERE r.gym_id = $1 AND r.id = $2
      GROUP BY d.id
      ORDER BY d.position`,
    [gymId, routineId],
  );
  return rows;
}

export async function createRoutine(gymId: string, name: string, days: RoutineInput) {
  const { rows: [routine] } = await getDb().query<Routine>(
    `WITH input_days AS (
       SELECT value AS day, ordinality AS position
         FROM jsonb_array_elements($3::jsonb) WITH ORDINALITY
     ), new_routine AS (
       INSERT INTO routines (gym_id, name) VALUES ($1, $2)
       ON CONFLICT DO NOTHING RETURNING id, name
     ), new_days AS (
       INSERT INTO routine_days (routine_id, position, title)
       SELECT r.id, d.position, d.day ->> 'title' FROM new_routine r CROSS JOIN input_days d
       RETURNING id, position
     ), new_exercises AS (
       INSERT INTO routine_exercises (day_id, position, name, sets, reps, rest_seconds)
       SELECT d.id, e.ordinality, e.value ->> 'name', (e.value ->> 'sets')::integer,
              (e.value ->> 'reps')::integer, (e.value ->> 'rest_seconds')::integer
         FROM new_days d JOIN input_days i ON i.position = d.position
        CROSS JOIN LATERAL jsonb_array_elements(i.day -> 'exercises') WITH ORDINALITY e
     )
     SELECT id, name FROM new_routine`,
    [gymId, name, JSON.stringify(days)],
  );
  return routine ?? null;
}

export async function assignRoutine(gymId: string, routineId: string, memberId: string, adminId: string) {
  const { rowCount } = await getDb().query(
    `INSERT INTO routine_assignments (gym_id, member_id, routine_id, assigned_by)
     SELECT u.gym_id, u.id, r.id, $4
       FROM users u
       JOIN routines r ON r.gym_id = u.gym_id AND r.id = $2
      WHERE u.gym_id = $1 AND u.id = $3 AND u.role = 'socio' AND u.is_active
        FOR SHARE OF u
     ON CONFLICT (gym_id, member_id) DO UPDATE
        SET routine_id = EXCLUDED.routine_id, assigned_by = EXCLUDED.assigned_by,
            assigned_at = CASE WHEN routine_assignments.routine_id = EXCLUDED.routine_id
                               THEN routine_assignments.assigned_at ELSE now() END`,
    [gymId, routineId, memberId, adminId],
  );
  return Boolean(rowCount);
}
