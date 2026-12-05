import Link from 'next/link';
import { requireUser } from '../../lib/auth';
import { getAssignedRoutine, listRoutineDays } from '../../lib/routines';
import RoutineSchedule from './routine-schedule';

export default async function MyRoutine() {
  const member = await requireUser('socio');
  const routine = await getAssignedRoutine(member.gym_id, member.id);
  const days = routine ? await listRoutineDays(member.gym_id, routine.id) : [];

  return (
    <main className="workspace">
      <header className="topbar">
        <p className="brand">SGCS</p>
        <Link href="/panel">Volver al panel</Link>
      </header>
      <h1>Mi rutina</h1>
      {routine ? (
        <div className="section-stack">
          <p className="routine-name">{routine.name}</p>
          <RoutineSchedule days={days} />
        </div>
      ) : <div className="card">Todavía no tenés una rutina asignada.</div>}
    </main>
  );
}
