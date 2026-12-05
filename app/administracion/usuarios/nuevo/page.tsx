import Link from 'next/link';
import { requireUser } from '../../../../lib/auth';
import { createUser } from '../actions';
import ProfileFields from '../profile-fields';

export default async function NewUser({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  const admin = await requireUser('administrador');
  const { estado } = await searchParams;

  return (
    <main className="workspace">
      <header className="topbar">
        <p className="brand">SGCS</p>
        <Link href="/administracion">Volver a usuarios</Link>
      </header>
      <section className="card">
        <h1>Nuevo usuario</h1>
        <p>{admin.gym_name}</p>
        {estado === 'datos-invalidos' && <p role="alert" className="error">Revisá el nombre, el correo y la contraseña.</p>}
        {estado === 'correo-duplicado' && <p role="alert" className="error">Ese correo ya está en uso.</p>}
        <form action={createUser} className="login-form account-form">
          <ProfileFields />
          <label>
            Contraseña inicial
            <input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={256}
              required aria-describedby="password-info" />
          </label>
          <p id="password-info">Usá al menos 8 caracteres.</p>
          <button type="submit">Crear usuario</button>
        </form>
      </section>
    </main>
  );
}
