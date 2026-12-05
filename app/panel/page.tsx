import Link from 'next/link';
import { requireUser } from '../../lib/auth';
import { formatDate, listPeriods } from '../../lib/subscriptions';
import { logout } from '../login/actions';

export default async function Panel() {
  const user = await requireUser();
  const periods = user.role === 'socio' ? await listPeriods(user.gym_id, user.id) : [];
  const latest = periods[0];
  const current = periods.find((period) => period.status === 'Vigente') ?? latest;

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
        {user.role === 'administrador' && <Link href="/administracion">Gestionar usuarios</Link>}
        {user.role === 'socio' && <Link href="/rutinas">Consultar mi rutina</Link>}
      </section>
      {user.role === 'socio' && (
        <section className="card membership">
          <h2>Mi suscripción</h2>
          {current ? (
            <dl>
              <dt>Plan</dt><dd>{current.plan_name}</dd>
              <dt>Estado</dt><dd>{current.status}</dd>
              <dt>Inicio</dt><dd><time dateTime={current.starts_on}>{formatDate(current.starts_on)}</time></dd>
              <dt>Vencimiento</dt><dd><time dateTime={current.ends_on}>{formatDate(current.ends_on)}</time></dd>
              {latest.id !== current.id && (
                <>
                  <dt>Renovaciones registradas hasta</dt>
                  <dd><time dateTime={latest.ends_on}>{formatDate(latest.ends_on)}</time></dd>
                </>
              )}
            </dl>
          ) : <p>Todavía no tenés una suscripción asignada.</p>}
        </section>
      )}
    </main>
  );
}
