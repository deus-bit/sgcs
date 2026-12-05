import Link from 'next/link';
import { requireUser } from '../../lib/auth';
import { logout } from '../login/actions';

export default async function Panel() {
  const user = await requireUser();

  return (
    <main className="workspace">
      <header className="topbar">
        <p className="brand">SGCS</p>
        <form action={logout}>
          <button className="secondary" type="submit">Cerrar sesión</button>
        </form>
      </header>
      <section className="card">
        <h1>Hola, {user.name}</h1>
        <dl>
          <dt>Gimnasio</dt>
          <dd>{user.gym_name}</dd>
          <dt>Rol</dt>
          <dd>{user.role === 'administrador' ? 'Administrador' : 'Socio'}</dd>
        </dl>
        {user.role === 'administrador' && <Link href="/administracion">Ver socios</Link>}
      </section>
    </main>
  );
}
