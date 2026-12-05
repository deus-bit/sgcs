import Link from 'next/link';
import { requireUser } from '../../../lib/auth';
import { formatDate } from '../../../lib/subscriptions';
import { listWorkouts, workoutStatus } from '../../../lib/workouts';

export default async function WorkoutHistory() {
  const member = await requireUser('socio');
  const workouts = await listWorkouts(member.gym_id, member.id);

  return (
    <main className="workspace">
      <header className="topbar">
        <p className="brand">SGCS</p>
        <Link href="/rutinas">Volver a mi rutina</Link>
      </header>
      <section className="card">
        <h1>Historial de entrenamientos</h1>
        {workouts.length ? (
          <div className="table-scroll">
            <table>
              <thead><tr><th scope="col">Fecha</th><th scope="col">Entrenamiento</th><th scope="col">Estado</th></tr></thead>
              <tbody>
                {workouts.map((workout) => (
                  <tr key={workout.id}>
                    <td><time dateTime={workout.trained_on}>{formatDate(workout.trained_on)}</time></td>
                    <td>
                      <Link href={'/entrenamientos/historial/' + workout.id}>{workout.day_title}</Link>
                      <small className="workout-label">{workout.routine_name}</small>
                    </td>
                    <td>{workoutStatus(workout.progress)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p>Todavía no tenés entrenamientos registrados.</p>}
      </section>
    </main>
  );
}
