import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '../../../lib/auth';
import { isId } from '../../../lib/ids';
import { getAssignedRoutine, listRoutineDays } from '../../../lib/routines';
import { formatDate } from '../../../lib/subscriptions';
import { getTodayWorkout } from '../../../lib/workouts';
import WorkoutForm from './workout-form';

const notices = {
  invalido: 'Revisá las repeticiones y el peso de las series.',
  'sin-series': 'Registrá al menos una serie para guardar el entrenamiento.',
  actualizado: 'La fecha o el registro cambió. Revisá el entrenamiento antes de volver a guardarlo.',
  'no-disponible': 'El día seleccionado ya no está disponible en tu rutina.',
};

export default async function TrainingDay({
  params, searchParams,
}: {
  params: Promise<{ dayId: string }>;
  searchParams: Promise<{ estado?: string }>;
}) {
  const member = await requireUser('socio');
  const { dayId } = await params;
  if (!isId(dayId)) notFound();
  const routine = await getAssignedRoutine(member.gym_id, member.id);
  if (!routine) notFound();
  const day = (await listRoutineDays(member.gym_id, routine.id)).find(({ id }) => id === dayId);
  if (!day) notFound();

  const [workout, { estado }] = await Promise.all([
    getTodayWorkout(member.gym_id, member.id, dayId), searchParams,
  ]);
  const notice = estado && Object.hasOwn(notices, estado)
    ? notices[estado as keyof typeof notices] : undefined;

  return (
    <main className="workspace">
      <header className="topbar">
        <p className="brand">SGCS</p>
        <Link href="/rutinas">Volver a mi rutina</Link>
      </header>
      <section className="card">
        <h1>{day.title}</h1>
        <p>{routine.name} · <time dateTime={workout.trained_on}>{formatDate(workout.trained_on)}</time></p>
        {notice && <p role="alert" className="error">{notice}</p>}
        <WorkoutForm key={workout.trained_on + workout.revision} day={day}
          date={workout.trained_on} revision={workout.revision} loggedSets={workout.sets} />
      </section>
    </main>
  );
}
