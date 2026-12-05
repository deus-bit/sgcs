import type { RoutineDay } from '../../lib/routines';

export default function RoutineSchedule({ days }: { days: RoutineDay[] }) {
  return days.map((day) => (
    <section key={day.id} className="card">
      <h2>{day.title}</h2>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Ejercicio</th><th scope="col">Series</th>
              <th scope="col">Repeticiones</th><th scope="col">Descanso</th>
            </tr>
          </thead>
          <tbody>
            {day.exercises.map((exercise) => (
              <tr key={exercise.id}>
                <th scope="row">{exercise.name}</th>
                <td>{exercise.sets}</td><td>{exercise.reps}</td><td>{exercise.rest_seconds} s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  ));
}
