import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '../../../../lib/auth';
import { getDb } from '../../../../lib/db';
import { isId } from '../../../../lib/ids';
import { formatDate, listPeriods, listPlans } from '../../../../lib/subscriptions';
import { savePeriod } from '../actions';

const notices = {
  asignado: 'Plan asignado.',
  renovado: 'Renovación registrada.',
  actualizado: 'La suscripción cambió. Revisá el historial e intentá de nuevo.',
  'asignacion-activa': 'Podés cambiar de plan cuando termine el último periodo.',
  'no-disponible': 'No se pudo registrar el periodo con los datos seleccionados.',
};

export default async function MemberSubscription({
  params,
  searchParams,
}: {
  params: Promise<{ memberId: string }>;
  searchParams: Promise<{ resultado?: string }>;
}) {
  const admin = await requireUser('administrador');
  const { memberId } = await params;
  if (!isId(memberId)) notFound();

  const { rows: [member] } = await getDb().query<{ name: string; email: string; is_active: boolean }>(
    "SELECT name, email, is_active FROM users WHERE gym_id = $1 AND id = $2 AND role = 'socio'",
    [admin.gym_id, memberId],
  );
  if (!member) notFound();

  const [plans, periods, { resultado }] = await Promise.all([
    listPlans(admin.gym_id), listPeriods(admin.gym_id, memberId), searchParams,
  ]);
  const latest = periods[0];
  const notice = resultado && Object.hasOwn(notices, resultado)
    ? notices[resultado as keyof typeof notices] : undefined;
  const saved = resultado === 'asignado' || resultado === 'renovado';

  return (
    <main className="workspace">
      <header className="topbar">
        <p className="brand">SGCS</p>
        <Link href="/administracion/suscripciones">Volver a planes y suscripciones</Link>
      </header>
      <section className="card">
        <h1>{member.name}</h1>
        <p>{member.email}</p>
        {!member.is_active && <p>Cuenta desactivada. El historial sigue disponible.</p>}
        {notice && <p role="status" className={saved ? 'notice' : 'error'}>{notice}</p>}
        {member.is_active && (!latest || latest.status === 'Vencida') && (
          plans.length ? (
            <form action={savePeriod} className="login-form subscription-form">
              <input type="hidden" name="memberId" value={memberId} />
              <input type="hidden" name="previousId" value={latest?.id ?? ''} />
              <input type="hidden" name="kind" value="assignment" />
              <label>
                Plan
                <select name="planId" required defaultValue="">
                  <option value="" disabled>Elegí un plan</option>
                  {plans.map((plan) => (
                    <option key={plan.id} value={plan.id}>{plan.name} · {plan.duration_days} días</option>
                  ))}
                </select>
              </label>
              <button type="submit">Asignar plan</button>
            </form>
          ) : <p>Creá un plan antes de asignar una suscripción.</p>
        )}
        {member.is_active && latest && (
          <form action={savePeriod} className="subscription-form">
            <input type="hidden" name="memberId" value={memberId} />
            <input type="hidden" name="previousId" value={latest.id} />
            <input type="hidden" name="kind" value="renewal" />
            <button type="submit">Renovar {latest.plan_name}</button>
          </form>
        )}
        <h2>Historial de periodos</h2>
        {periods.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">Plan</th><th scope="col">Movimiento</th>
                  <th scope="col">Inicio</th><th scope="col">Vence</th><th scope="col">Estado</th>
                </tr>
              </thead>
              <tbody>
                {periods.map((period) => (
                  <tr key={period.id}>
                    <td>{period.plan_name}</td>
                    <td>{period.kind === 'assignment' ? 'Asignación' : 'Renovación'}</td>
                    <td><time dateTime={period.starts_on}>{formatDate(period.starts_on)}</time></td>
                    <td><time dateTime={period.ends_on}>{formatDate(period.ends_on)}</time></td>
                    <td>{period.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p>El socio aún no tiene una suscripción.</p>}
      </section>
    </main>
  );
}
