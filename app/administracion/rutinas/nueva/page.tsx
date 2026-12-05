import Link from 'next/link';
import { requireUser } from '../../../../lib/auth';
import RoutineForm from './routine-form';

export default async function NewRoutine({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  await requireUser('administrador');
  const { estado } = await searchParams;

  return (
    <main className="workspace">
      <header className="topbar">
        <p className="brand">SGCS</p>
        <Link href="/administracion/rutinas">Volver a rutinas</Link>
      </header>
      <section className="card">
        <h1>Nueva rutina</h1>
        {estado === 'duplicada' && <p role="alert" className="error">Ya existe una rutina con ese nombre.</p>}
        {estado === 'invalida' && <p role="alert" className="error">Revisá los datos de los días y ejercicios.</p>}
        <RoutineForm />
      </section>
    </main>
  );
}
