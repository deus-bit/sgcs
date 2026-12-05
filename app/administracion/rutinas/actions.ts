'use server';

import { redirect } from 'next/navigation';
import { requireUser } from '../../../lib/auth';
import { isId } from '../../../lib/ids';
import { assignRoutine, createRoutine, type RoutineInput } from '../../../lib/routines';

const management = '/administracion/rutinas';
const invalidRoutine = management + '/nueva?estado=invalida';

function readText(value: FormDataEntryValue | null, max: number) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text && text.length <= max ? text : null;
}

function readNumber(value: FormDataEntryValue, min: number, max: number) {
  if (typeof value !== 'string' || !/^\d{1,3}$/.test(value)) return null;
  const number = Number(value);
  return number >= min && number <= max ? number : null;
}

export async function saveRoutine(form: FormData) {
  const admin = await requireUser('administrador');
  const name = readText(form.get('name'), 80);
  const titles = form.getAll('dayTitle');
  if (!name || titles.length < 1 || titles.length > 7) redirect(invalidRoutine);

  const days: RoutineInput = titles.map((value, index) => {
    const title = readText(value, 60);
    const names = form.getAll('exerciseName-' + index);
    const sets = form.getAll('sets-' + index);
    const reps = form.getAll('reps-' + index);
    const rests = form.getAll('rest-' + index);
    if (!title || names.length < 1 || names.length > 12 ||
        [sets, reps, rests].some((fields) => fields.length !== names.length)) {
      redirect(invalidRoutine);
    }
    const exercises = names.map((field, exerciseIndex) => {
      const exerciseName = readText(field, 80);
      const setCount = readNumber(sets[exerciseIndex], 1, 20);
      const repCount = readNumber(reps[exerciseIndex], 1, 100);
      const rest = readNumber(rests[exerciseIndex], 0, 900);
      if (!exerciseName || setCount === null || repCount === null || rest === null) {
        redirect(invalidRoutine);
      }
      return { name: exerciseName, sets: setCount, reps: repCount, rest_seconds: rest };
    });
    return { title, exercises };
  });

  const routine = await createRoutine(admin.gym_id, name, days);
  if (!routine) redirect(management + '/nueva?estado=duplicada');
  redirect(management + '/' + routine.id + '?estado=creada');
}

export async function saveAssignment(form: FormData) {
  const admin = await requireUser('administrador');
  const routineId = form.get('routineId');
  const memberId = form.get('memberId');
  if (!isId(routineId)) redirect(management);

  const saved = isId(memberId) && await assignRoutine(admin.gym_id, routineId, memberId, admin.id);
  redirect(management + '/' + routineId + '?estado=' + (saved ? 'asignada' : 'no-disponible'));
}
