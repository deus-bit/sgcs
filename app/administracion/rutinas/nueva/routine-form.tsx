'use client';

import { useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { saveRoutine } from '../actions';

type Day = { key: number; exercises: number[] };

function SaveButton() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending}>{pending ? 'Guardando…' : 'Guardar rutina'}</button>;
}

export default function RoutineForm() {
  const nextKey = useRef(2);
  const [days, setDays] = useState<Day[]>([{ key: 0, exercises: [1] }]);

  function addDay() {
    const day = { key: nextKey.current++, exercises: [nextKey.current++] };
    setDays((previous) => [...previous, day]);
  }

  function addExercise(dayKey: number) {
    const exerciseKey = nextKey.current++;
    setDays((previous) => previous.map((day) => day.key === dayKey
      ? { ...day, exercises: [...day.exercises, exerciseKey] } : day));
  }

  function removeExercise(dayKey: number, exerciseKey: number) {
    setDays((previous) => previous.map((day) => day.key === dayKey
      ? { ...day, exercises: day.exercises.filter((key) => key !== exerciseKey) } : day));
  }

  return (
    <form action={saveRoutine} className="section-stack">
      <label>
        Nombre de la rutina
        <input name="name" maxLength={80} required />
      </label>
      {days.map((day, index) => (
        <fieldset className="routine-day" key={day.key}>
          <legend>Día {index + 1}</legend>
          <label>
            Nombre del día
            <input name="dayTitle" maxLength={60} required />
          </label>
          {day.exercises.map((key, position) => (
            <div className="exercise-fields" key={key}>
              <label className="exercise-name">
                Ejercicio {position + 1}
                <input name={'exerciseName-' + index} maxLength={80} required />
              </label>
              <label>
                Series
                <input name={'sets-' + index} type="number" min={1} max={20} defaultValue={3} required />
              </label>
              <label>
                Repeticiones
                <input name={'reps-' + index} type="number" min={1} max={100} defaultValue={10} required />
              </label>
              <label>
                Descanso (s)
                <input name={'rest-' + index} type="number" min={0} max={900} defaultValue={60} required />
              </label>
              {day.exercises.length > 1 && (
                <button className="secondary" type="button" onClick={() => removeExercise(day.key, key)}>
                  Quitar ejercicio {position + 1}
                </button>
              )}
            </div>
          ))}
          <div className="form-actions">
            {day.exercises.length < 12 && (
              <button className="secondary" type="button" onClick={() => addExercise(day.key)}>
                Agregar ejercicio
              </button>
            )}
            {days.length > 1 && (
              <button className="secondary" type="button" onClick={() => {
                setDays((previous) => previous.filter(({ key }) => key !== day.key));
              }}>
                Quitar día {index + 1}
              </button>
            )}
          </div>
        </fieldset>
      ))}
      <div className="form-actions">
        {days.length < 7 && <button className="secondary" type="button" onClick={addDay}>Agregar día</button>}
        <SaveButton />
      </div>
    </form>
  );
}
