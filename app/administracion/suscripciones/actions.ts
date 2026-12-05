'use server';

import { redirect } from 'next/navigation';
import { requireUser } from '../../../lib/auth';
import { getDb } from '../../../lib/db';
import { isId } from '../../../lib/ids';
import { recordPeriod } from '../../../lib/subscriptions';

const management = '/administracion/suscripciones';

export async function createPlan(formData: FormData) {
  const admin = await requireUser('administrador');
  const name = formData.get('name');
  const days = formData.get('duration');
  const price = formData.get('price');
  const normalizedName = typeof name === 'string' ? name.trim() : '';

  if (!normalizedName || normalizedName.length > 80 ||
      typeof days !== 'string' || !/^\d{1,3}$/.test(days) || Number(days) < 1 || Number(days) > 730 ||
      typeof price !== 'string' || !/^\d{1,7}([.,]\d{1,2})?$/.test(price)) {
    redirect(management + '?resultado=datos-invalidos');
  }
  const { rowCount } = await getDb().query(
    'INSERT INTO plans (gym_id, name, duration_days, price) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING',
    [admin.gym_id, normalizedName, Number(days), price.replace(',', '.')],
  );
  redirect(management + (rowCount ? '?resultado=creado' : '?resultado=plan-duplicado'));
}

export async function savePeriod(formData: FormData) {
  const admin = await requireUser('administrador');
  const memberId = formData.get('memberId');
  const previousId = formData.get('previousId');
  const kind = formData.get('kind');
  const planId = formData.get('planId');

  if (!isId(memberId)) redirect(management);
  const destination = management + '/' + memberId + '?resultado=';
  if (previousId !== '' && !isId(previousId)) redirect(destination + 'no-disponible');
  const input = {
    gymId: admin.gym_id,
    adminId: admin.id,
    memberId,
    expectedPeriodId: previousId || null,
  };
  if (kind === 'assignment' && isId(planId)) {
    redirect(destination + await recordPeriod({ ...input, kind, planId }));
  }
  if (kind === 'renewal' && input.expectedPeriodId) {
    redirect(destination + await recordPeriod({ ...input, kind }));
  }
  redirect(destination + 'no-disponible');
}
