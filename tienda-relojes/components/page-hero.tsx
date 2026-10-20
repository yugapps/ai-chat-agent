import Link from "next/link";

export function PageHero({
  eyebrow,
  title,
  lede,
  breadcrumb,
}: {
  eyebrow: string;
  title: string;
  lede?: string;
  breadcrumb?: { href: string; label: string }[];
}) {
  return (
    <section className="border-b border-brass/12 bg-ink-2">
      <div className="mx-auto max-w-[1400px] px-5 py-14 lg:px-8 lg:py-20">
        {breadcrumb && (
          <nav aria-label="Migas de pan" className="mb-7">
            <ol className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted">
              <li>
                <Link href="/" className="transition-colors hover:text-brass">
                  Inicio
                </Link>
              </li>
              {breadcrumb.map((b) => (
                <li key={b.href} className="flex items-center gap-2">
                  <span className="text-brass-soft">/</span>
                  <Link href={b.href} className="transition-colors hover:text-brass">
                    {b.label}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-5 max-w-4xl font-display text-[clamp(2.2rem,1.4rem+3vw,4rem)] leading-[1.03] text-bone">
          {title}
        </h1>
        {lede && <p className="lede mt-6">{lede}</p>}
      </div>
    </section>
  );
}
