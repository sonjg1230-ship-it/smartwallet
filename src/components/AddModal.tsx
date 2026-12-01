import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Trash2, X } from 'lucide-react';
import type { CardColor, ItemType, WalletItem } from '../types';
import { compressImageFile, detectBarcodeFromFile } from '../utils/image';
import { getRelativeDate } from '../utils/wallet';

export interface PendingImagePayload {
  dataUrl: string;
  detectedBarcode: string | null;
}

interface AddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (item: WalletItem) => void;
  initialImage?: PendingImagePayload | null;
}

const COLOR_OPTIONS: { value: CardColor; bgClass: string; ringClass: string }[] = [
  { value: 'emerald', bgClass: 'bg-emerald-500', ringClass: 'peer-checked:ring-emerald-500' },
  { value: 'indigo', bgClass: 'bg-indigo-500', ringClass: 'peer-checked:ring-indigo-500' },
  { value: 'amber', bgClass: 'bg-amber-500', ringClass: 'peer-checked:ring-amber-500' },
  { value: 'rose', bgClass: 'bg-rose-500', ringClass: 'peer-checked:ring-rose-500' },
  { value: 'slate', bgClass: 'bg-slate-800', ringClass: 'peer-checked:ring-slate-800' },
];

export function AddModal({ isOpen, onClose, onAdd, initialImage }: AddModalProps) {
  const [type, setType] = useState<ItemType>('coupon');
  const [brand, setBrand] = useState('');
  const [title, setTitle] = useState('');
  const [barcode, setBarcode] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [autoDetected, setAutoDetected] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [expiry, setExpiry] = useState(() => getRelativeDate(7));
  const [color, setColor] = useState<CardColor>('emerald');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setType('coupon');
      setBrand('');
      setTitle('');
      setBarcode(initialImage?.detectedBarcode ?? '');
      setImageDataUrl(initialImage?.dataUrl);
      setAutoDetected(Boolean(initialImage?.detectedBarcode));
      setExpiry(getRelativeDate(7));
      setColor('emerald');
    }
  }, [isOpen, initialImage]);

  if (!isOpen) return null;

  const handleTypeChange = (nextType: ItemType) => {
    setType(nextType);
    if (nextType === 'coupon') {
      if (!expiry) setExpiry(getRelativeDate(7));
    } else {
      setExpiry('');
    }
  };

  const handleImageSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsProcessingImage(true);
    try {
      const [compressed, detected] = await Promise.all([
        compressImageFile(file),
        detectBarcodeFromFile(file),
      ]);
      setImageDataUrl(compressed);
      if (detected) {
        setBarcode(detected);
        setAutoDetected(true);
      } else {
        setAutoDetected(false);
      }
    } catch (err) {
      console.warn('이미지 처리 오류:', err);
    } finally {
      setIsProcessingImage(false);
    }
  };

  const generateRandomBarcode = () => {
    const randomNum = Math.floor(100000000000 + Math.random() * 900000000000).toString();
    setBarcode(randomNum);
    setAutoDetected(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const newItem: WalletItem = {
      id: `item-${Date.now()}`,
      type,
      brand: brand.trim(),
      title: title.trim(),
      barcode: barcode.trim(),
      imageDataUrl,
      expiry: type === 'coupon' ? expiry : null,
      color,
      used: false,
    };
    onAdd(newItem);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end justify-center"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-lg rounded-t-3xl p-5 pb-safe shadow-2xl transform transition-all max-h-[92dvh] overflow-y-auto no-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 바텀 시트 핸들 바 */}
        <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mb-4" />
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900">새 항목 등록</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-full bg-slate-100 text-slate-500 active:bg-slate-200"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 이미지로 넣기 */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              이미지로 넣기 (기프티콘 / 바코드 캡처)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />
            {!imageDataUrl ? (
              <button
                type="button"
                disabled={isProcessingImage}
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-3.5 px-4 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/60 active:bg-emerald-100/70 text-emerald-700 font-bold text-xs flex items-center justify-center gap-2 transition"
              >
                <ImagePlus className="w-4 h-4 shrink-0" />
                <span>{isProcessingImage ? '이미지 불러오는 중...' : '사진첩에서 쿠폰/바코드 이미지 선택'}</span>
              </button>
            ) : (
              <div className="relative rounded-2xl border border-slate-200 bg-slate-50 p-2.5 flex items-center gap-3">
                <img
                  src={imageDataUrl}
                  alt="업로드된 쿠폰 이미지"
                  className="w-16 h-16 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800">쿠폰 이미지 첨부됨</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {autoDetected
                      ? '바코드 번호가 자동으로 인식되었습니다.'
                      : '바코드 번호 없이 이미지로도 바로 사용 가능합니다.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[11px] font-semibold text-brand-600 mt-1"
                  >
                    다른 이미지로 변경
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setImageDataUrl(undefined);
                    setAutoDetected(false);
                  }}
                  className="p-2 rounded-xl bg-white border border-slate-200 text-slate-400 active:text-rose-600 transition shrink-0"
                  aria-label="이미지 삭제"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* 종류 선택 */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">종류 선택</label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value="coupon"
                  className="peer sr-only"
                  checked={type === 'coupon'}
                  onChange={() => handleTypeChange('coupon')}
                />
                <div className="p-3 rounded-xl border-2 border-slate-200 peer-checked:border-brand-500 peer-checked:bg-brand-50 text-center transition">
                  <span className="text-sm font-bold text-slate-700 peer-checked:text-brand-700">
                    🎟️ 모바일 쿠폰
                  </span>
                </div>
              </label>
              <label className="cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value="membership"
                  className="peer sr-only"
                  checked={type === 'membership'}
                  onChange={() => handleTypeChange('membership')}
                />
                <div className="p-3 rounded-xl border-2 border-slate-200 peer-checked:border-brand-500 peer-checked:bg-brand-50 text-center transition">
                  <span className="text-sm font-bold text-slate-700 peer-checked:text-brand-700">
                    💳 멤버십 적립
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* 브랜드 / 사용처 */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">사용처 (브랜드)</label>
            <input
              type="text"
              required
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="예: 스타벅스, GS25, 올리브영"
              className="w-full px-3.5 py-3 rounded-xl bg-slate-100 border-transparent focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-base outline-none transition"
            />
          </div>

          {/* 쿠폰/멤버십 이름 */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">쿠폰명 / 카드명</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 아메리카노 Tall 기프티콘, CJ ONE 적립"
              className="w-full px-3.5 py-3 rounded-xl bg-slate-100 border-transparent focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-base outline-none transition"
            />
          </div>

          {/* 바코드 번호 (이미지가 첨부된 경우 선택 입력) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">
                바코드 번호 {imageDataUrl ? '(선택)' : '(숫자/영문)'}
              </label>
              <button
                type="button"
                onClick={generateRandomBarcode}
                className="text-xs font-semibold text-brand-600 py-1 px-2 active:bg-brand-50 rounded-lg"
              >
                임시 번호 자동생성
              </button>
            </div>
            <input
              type="text"
              inputMode="numeric"
              required={!imageDataUrl}
              value={barcode}
              onChange={(e) => {
                setBarcode(e.target.value);
                setAutoDetected(false);
              }}
              placeholder={imageDataUrl ? '비워두면 첨부한 이미지로 표시됩니다' : '예: 8801234567890'}
              className="w-full px-3.5 py-3 rounded-xl bg-slate-100 border-transparent focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-base font-mono outline-none transition"
            />
          </div>

          {/* 유효기간 */}
          <div className={type === 'membership' ? 'opacity-50' : ''}>
            <label className="block text-xs font-bold text-slate-700 mb-1">유효기간 만료일</label>
            <input
              type="date"
              required={type === 'coupon'}
              disabled={type === 'membership'}
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl bg-slate-100 border-transparent focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-base outline-none transition"
            />
          </div>

          {/* 카드 테마 색상 */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">카드 컬러</label>
            <div className="flex gap-3.5">
              {COLOR_OPTIONS.map((opt) => (
                <label key={opt.value} className="cursor-pointer p-1">
                  <input
                    type="radio"
                    name="color"
                    value={opt.value}
                    checked={color === opt.value}
                    onChange={() => setColor(opt.value)}
                    className="peer sr-only"
                  />
                  <div
                    className={`w-9 h-9 rounded-full ${opt.bgClass} peer-checked:ring-2 peer-checked:ring-offset-2 ${opt.ringClass}`}
                  />
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-4 rounded-2xl bg-brand-600 active:bg-brand-700 text-white font-bold text-sm shadow-lg shadow-brand-500/30 transition mt-2"
          >
            저장하고 순차 목록에 추가
          </button>
        </form>
      </div>
    </div>
  );
}
