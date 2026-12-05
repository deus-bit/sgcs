import 'server-only';
import { getDb } from './db';

export type LoggedSet = {
  exercise_id: string;
  position: number;
  reps: number;
  weight_kg: string | null;
};
type ExerciseProgress = { target: number; logged: number };
type WorkoutSummary = {
  id: string;
  routine_name: string;
  day_title: string;
  trained_on: string;
  progress: ExerciseProgress[];
};

const timeZone = process.env.SGCS_TIME_ZONE ?? 'America/La_Paz';

export function workoutStatus(progress: ExerciseProgress[]) {
  const target = progress.reduce((total, exercise) => total + exercise.target, 0);
  const logged = progress.reduce((total, exercise) => total + exercise.logged, 0);
  return target > 0 && logged >= target ? 'Completado' : 'En progreso';
}

export async function getTodayWorkout(gymId: string, memberId: string, dayId: string) {
  const { rows: [workout] } = await getDb().query<{
    trained_on: string; revision: number; sets: LoggedSet[];
  }>(
    `SELECT to_char(clock.today, 'YYYY-MM-DD') AS trained_on, coalesce(w.revision, 0) AS revision,
            coalesce((SELECT jsonb_agg(
                jsonb_build_object('exercise_id', s.exercise_id::text, 'position', s.position,
                                   'reps', s.reps, 'weight_kg', s.weight_kg::text)
                ORDER BY s.position)
              FROM workout_sets s WHERE s.session_id = w.id), '[]'::jsonb) AS sets
       FROM (SELECT (statement_timestamp() AT TIME ZONE $4)::date AS today) clock
       LEFT JOIN workout_sessions w ON w.gym_id = $1 AND w.member_id = $2 AND w.day_id = $3
                                   AND w.trained_on = clock.today`,
    [gymId, memberId, dayId, timeZone],
  );
  return workout;
}

export async function listWorkouts(gymId: string, memberId: string) {
  const { rows } = await getDb().query<WorkoutSummary>(
    `SELECT w.id, r.name AS routine_name, d.title AS day_title,
            to_char(w.trained_on, 'YYYY-MM-DD') AS trained_on,
            (SELECT jsonb_agg(jsonb_build_object(
                'target', e.sets,
                'logged', (SELECT count(*) FROM workout_sets s
                            WHERE s.session_id = w.id AND s.exercise_id = e.id)))
               FROM routine_exercises e WHERE e.day_id = w.day_id) AS progress
       FROM workout_sessions w
       JOIN routines r ON r.gym_id = w.gym_id AND r.id = w.routine_id
       JOIN routine_days d ON d.id = w.day_id
      WHERE w.gym_id = $1 AND w.member_id = $2
      ORDER BY w.trained_on DESC, w.id DESC`,
    [gymId, memberId],
  );
  return rows;
}

export async function getWorkout(gymId: string, memberId: string, workoutId: string) {
  const { rows: [workout] } = await getDb().query<
    Pick<WorkoutSummary, 'routine_name' | 'day_title' | 'trained_on'> & {
      exercises: { name: string; target: number; sets: Omit<LoggedSet, 'exercise_id'>[] }[];
    }
  >(
    `SELECT r.name AS routine_name, d.title AS day_title, to_char(w.trained_on, 'YYYY-MM-DD') AS trained_on,
            (SELECT jsonb_agg(jsonb_build_object(
              'name', e.name, 'target', e.sets,
              'sets', coalesce((SELECT jsonb_agg(jsonb_build_object(
                  'position', s.position, 'reps', s.reps, 'weight_kg', s.weight_kg::text)
                  ORDER BY s.position)
                FROM workout_sets s WHERE s.session_id = w.id AND s.exercise_id = e.id), '[]'::jsonb))
              ORDER BY e.position)
             FROM routine_exercises e WHERE e.day_id = d.id) AS exercises
       FROM workout_sessions w
       JOIN routines r ON r.gym_id = w.gym_id AND r.id = w.routine_id
       JOIN routine_days d ON d.id = w.day_id
      WHERE w.gym_id = $1 AND w.member_id = $2 AND w.id = $3`,
    [gymId, memberId, workoutId],
  );
  return workout ?? null;
}

type SaveWorkoutInput = {
  gymId: string;
  memberId: string;
  dayId: string;
  trainedOn: string;
  revision: number;
  sets: LoggedSet[];
};

export async function recordWorkout(input: SaveWorkoutInput) {
  const { gymId, memberId, dayId, trainedOn, revision, sets } = input;
  const client = await getDb().connect();
  let committed = false;
  try {
    await client.query('BEGIN');
    const { rows: [day] } = await client.query<{ routine_id: string; today: string; exercises: string[] }>(
      `SELECT a.routine_id, to_char((statement_timestamp() AT TIME ZONE $4)::date, 'YYYY-MM-DD') AS today,
              ARRAY(SELECT e.id::text FROM routine_exercises e WHERE e.day_id = d.id) AS exercises
         FROM routine_assignments a
         JOIN routine_days d ON d.routine_id = a.routine_id
        WHERE a.gym_id = $1 AND a.member_id = $2 AND d.id = $3 FOR SHARE OF a`,
      [gymId, memberId, dayId, timeZone],
    );
    if (!day) return { error: 'no-disponible' };
    if (day.today !== trainedOn) return { error: 'actualizado' };
    if (sets.some((set) => !day.exercises.includes(set.exercise_id))) return { error: 'invalido' };

    const { rows: [workout] } = await client.query<{ id: string }>(
      `INSERT INTO workout_sessions (gym_id, member_id, routine_id, day_id, trained_on)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (gym_id, member_id, day_id, trained_on) DO UPDATE
          SET revision = workout_sessions.revision + 1
        WHERE workout_sessions.revision = $6
       RETURNING id`,
      [gymId, memberId, day.routine_id, dayId, day.today, revision],
    );
    if (!workout) return { error: 'actualizado' };

    await client.query('DELETE FROM workout_sets WHERE session_id = $1', [workout.id]);
    await client.query(
      `INSERT INTO workout_sets (session_id, day_id, exercise_id, position, reps, weight_kg)
       SELECT $1, $2, s.exercise_id, s.position, s.reps, s.weight_kg
         FROM jsonb_to_recordset($3::jsonb) AS s(exercise_id bigint, position integer, reps integer, weight_kg numeric)`,
      [workout.id, dayId, JSON.stringify(sets)],
    );
    await client.query('COMMIT');
    committed = true;
    return { id: workout.id };
  } finally {
    try {
      if (!committed) await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  }
}
