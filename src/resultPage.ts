const pageSize = 20;

export function getResultPage<T>(results: readonly T[], pages: number) {
  const visible = results.slice(0, pages * pageSize);
  return { visible, total: results.length, hasMore: visible.length < results.length };
}
