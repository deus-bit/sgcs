import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '../../../../lib/auth';
import { isId } from '../../../../lib/ids';
import { formatDate } from '../../../../lib/subscriptions';
import { getWorkout, workoutStatus } from '../../../../lib/workouts';

export default async function WorkoutDetails({
  params, searchParams,
}: {
  params: Promise<{ workoutId: string }>;
  searchParams: Promise<{ estado?: string }>;
}) {
  const member = await requireUser('socio');
  const { workoutId } = await params;
  if (!isId(workoutId)) notFound();
  const workout = await getWorkout(member.gym_id, member.id, workoutId);
  if (!workout) notFound();
  const { estado } = await searchParams;
  const progress = workout.exercises.map(({ sets, target }) => ({ logged: sets.length, target }));

  return (
    <main className="workspace">
      <header className="topbar">
        <p className="brand">SGCS</p>
        <Link href="/entrenamientos/historial">Volver al historial</Link>
      </header>
      <section className="card">
        <h1>{workout.day_title}</h1>
        <p>{workout.routine_name} · <time dateTime={workout.trained_on}>{formatDate(workout.trained_on)}</time></p>
        {estado === 'guardado' && <p role="status" className="notice">Entrenamiento guardado.</p>}
        <p>Estado: <strong>{workoutStatus(progress)}</strong></p>
        {workout.exercises.map((exercise, index) => (
          <section className="workout-detail" key={index}>
            <h2>{exercise.name}</h2>
            <p>{exercise.sets.length} de {exercise.target} series registradas</p>
            {exercise.sets.length > 0 && (
              <table>
                <thead><tr><th scope="col">Serie</th><th scope="col">Repeticiones</th><th scope="col">Peso</th></tr></thead>
                <tbody>
                  {exercise.sets.map((set) => (
                    <tr key={set.position}>
                      <th scope="row">{set.position}</th>
                      <td>{set.reps}</td><td>{set.weight_kg === null ? '—' : Number(set.weight_kg) + ' kg'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ))}
      </section>
    </main>
  );
}
