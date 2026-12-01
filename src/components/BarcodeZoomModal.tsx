import { CheckCircle2 } from 'lucide-react';
import type { WalletItem } from '../types';
import { formatBarcodeText } from '../utils/wallet';
import { BarcodeSvg } from './BarcodeSvg';

interface BarcodeZoomModalProps {
  item: WalletItem | null;
  onClose: () => void;
  onMarkUsed: (id: string) => void;
}

export function BarcodeZoomModal({ item, onClose, onMarkUsed }: BarcodeZoomModalProps) {
  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-sm rounded-3xl p-6 text-center shadow-2xl max-h-[90dvh] overflow-y-auto no-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-brand-100 text-brand-700 mb-2">
          {item.type === 'coupon' ? '🎟️ 모바일 쿠폰' : '💳 멤버십 적립'}
        </span>
        <h3 className="text-sm font-semibold text-slate-500">{item.brand}</h3>
        <h2 className="text-xl font-extrabold text-slate-900 mb-5">{item.title}</h2>

        {/* 고대비 이미지 / 바코드 영역 */}
        <div className="bg-white p-3.5 rounded-2xl border-2 border-slate-100 flex flex-col items-center justify-center mb-4 gap-3">
          {item.imageDataUrl && (
            <img
              src={item.imageDataUrl}
              alt={`${item.brand} ${item.title}`}
              className="w-full max-h-72 object-contain rounded-xl bg-white"
            />
          )}
          {item.barcode && (
            <div className="w-full flex flex-col items-center">
              <BarcodeSvg code={item.barcode} height={90} className="w-full max-h-32" />
              <p className="text-base font-mono font-bold tracking-widest text-slate-800 mt-2">
                {formatBarcodeText(item.barcode)}
              </p>
            </div>
          )}
        </div>

        <p className="text-xs text-slate-400 mb-5">화면 밝기를 최대로 높이면 스캔이 더 잘 됩니다.</p>

        <div className={item.type === 'coupon' ? 'grid grid-cols-2 gap-2.5' : 'grid grid-cols-1'}>
          <button
            type="button"
            onClick={onClose}
            className="py-3.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm active:bg-slate-200 transition"
          >
            닫기
          </button>
          {item.type === 'coupon' && (
            <button
              type="button"
              onClick={() => onMarkUsed(item.id)}
              className="py-3.5 rounded-xl bg-brand-600 text-white font-bold text-sm active:bg-brand-700 transition flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              사용 완료
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
