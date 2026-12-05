import Link from 'next/link';
import { requireUser } from '../../lib/auth';
import { listGymUsers, roleLabel } from '../../lib/users';

export default async function Administration({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  const admin = await requireUser('administrador');
  const [users, { estado }] = await Promise.all([listGymUsers(admin.gym_id), searchParams]);

  return (
    <main className="workspace">
      <header className="topbar">
        <p className="brand">SGCS</p>
        <Link href="/panel">Volver al panel</Link>
      </header>
      <section className="card">
        <h1>Usuarios</h1>
        <p>{admin.gym_name}</p>
        <nav className="form-actions admin-nav" aria-label="Administración">
          <Link href="/administracion/usuarios/nuevo">Crear usuario</Link>
          <Link href="/administracion/suscripciones">Planes y suscripciones</Link>
          <Link href="/administracion/rutinas">Rutinas</Link>
        </nav>
        {estado === 'creado' && <p role="status" className="notice">Usuario creado.</p>}
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th scope="col">Nombre</th><th scope="col">Correo</th><th scope="col">Rol</th><th scope="col">Estado</th></tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <th scope="row"><Link href={'/administracion/usuarios/' + user.id}>{user.name}</Link></th>
                  <td>{user.email}</td><td>{roleLabel(user.role)}</td><td>{user.is_active ? 'Activo' : 'Desactivado'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
