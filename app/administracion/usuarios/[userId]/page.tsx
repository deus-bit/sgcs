import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '../../../../lib/auth';
import { isId } from '../../../../lib/ids';
import { getGymUser, roleLabel } from '../../../../lib/users';
import { changeUserAccess, resetUserPassword, saveUser } from '../actions';
import ProfileFields from '../profile-fields';

const notices = {
  guardado: 'Datos actualizados.',
  activado: 'Acceso reactivado.',
  desactivado: 'Acceso desactivado. Las sesiones de esta cuenta se cerraron.',
  'clave-actualizada': 'Contraseña cambiada. Las sesiones de esta cuenta se cerraron.',
  'datos-invalidos': 'Revisá los datos ingresados.',
  'clave-invalida': 'Ingresá una contraseña de al menos 8 caracteres.',
  'correo-duplicado': 'Ese correo ya está en uso.',
  'cuenta-propia': 'Tu cuenta conserva el rol de administrador y el acceso activo.',
  'no-disponible': 'La cuenta solicitada no está disponible.',
};
const successes = ['guardado', 'activado', 'desactivado', 'clave-actualizada'];

export default async function EditUser({
  params, searchParams,
}: {
  params: Promise<{ userId: string }>;
  searchParams: Promise<{ estado?: string }>;
}) {
  const admin = await requireUser('administrador');
  const { userId } = await params;
  if (!isId(userId)) notFound();
  const [user, { estado }] = await Promise.all([getGymUser(admin.gym_id, userId), searchParams]);
  if (!user) notFound();
  const ownAccount = admin.id === user.id;
  const notice = estado && Object.hasOwn(notices, estado)
    ? notices[estado as keyof typeof notices] : undefined;
  const saved = estado !== undefined && successes.includes(estado);

  return (
    <main className="workspace">
      <header className="topbar">
        <p className="brand">SGCS</p>
        <Link href="/administracion">Volver a usuarios</Link>
      </header>
      <h1>{user.name}</h1>
      <p>{roleLabel(user.role)} · {user.is_active ? 'Cuenta activa' : 'Cuenta desactivada'}</p>
      {notice && <p role={saved ? 'status' : 'alert'} className={saved ? 'notice' : 'error'}>{notice}</p>}
      <div className="section-stack">
        <section className="card">
          <h2>Datos del usuario</h2>
          <form action={saveUser} className="login-form account-form">
            <input name="userId" type="hidden" value={user.id} />
            <ProfileFields profile={user} fixedRole={ownAccount} />
            <button type="submit">Guardar cambios</button>
          </form>
        </section>
        <section className="card">
          <h2>Restablecer contraseña</h2>
          <p>Al cambiarla se cierran las sesiones de esta cuenta.</p>
          <form action={resetUserPassword} className="login-form account-form">
            <input name="userId" type="hidden" value={user.id} />
            <label>
              Nueva contraseña
              <input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={256} required />
            </label>
            <button type="submit">Cambiar contraseña</button>
          </form>
        </section>
        {!ownAccount && (
          <section className="card">
            <h2>Acceso al sistema</h2>
            {user.is_active && <p>Desactivar cierra las sesiones y conserva las suscripciones y el historial.</p>}
            <form action={changeUserAccess}>
              <input name="userId" type="hidden" value={user.id} />
              <input name="status" type="hidden" value={user.is_active ? 'inactive' : 'active'} />
              <button type="submit" className="secondary">{user.is_active ? 'Desactivar cuenta' : 'Reactivar cuenta'}</button>
            </form>
          </section>
        )}
      </div>
    </main>
  );
}
