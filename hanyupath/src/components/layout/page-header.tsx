export function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <header className="mb-8">
      <h1 className="text-3xl font-bold tracking-tight text-balance">{title}</h1>
      <p className="mt-2 max-w-prose text-muted-foreground">{description}</p>
    </header>
  );
}

/** Shown where content has not been written yet, instead of made-up data. */
export function EmptyState({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed px-6 py-10">
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 max-w-prose text-muted-foreground">{children}</p>
    </div>
  );
}
