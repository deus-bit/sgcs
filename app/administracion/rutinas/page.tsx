import Link from 'next/link';
import { requireUser } from '../../../lib/auth';
import { listRoutines } from '../../../lib/routines';

export default async function Routines() {
  const admin = await requireUser('administrador');
  const routines = await listRoutines(admin.gym_id);

  return (
    <main className="workspace">
      <header className="topbar">
        <p className="brand">SGCS</p>
        <Link href="/administracion">Volver a administración</Link>
      </header>
      <section className="card">
        <h1>Rutinas</h1>
        <p><Link href="/administracion/rutinas/nueva">Crear rutina</Link></p>
        {routines.length ? (
          <ul className="member-list">
            {routines.map((routine) => (
              <li key={routine.id}><Link href={'/administracion/rutinas/' + routine.id}>{routine.name}</Link></li>
            ))}
          </ul>
        ) : <p>Todavía no hay rutinas en este gimnasio.</p>}
      </section>
    </main>
  );
}
