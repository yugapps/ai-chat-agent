import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Console sign in',
  robots: { index: false, follow: false },
};

export default async function ConsoleLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="login-page">
      <form className="login-card" method="post" action="/api/console-login">
        <div className="brand" style={{ marginBottom: '1.4rem' }}>
          <span className="brand-mark" aria-hidden="true">
            GI
          </span>
          <span>
            Good Influence <span style={{ color: 'var(--coral)' }}>AI</span>
          </span>
        </div>

        <h1>Console sign in</h1>
        <p className="login-lede">This area holds client leads and conversation transcripts.</p>

        {error === '1' && (
          <p className="login-error" role="alert">
            That password did not match. Try again.
          </p>
        )}

        <div className="field">
          <label className="sr-only" htmlFor="password">
            Console password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Console password"
            required
            autoFocus
          />
        </div>

        <button className="btn btn-primary btn-lg" type="submit" style={{ width: '100%' }}>
          Sign in
        </button>
      </form>
    </main>
  );
}
