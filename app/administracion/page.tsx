import Link from 'next/link';
import { requireUser } from '../../lib/auth';
import { getDb } from '../../lib/db';

export default async function Administration() {
  const admin = await requireUser('administrador');
  const { rows: members } = await getDb().query<{ id: string; name: string; email: string }>(
    "SELECT id, name, email FROM users WHERE gym_id = $1 AND role = 'socio' ORDER BY name, id",
    [admin.gym_id],
  );

  return (
    <main className="workspace">
      <header className="topbar">
        <p className="brand">SGCS</p>
        <Link href="/panel">Volver al panel</Link>
      </header>
      <section className="card">
        <h1>Socios</h1>
        <p>{admin.gym_name}</p>
        <p><Link href="/administracion/suscripciones">Gestionar planes y suscripciones</Link></p>
        <p><Link href="/administracion/rutinas">Gestionar rutinas</Link></p>
        {members.length > 0 ? (
          <table>
            <thead><tr><th scope="col">Nombre</th><th scope="col">Correo</th></tr></thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id}><td>{member.name}</td><td>{member.email}</td></tr>
              ))}
            </tbody>
          </table>
        ) : <p>Todavía no hay socios registrados.</p>}
      </section>
    </main>
  );
}
