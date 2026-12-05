import Link from 'next/link';
import { requireUser } from '../../../lib/auth';
import { getDb } from '../../../lib/db';
import { formatPrice, listPlans } from '../../../lib/subscriptions';
import { createPlan } from './actions';

const notices = {
  creado: 'Plan creado.',
  'plan-duplicado': 'Ya existe un plan con ese nombre.',
  'datos-invalidos': 'Revisá el nombre, la duración y el precio.',
};

export default async function Subscriptions({
  searchParams,
}: {
  searchParams: Promise<{ resultado?: string }>;
}) {
  const admin = await requireUser('administrador');
  const [{ rows: members }, plans, { resultado }] = await Promise.all([
    getDb().query<{ id: string; name: string; email: string }>(
      "SELECT id, name, email FROM users WHERE gym_id = $1 AND role = 'socio' ORDER BY name, id",
      [admin.gym_id],
    ),
    listPlans(admin.gym_id),
    searchParams,
  ]);
  const notice = resultado && Object.hasOwn(notices, resultado)
    ? notices[resultado as keyof typeof notices] : undefined;

  return (
    <main className="workspace">
      <header className="topbar">
        <p className="brand">SGCS</p>
        <Link href="/administracion">Volver a administración</Link>
      </header>
      <h1>Planes y suscripciones</h1>
      <div className="section-stack">
        <section className="card">
          <h2>Planes de {admin.gym_name}</h2>
          {plans.length ? (
            <table>
              <thead>
                <tr><th scope="col">Plan</th><th scope="col">Duración</th><th scope="col">Precio</th></tr>
              </thead>
              <tbody>
                {plans.map((plan) => (
                  <tr key={plan.id}>
                    <td>{plan.name}</td><td>{plan.duration_days} días</td><td>{formatPrice(plan.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p>Todavía no hay planes.</p>}
          <form action={createPlan} className="field-grid">
            <h3>Crear plan</h3>
            {notice && <p role="status" className={resultado === 'creado' ? 'notice' : 'error'}>{notice}</p>}
            <label>
              Nombre
              <input name="name" required maxLength={80} />
            </label>
            <label>
              Duración en días
              <input name="duration" type="number" min={1} max={730} required />
            </label>
            <label>
              Precio (Bs)
              <input name="price" type="number" min="0" max="9999999.99" step="0.01" required />
            </label>
            <button type="submit">Crear plan</button>
          </form>
        </section>
        <section className="card">
          <h2>Suscripciones de socios</h2>
          {members.length ? (
            <ul className="member-list">
              {members.map((member) => (
                <li key={member.id}>
                  <Link href={'/administracion/suscripciones/' + member.id}>{member.name}</Link>
                  <span>{member.email}</span>
                </li>
              ))}
            </ul>
          ) : <p>Todavía no hay socios registrados.</p>}
        </section>
      </div>
    </main>
  );
}
