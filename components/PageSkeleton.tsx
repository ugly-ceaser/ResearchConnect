// Placeholder shown by loading.tsx while a signed-in page is fetched. Same
// container, card shapes and spacing as the real pages, so nothing jumps when
// the content arrives. The header and tab bar stay in place (they live in the
// layout), so only the page body is replaced.
type Variant = 'cards' | 'list' | 'detail';

const Card = ({ className = '', children }: { className?: string; children: React.ReactNode }) => (
  <div className={`rounded-card border-2 border-ink/15 bg-white p-6 ${className}`}>{children}</div>
);

export function PageSkeleton({ variant = 'cards', label = 'Loading page' }: { variant?: Variant; label?: string }) {
  return (
    <main className="dot-grid min-h-screen" aria-busy>
      <div role="status" className="sr-only">{label}…</div>
      <div aria-hidden className="mx-auto max-w-[1284px] px-4 pb-32 pt-8 md:px-6 md:pt-12">
        {variant === 'detail' ? (
          <>
            <div className="skel h-5 w-44" />
            <div className="mt-6 flex items-center gap-4">
              <div className="skel h-16 w-16 !rounded-full md:h-20 md:w-20" />
              <div className="flex-1"><div className="skel h-11 w-[min(520px,80%)]" /><div className="skel mt-3 h-5 w-64" /></div>
            </div>
            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_400px]">
              <Card><div className="skel h-7 w-48" /><div className="skel mt-5 h-12 w-full" /><div className="skel mt-3 h-12 w-full" /><div className="skel mt-3 h-12 w-4/5" /></Card>
              <Card><div className="skel h-7 w-40" /><div className="skel mt-5 h-4 w-20" /><div className="skel mt-2 h-6 w-48" /><div className="skel mt-5 h-4 w-24" /><div className="skel mt-2 h-6 w-56" /></Card>
            </div>
            <Card className="mt-8"><div className="skel h-8 w-52" /><div className="skel mt-4 h-5 w-[min(560px,90%)]" /><div className="mt-6 flex gap-3"><div className="skel h-[52px] w-32" /><div className="skel h-[52px] w-48" /></div></Card>
          </>
        ) : (
          <>
            <div className="skel h-8 w-32 !rounded-full" />
            <div className="skel mt-4 h-14 w-[min(420px,85%)]" />
            <div className="skel mt-4 h-5 w-[min(460px,90%)]" />
            <div className="skel mt-8 h-[58px] w-[min(560px,100%)] !rounded-full" />
            {variant === 'list' ? (
              <Card className="mt-8 !p-0">
                <div className="h-12 border-b-2 border-ink/10" />
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-4 border-b-2 border-ink/5 px-6 py-5 last:border-0">
                    <div className="skel h-11 w-11 !rounded-full" />
                    <div className="flex-1"><div className="skel h-5 w-40" /><div className="skel mt-2 h-4 w-28" /></div>
                    <div className="skel hidden h-5 w-48 md:block" />
                    <div className="skel h-8 w-24 !rounded-full" />
                  </div>
                ))}
              </Card>
            ) : (
              <div className="mt-8 grid gap-6 md:grid-cols-2">
                {[0, 1, 2, 3].map((i) => (
                  <Card key={i}>
                    <div className="flex justify-between"><div className="skel h-8 w-28 !rounded-full" /><div className="skel h-5 w-20" /></div>
                    <div className="skel mt-5 h-7 w-4/5" />
                    <div className="skel mt-3 h-4 w-3/5" />
                    <div className="skel mt-6 h-4 w-full !rounded-full" />
                    <div className="mt-6 flex justify-between"><div className="skel h-10 w-32" /><div className="skel h-6 w-28" /></div>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
