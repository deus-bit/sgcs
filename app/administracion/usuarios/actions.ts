'use server';

import { redirect } from 'next/navigation';
import { requireUser, type Role } from '../../../lib/auth';
import { isId } from '../../../lib/ids';
import { hashPassword } from '../../../lib/password.mjs';
import { createGymUser, replaceGymUserPassword, setGymUserActive, updateGymUser } from '../../../lib/users';

const path = '/administracion/usuarios';

function readProfile(form: FormData): { name: string; email: string; role: Role } | null {
  const name = form.get('name');
  const email = form.get('email');
  const role = form.get('role');
  if (typeof name !== 'string' || typeof email !== 'string' ||
      (role !== 'administrador' && role !== 'socio')) return null;

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedName || normalizedName.length > 100 || normalizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) return null;
  return { name: normalizedName, email: normalizedEmail, role };
}

function readPassword(form: FormData) {
  const password = form.get('password');
  return typeof password === 'string' && password.length >= 8 &&
    password.length <= 256 && password.trim() ? password : null;
}

function readId(form: FormData) {
  const userId = form.get('userId');
  if (!isId(userId)) redirect('/administracion');
  return userId;
}

export async function createUser(form: FormData) {
  const admin = await requireUser('administrador');
  const profile = readProfile(form);
  const password = readPassword(form);
  if (!profile || !password) redirect(path + '/nuevo?estado=datos-invalidos');

  const result = await createGymUser(admin, profile, await hashPassword(password));
  if (result === 'sin-permiso') redirect('/panel');
  if (result === 'guardado') redirect('/administracion?estado=creado');
  redirect(path + '/nuevo?estado=' + result);
}

export async function saveUser(form: FormData) {
  const admin = await requireUser('administrador');
  const userId = readId(form);
  const destination = path + '/' + userId + '?estado=';
  const profile = readProfile(form);
  if (!profile) redirect(destination + 'datos-invalidos');

  const result = await updateGymUser(admin, userId, profile);
  if (result === 'sin-permiso') redirect('/panel');
  redirect(destination + result);
}

export async function changeUserAccess(form: FormData) {
  const admin = await requireUser('administrador');
  const userId = readId(form);
  const destination = path + '/' + userId + '?estado=';
  const status = form.get('status');
  if (status !== 'active' && status !== 'inactive') redirect(destination + 'datos-invalidos');

  const result = await setGymUserActive(admin, userId, status === 'active');
  if (result === 'sin-permiso') redirect('/panel');
  const success = status === 'active' ? 'activado' : 'desactivado';
  redirect(destination + (result === 'guardado' ? success : result));
}

export async function resetUserPassword(form: FormData) {
  const admin = await requireUser('administrador');
  const userId = readId(form);
  const destination = path + '/' + userId + '?estado=';
  const password = readPassword(form);
  if (!password) redirect(destination + 'clave-invalida');

  const result = await replaceGymUserPassword(admin, userId, await hashPassword(password));
  if (result === 'sin-permiso') redirect('/panel');
  if (result === 'guardado' && userId === admin.id) redirect('/login');
  redirect(destination + (result === 'guardado' ? 'clave-actualizada' : result));
}
