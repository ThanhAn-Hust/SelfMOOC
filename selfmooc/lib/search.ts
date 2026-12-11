export function normalizeVietnamese(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function matchesVietnamese(text: string | null | undefined, query: string): boolean {
  if (!query.trim()) return true;
  if (!text) return false;
  return normalizeVietnamese(text).includes(normalizeVietnamese(query));
}
