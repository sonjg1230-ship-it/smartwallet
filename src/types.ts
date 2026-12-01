export type ItemType = 'coupon' | 'membership';

export type CardColor = 'emerald' | 'indigo' | 'amber' | 'rose' | 'slate';

export type TabFilter = 'all' | 'coupon' | 'membership' | 'expiring';

export interface WalletItem {
  id: string;
  type: ItemType;
  brand: string;
  title: string;
  barcode: string;
  imageDataUrl?: string;
  expiry: string | null;
  color: CardColor;
  used: boolean;
}
