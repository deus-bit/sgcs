import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '../../../../lib/auth';
import { getDb } from '../../../../lib/db';
import { isId } from '../../../../lib/ids';
import { getRoutine, listRoutineDays } from '../../../../lib/routines';
import RoutineSchedule from '../../../rutinas/routine-schedule';
import { saveAssignment } from '../actions';

export default async function RoutineDetails({
  params,
  searchParams,
}: {
  params: Promise<{ routineId: string }>;
  searchParams: Promise<{ estado?: string }>;
}) {
  const admin = await requireUser('administrador');
  const { routineId } = await params;
  if (!isId(routineId)) notFound();
  const routine = await getRoutine(admin.gym_id, routineId);
  if (!routine) notFound();

  const [days, { rows: members }, { estado }] = await Promise.all([
    listRoutineDays(admin.gym_id, routine.id),
    getDb().query<{ id: string; name: string; email: string; is_active: boolean; routine_id: string | null }>(
      `SELECT u.id, u.name, u.email, u.is_active, a.routine_id
         FROM users u
         LEFT JOIN routine_assignments a ON a.gym_id = u.gym_id AND a.member_id = u.id
        WHERE u.gym_id = $1 AND u.role = 'socio' ORDER BY u.name, u.id`,
      [admin.gym_id],
    ),
    searchParams,
  ]);
  const assigned = members.filter((member) => member.routine_id === routine.id);
  const available = members.filter((member) => member.is_active);

  return (
    <main className="workspace">
      <header className="topbar">
        <p className="brand">SGCS</p>
        <Link href="/administracion/rutinas">Volver a rutinas</Link>
      </header>
      <h1>{routine.name}</h1>
      <div className="section-stack">
        <section className="card">
          <h2>Asignar a un socio</h2>
          {estado === 'creada' && <p role="status" className="notice">Rutina creada.</p>}
          {estado === 'asignada' && <p role="status" className="notice">Rutina asignada.</p>}
          {estado === 'no-disponible' && <p role="alert" className="error">El socio seleccionado no está disponible.</p>}
          {available.length ? (
            <form action={saveAssignment} className="login-form subscription-form">
              <input name="routineId" type="hidden" value={routine.id} />
              <label>
                Socio
                <select name="memberId" defaultValue="" required>
                  <option value="" disabled>Elegí un socio</option>
                  {available.map((member) => (
                    <option key={member.id} value={member.id}>{member.name} · {member.email}</option>
                  ))}
                </select>
              </label>
              <p>Si el socio ya tiene una rutina, esta pasa a ser su rutina actual.</p>
              <button type="submit">Asignar rutina</button>
            </form>
          ) : <p>No hay socios con una cuenta activa.</p>}
          {assigned.length > 0 && (
            <>
              <h3>Socios con esta rutina</h3>
              <ul>{assigned.map((member) => <li key={member.id}>{member.name}</li>)}</ul>
            </>
          )}
        </section>
        <RoutineSchedule days={days} />
      </div>
    </main>
  );
}
