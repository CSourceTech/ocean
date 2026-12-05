/** Read a bounded contact pool in pages smaller than the Data API's row ceiling. */
export async function readContactPages<T>(read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>, maximum = 50000): Promise<{ data: T[]; error: unknown }> {
  const data: T[] = [];
  const size = 500;
  for (let from = 0; from < maximum; from += size) {
    const page = await read(from, Math.min(from + size, maximum) - 1);
    if (page.error) return { data, error: page.error };
    const rows = page.data ?? [];
    data.push(...rows);
    if (rows.length < size) break;
  }
  return { data, error: null };
}