export interface DataUnavailableProps {
  title: string;
  description: string;
}

/** Modo degradado (plan-cc 6): el BFF no responde y no hay datos que mostrar. */
export function DataUnavailable({ title, description }: DataUnavailableProps) {
  return (
    <div role="status" className="rounded-lg border border-border bg-surface-alt p-6">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted">{description}</p>
    </div>
  );
}
