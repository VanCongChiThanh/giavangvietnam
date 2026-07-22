export interface PriceRow {
  label: string;
  mua: string;
  ban: string;
}

export interface ShopInfo {
  name: string;
  phone1: string;
  phone2: string;
  logoUrl: string;
}

export interface ShopData {
  slug: string;
  rows: PriceRow[];
  shopInfo: ShopInfo;
  isPublic: boolean;
  lastUpdate: number;
  ownerUid: string;
}

export function toArray<T>(val: unknown): T[] {
  if (!val) return [];
  if (Array.isArray(val)) return val as T[];
  return Object.values(val as Record<string, T>);
}

/** Convert Vietnamese text to URL-safe slug */
export function toSlug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Format price with spaces as thousand separators. Removes any typed dots or commas first. */
export function formatPrice(value: string): string {
  if (!value) return "";
  const isNumeric = /^[\d.,\s]+$/.test(value);
  if (isNumeric) {
    const rawDigits = value.replace(/[.,\s]/g, "");
    return rawDigits.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }
  return value;
}
