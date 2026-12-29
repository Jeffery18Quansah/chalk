interface PlaceholderPageInterface {
  title: string;
}

/** Stands in for a screen until it is built. Delete once every screen is real. */
export default function PlaceholderPage({ title }: PlaceholderPageInterface) {
  return (
    <main className="mx-auto max-w-md px-5 pt-[calc(env(safe-area-inset-top)+24px)]">
      <h1 className="text-headline">{title}</h1>
      <p className="mt-2 text-sm text-ink-soft">This screen is not built yet.</p>
    </main>
  );
}
