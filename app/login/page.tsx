import { redirect } from 'next/navigation';
import { getSessionUser } from '../../lib/auth';
import { login } from './actions';

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await getSessionUser()) redirect('/panel');
  const { error } = await searchParams;

  return (
    <main className="login">
      <section className="card" aria-labelledby="login-title">
        <p className="brand">SGCS</p>
        <h1 id="login-title">Iniciar sesión</h1>
        <form action={login} className="login-form">
          {error === 'credenciales' && (
            <p role="alert" className="error">El correo o la contraseña son incorrectos.</p>
          )}
          <label>
            Correo electrónico
            <input name="email" type="email" autoComplete="username" maxLength={254} required />
          </label>
          <label>
            Contraseña
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={256}
              required
            />
          </label>
          <button type="submit">Entrar</button>
        </form>
      </section>
    </main>
  );
}
