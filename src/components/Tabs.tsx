export function Tabs<T extends string>({ items, value, onChange }: { items: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="tablist" className="flex w-fit max-w-full max-sm:w-full overflow-x-auto border-b border-line print:hidden">
      {items.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={t.id === value} onClick={() => onChange(t.id)}
          className={`-mb-px border-b-2 px-4 py-3 max-sm:flex-1 sm:min-w-32 sm:px-6 text-sm ${t.id === value ? 'border-brand font-semibold text-ink' : 'border-transparent text-ink-muted'}`}>{t.label}</button>
      ))}
    </div>
  );
}
