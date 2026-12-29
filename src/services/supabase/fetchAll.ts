/** Supabase plafonne chaque réponse à 1 000 lignes : on lit tout, par tranches. */
export async function fetchAll<R, E>(page: (from: number, to: number) => PromiseLike<{ data: R[] | null; error: E | null }>) {
  const rows: R[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error || !data) return { data: rows, error };
    rows.push(...data);
    if (data.length < 1000) return { data: rows, error: null };
  }
}
