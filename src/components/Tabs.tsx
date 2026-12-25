export function Tabs<T extends string>({ items, value, onChange }: { items: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="tablist" className="flex w-fit max-w-full overflow-x-auto border-b border-line print:hidden">
      {items.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={t.id === value} onClick={() => onChange(t.id)}
          className={`-mb-px min-w-32 border-b-2 px-6 py-3 text-sm ${t.id === value ? 'border-brand font-semibold text-ink' : 'border-transparent text-ink-muted'}`}>{t.label}</button>
      ))}
    </div>
  );
}
