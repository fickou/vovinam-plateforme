import { useEffect, useRef } from 'react';

/** Recopie les en-têtes sur les cellules : sur mobile, chaque ligne devient une carte lisible. */
export function useTableLabels<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const apply = () => root.querySelectorAll('table.data-table').forEach((table) => {
      const heads = Array.from(table.querySelectorAll('thead th'), (th) => th.textContent ?? '');
      table.querySelectorAll('tbody tr').forEach((row) =>
        Array.from(row.children).forEach((cell, i) => cell.setAttribute('data-label', heads[i] ?? '')));
    });
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, []);
  return ref;
}
