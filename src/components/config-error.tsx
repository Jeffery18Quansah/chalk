interface ConfigErrorInterface {
  message: string;
}

/** Full-screen notice when the Supabase keys are missing. */
export default function ConfigError({ message }: ConfigErrorInterface) {
  return (
    <main role="alert" className="mx-auto max-w-md px-5 pt-[calc(env(safe-area-inset-top)+48px)]">
      <h1 className="type-section">Setup needed</h1>
      <p className="mt-3 rounded-card bg-late-soft p-4 break-words text-late">{message}</p>
    </main>
  );
}
