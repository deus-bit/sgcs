'use client';

import { useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import type { RoutineDay } from '../../../lib/routines';
import type { LoggedSet } from '../../../lib/workouts';
import { saveWorkout } from '../actions';

type DraftSet = { key: number; reps?: number; weight?: string };

function ExerciseFields({ exercise, logged }: { exercise: RoutineDay['exercises'][number]; logged: LoggedSet[] }) {
  const [sets, setSets] = useState<DraftSet[]>(() =>
    Array.from({ length: Math.max(exercise.sets, logged.length) }, (_, index) => ({
      key: index, reps: logged[index]?.reps, weight: logged[index]?.weight_kg ?? undefined,
    })),
  );
  const nextKey = useRef(sets.length);

  return (
    <fieldset className="routine-day workout-exercise">
      <legend>{exercise.name}</legend>
      <p>{exercise.sets} series de {exercise.reps} repeticiones · Descanso de {exercise.rest_seconds} s</p>
      {sets.map((set, index) => (
        <div className="workout-row" key={set.key}>
          <input type="hidden" name="exerciseId" value={exercise.id} />
          <label>
            Serie {index + 1} · Repeticiones
            <input name="reps" type="number" min="1" max="100" defaultValue={set.reps} placeholder={String(exercise.reps)} />
          </label>
          <label>
            Peso (kg)
            <input name="weight" type="number" min="0" max="999.99" step="0.01" defaultValue={set.weight} />
          </label>
          <button type="button" className="secondary" aria-label={'Quitar serie ' + (index + 1)}
            onClick={() => setSets((previous) => previous.filter(({ key }) => key !== set.key))}>
            Quitar
          </button>
        </div>
      ))}
      {sets.length < 40 && (
        <button type="button" className="secondary" onClick={() => {
          const key = nextKey.current++;
          setSets((previous) => [...previous, { key }]);
        }}>
          Agregar serie
        </button>
      )}
    </fieldset>
  );
}

function SaveButton() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending}>{pending ? 'Guardando…' : 'Guardar entrenamiento'}</button>;
}

export default function WorkoutForm({
  day, date, revision, loggedSets,
}: {
  day: RoutineDay; date: string; revision: number; loggedSets: LoggedSet[];
}) {
  return (
    <form action={saveWorkout} className="section-stack" aria-describedby="workout-instructions">
      <input name="dayId" type="hidden" value={day.id} />
      <input name="trainedOn" type="hidden" value={date} />
      <input name="revision" type="hidden" value={revision} />
      <p id="workout-instructions">Completá solo las series que hiciste. Podés dejar el peso en blanco.</p>
      {day.exercises.map((exercise) => (
        <ExerciseFields key={exercise.id} exercise={exercise}
          logged={loggedSets.filter((set) => set.exercise_id === exercise.id)} />
      ))}
      <div className="form-actions"><SaveButton /></div>
    </form>
  );
}
