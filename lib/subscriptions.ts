import 'server-only';
import { getDb } from './db';

type Plan = { id: string; name: string; duration_days: number; price: string };
type PeriodKind = 'assignment' | 'renewal';

export type SubscriptionPeriod = {
  id: string;
  starts_on: string;
  ends_on: string;
  kind: PeriodKind;
  plan_name: string;
  status: 'Programada' | 'Vigente' | 'Vencida';
};

const timeZone = process.env.SGCS_TIME_ZONE ?? 'America/La_Paz';
const money = new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'BOB' });
const date = new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeZone: 'UTC' });

export function formatPrice(price: string) {
  return money.format(Number(price));
}

export function formatDate(value: string) {
  return date.format(new Date(value + 'T00:00:00Z'));
}

export function isId(value: unknown): value is string {
  return typeof value === 'string' && /^[1-9]\d{0,18}$/.test(value)
    && BigInt(value) <= BigInt('9223372036854775807');
}

export async function listPlans(gymId: string) {
  const { rows } = await getDb().query<Plan>(
    'SELECT id, name, duration_days, price FROM plans WHERE gym_id = $1 ORDER BY name, id',
    [gymId],
  );
  return rows;
}

export async function listPeriods(gymId: string, memberId: string) {
  const { rows } = await getDb().query<SubscriptionPeriod>(
    `SELECT s.id, to_char(s.starts_on, 'YYYY-MM-DD') AS starts_on,
            to_char(s.ends_on, 'YYYY-MM-DD') AS ends_on, s.kind, p.name AS plan_name,
            CASE WHEN s.starts_on > clock.today THEN 'Programada'
                 WHEN s.ends_on < clock.today THEN 'Vencida'
                 ELSE 'Vigente' END AS status
       FROM subscriptions s
       JOIN plans p ON p.gym_id = s.gym_id AND p.id = s.plan_id
       CROSS JOIN (SELECT (statement_timestamp() AT TIME ZONE $3)::date AS today) clock
      WHERE s.gym_id = $1 AND s.member_id = $2
      ORDER BY s.starts_on DESC`,
    [gymId, memberId, timeZone],
  );
  return rows;
}

type RecordPeriodInput = {
  gymId: string;
  memberId: string;
  adminId: string;
  expectedPeriodId: string | null;
} & ({ kind: 'assignment'; planId: string } | { kind: 'renewal' });

export async function recordPeriod(input: RecordPeriodInput) {
  const { gymId, memberId, adminId, expectedPeriodId, kind } = input;
  const client = await getDb().connect();
  let committed = false;
  try {
    await client.query('BEGIN');
    // Serializa las asignaciones y renovaciones de este socio.
    const member = await client.query(
      "SELECT id FROM users WHERE gym_id = $1 AND id = $2 AND role = 'socio' FOR UPDATE",
      [gymId, memberId],
    );
    if (!member.rowCount) return 'no-disponible';

    const { rows: [latest] } = await client.query<{
      id: string; plan_id: string; unexpired: boolean;
    }>(
      `SELECT id, plan_id, ends_on >= (statement_timestamp() AT TIME ZONE $3)::date AS unexpired
         FROM subscriptions
        WHERE gym_id = $1 AND member_id = $2
        ORDER BY starts_on DESC LIMIT 1`,
      [gymId, memberId, timeZone],
    );
    if ((latest?.id ?? null) !== expectedPeriodId) return 'actualizado';

    const planId = input.kind === 'renewal' ? latest?.plan_id : input.planId;
    if (!planId) return 'no-disponible';
    if (kind === 'assignment' && latest?.unexpired) return 'asignacion-activa';

    const inserted = await client.query(
      `INSERT INTO subscriptions (gym_id, member_id, plan_id, registered_by, starts_on, ends_on, kind)
       SELECT p.gym_id, $2, p.id, $3, period.start_on, period.start_on + p.duration_days - 1, $4
         FROM plans p
         LEFT JOIN subscriptions previous ON previous.gym_id = p.gym_id
                                         AND previous.member_id = $2 AND previous.id = $5
        CROSS JOIN LATERAL (SELECT GREATEST(previous.ends_on + 1,
                    (statement_timestamp() AT TIME ZONE $6)::date) AS start_on) period
        WHERE p.gym_id = $1 AND p.id = $7`,
      [gymId, memberId, adminId, kind, latest?.id ?? null, timeZone, planId],
    );
    if (!inserted.rowCount) return 'no-disponible';
    await client.query('COMMIT');
    committed = true;
    return kind === 'assignment' ? 'asignado' : 'renovado';
  } finally {
    try {
      if (!committed) await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  }
}
