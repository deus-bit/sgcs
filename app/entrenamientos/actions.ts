'use server';

import { redirect } from 'next/navigation';
import { requireUser } from '../../lib/auth';
import { isId } from '../../lib/ids';
import { recordWorkout, type LoggedSet } from '../../lib/workouts';

export async function saveWorkout(form: FormData) {
  const member = await requireUser('socio');
  const dayId = form.get('dayId');
  if (!isId(dayId)) redirect('/rutinas');

  const back = '/entrenamientos/' + dayId + '?estado=';
  const trainedOn = form.get('trainedOn');
  const revision = form.get('revision');
  const rows = form.getAll('exerciseId');
  const repetitions = form.getAll('reps');
  const weights = form.getAll('weight');
  if (typeof trainedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(trainedOn) ||
      typeof revision !== 'string' || !/^\d{1,10}$/.test(revision) || Number(revision) > 2147483647 ||
      rows.length > 480 || rows.length !== repetitions.length || rows.length !== weights.length) {
    redirect(back + 'invalido');
  }

  const positions = new Map<string, number>();
  const sets: LoggedSet[] = [];
  for (const [index, exerciseId] of rows.entries()) {
    const reps = repetitions[index];
    const weight = weights[index];
    if (reps === '' && weight === '') continue;
    if (!isId(exerciseId) || typeof reps !== 'string' || !/^\d{1,3}$/.test(reps) ||
        Number(reps) < 1 || Number(reps) > 100 || typeof weight !== 'string' ||
        (weight !== '' && !/^\d{1,3}([.,]\d{1,2})?$/.test(weight))) {
      redirect(back + 'invalido');
    }
    const position = (positions.get(exerciseId) ?? 0) + 1;
    if (position > 40) redirect(back + 'invalido');
    positions.set(exerciseId, position);
    sets.push({ exercise_id: exerciseId, position, reps: Number(reps), weight_kg: weight.replace(',', '.') || null });
  }
  if (sets.length === 0) redirect(back + 'sin-series');

  const result = await recordWorkout({
    gymId: member.gym_id, memberId: member.id, dayId, trainedOn, revision: Number(revision), sets,
  });
  if (result.error) redirect(back + result.error);
  redirect('/entrenamientos/historial/' + result.id + '?estado=guardado');
}
