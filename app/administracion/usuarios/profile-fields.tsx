import type { Role } from '../../../lib/auth';

export default function ProfileFields({
  profile, fixedRole = false,
}: {
  profile?: { name: string; email: string; role: Role };
  fixedRole?: boolean;
}) {
  return (
    <>
      <label>
        Nombre completo
        <input name="name" autoComplete="off" maxLength={100} required defaultValue={profile?.name} />
      </label>
      <label>
        Correo electrónico
        <input name="email" type="email" autoComplete="off" maxLength={254} required defaultValue={profile?.email} />
      </label>
      {fixedRole ? (
        <input name="role" type="hidden" value="administrador" />
      ) : (
        <label>
          Rol
          <select name="role" defaultValue={profile?.role ?? 'socio'}>
            <option value="socio">Socio</option>
            <option value="administrador">Administrador</option>
          </select>
        </label>
      )}
    </>
  );
}
