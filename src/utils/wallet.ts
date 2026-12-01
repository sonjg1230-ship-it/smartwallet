import type { CardColor, WalletItem } from '../types';

export const STORAGE_KEY = 'smart_wallet_items_v1';

// 기준일로부터 N일 뒤 날짜(YYYY-MM-DD) 계산 유틸리티
export function getRelativeDate(daysFromNow: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date.toISOString().split('T')[0];
}

// 남은 일수(D-Day) 계산
export function getDaysRemaining(expiryDateStr: string | null): number | null {
  if (!expiryDateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDateStr);
  expiry.setHours(0, 0, 0, 0);
  const diffTime = expiry.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// 순차 정렬 알고리즘: 미사용 항목 중 만료일이 가장 임박한 쿠폰 우선, 그다음 일반 쿠폰, 그다음 멤버십
export function getSortedActiveItems(items: WalletItem[]): WalletItem[] {
  const active = items.filter((item) => !item.used);
  return [...active].sort((a, b) => {
    const daysA = getDaysRemaining(a.expiry);
    const daysB = getDaysRemaining(b.expiry);

    // 둘 다 유효기간이 있는 경우 (더 빨리 만료되는 순)
    if (daysA !== null && daysB !== null) return daysA - daysB;
    // 유효기간 있는 쿠폰을 상시 멤버십보다 먼저 순차 배치
    if (daysA !== null && daysB === null) return -1;
    if (daysA === null && daysB !== null) return 1;
    return 0;
  });
}

// 컬러 매핑 유틸리티
export function getColorClasses(color: CardColor) {
  const map: Record<CardColor, { bg: string; soft: string; border: string }> = {
    emerald: { bg: 'bg-emerald-500', soft: 'bg-emerald-50 text-emerald-700', border: 'border-emerald-200' },
    indigo: { bg: 'bg-indigo-500', soft: 'bg-indigo-50 text-indigo-700', border: 'border-indigo-200' },
    amber: { bg: 'bg-amber-500', soft: 'bg-amber-50 text-amber-700', border: 'border-amber-200' },
    rose: { bg: 'bg-rose-500', soft: 'bg-rose-50 text-rose-700', border: 'border-rose-200' },
    slate: { bg: 'bg-slate-800', soft: 'bg-slate-100 text-slate-700', border: 'border-slate-300' },
  };
  return map[color] || map.emerald;
}

// 바코드 번호 4자리씩 띄어쓰기
export function formatBarcodeText(code: string): string {
  return code.replace(/(.{4})/g, '$1 ').trim();
}
