import { useEffect, useMemo, useRef, useState, type ChangeEvent, type TouchEvent } from 'react';
import {
  AlertTriangle,
  ArrowRightCircle,
  Bell,
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Inbox,
  PlusCircle,
  QrCode,
  Trash2,
  Zap,
} from 'lucide-react';
import { AddModal, type PendingImagePayload } from './components/AddModal';
import { BarcodeSvg } from './components/BarcodeSvg';
import { BarcodeZoomModal } from './components/BarcodeZoomModal';
import { NotificationModal } from './components/NotificationModal';
import { WalletLogo } from './components/WalletLogo';
import type { TabFilter, WalletItem } from './types';
import { compressImageFile, detectBarcodeFromFile } from './utils/image';
import {
  formatBarcodeText,
  getColorClasses,
  getDaysRemaining,
  getSortedActiveItems,
  STORAGE_KEY,
} from './utils/wallet';

function loadInitialItems(): WalletItem[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved) as WalletItem[];
    }
  } catch (e) {
    console.warn('로컬 스토리지 로드 오류:', e);
  }
  return [];
}

export default function App() {
  const [items, setItems] = useState<WalletItem[]>(loadInitialItems);
  const [currentTab, setCurrentTab] = useState<TabFilter>('all');
  const [quickIndex, setQuickIndex] = useState(0);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [pendingImage, setPendingImage] = useState<PendingImagePayload | null>(null);
  const [isReadingImage, setIsReadingImage] = useState(false);
  const [isNotiOpen, setIsNotiOpen] = useState(false);
  const [zoomItemId, setZoomItemId] = useState<string | null>(null);

  const [toastMsg, setToastMsg] = useState('처리되었습니다.');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number>(0);
  const emptyImageInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.warn('로컬 스토리지 저장 오류:', e);
    }
  }, [items]);

  const sortedActive = useMemo(() => getSortedActiveItems(items), [items]);
  const usedItems = useMemo(() => items.filter((i) => i.used), [items]);

  const safeQuickIndex =
    sortedActive.length === 0 ? 0 : Math.min(Math.max(quickIndex, 0), sortedActive.length - 1);
  const currentQuickItem = sortedActive[safeQuickIndex] ?? null;

  const counts = useMemo(() => {
    const coupons = sortedActive.filter((i) => i.type === 'coupon');
    const memberships = sortedActive.filter((i) => i.type === 'membership');
    const expiring = sortedActive.filter((i) => {
      const d = getDaysRemaining(i.expiry);
      return d !== null && d <= 3;
    });
    return {
      all: sortedActive.length,
      coupon: coupons.length,
      membership: memberships.length,
      expiring: expiring.length,
      expiringItems: expiring,
    };
  }, [sortedActive]);

  const filteredList = useMemo(() => {
    if (currentTab === 'coupon') {
      return sortedActive.filter((i) => i.type === 'coupon');
    }
    if (currentTab === 'membership') {
      return sortedActive.filter((i) => i.type === 'membership');
    }
    if (currentTab === 'expiring') {
      return sortedActive.filter((i) => {
        const d = getDaysRemaining(i.expiry);
        return d !== null && d <= 3;
      });
    }
    return sortedActive;
  }, [sortedActive, currentTab]);

  const zoomItem = useMemo(
    () => (zoomItemId ? items.find((i) => i.id === zoomItemId) ?? null : null),
    [items, zoomItemId]
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setToastVisible(true);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastVisible(false);
    }, 2500);
  };

  const nextQuickCard = () => {
    if (sortedActive.length <= 1) return;
    setQuickIndex((prev) => (prev + 1) % sortedActive.length);
  };

  const prevQuickCard = () => {
    if (sortedActive.length <= 1) return;
    setQuickIndex((prev) => (prev - 1 + sortedActive.length) % sortedActive.length);
  };

  const selectQuickCard = (id: string) => {
    const foundIdx = sortedActive.findIndex((i) => i.id === id);
    if (foundIdx !== -1) {
      setQuickIndex(foundIdx);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('상단 순차 결제 카드로 불러왔습니다.');
    }
  };

  const handleQuickImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsReadingImage(true);
    try {
      const [dataUrl, detectedBarcode] = await Promise.all([
        compressImageFile(file),
        detectBarcodeFromFile(file),
      ]);
      setPendingImage({ dataUrl, detectedBarcode });
      setIsAddOpen(true);
    } catch (err) {
      console.warn('이미지 로드 오류:', err);
      showToast('이미지를 불러오지 못했습니다.');
    } finally {
      setIsReadingImage(false);
    }
  };

  const handleAddItem = (newItem: WalletItem) => {
    setItems((prev) => [...prev, newItem]);
    setIsAddOpen(false);
    setPendingImage(null);
    setQuickIndex(0);
    showToast('새 항목이 등록되어 순차 목록에 반영되었습니다.');
  };

  const markAsUsed = (id: string) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, used: true } : item)));
    setZoomItemId(null);
    showToast('사용 완료! 다음 순서 카드로 자동 전환되었습니다.');
  };

  const restoreItem = (id: string) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, used: false } : item)));
    showToast('쿠폰이 다시 활성화되었습니다.');
  };

  const deleteItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    showToast('항목이 삭제되었습니다.');
  };

  const clearUsedItems = () => {
    setItems((prev) => prev.filter((item) => !item.used));
    showToast('사용 완료된 기록을 정리했습니다.');
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.changedTouches[0].screenX;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const touchEndX = e.changedTouches[0].screenX;
    const diffX = touchStartXRef.current - touchEndX;
    if (Math.abs(diffX) > 45) {
      if (diffX > 0) {
        nextQuickCard();
      } else {
        prevQuickCard();
      }
    }
  };

  const firstExpiring = counts.expiringItems[0];
  const firstExpiringDays = firstExpiring ? getDaysRemaining(firstExpiring.expiry) : null;
  const firstExpiringDesc =
    firstExpiring && firstExpiringDays !== null
      ? `[${firstExpiring.brand}] ${firstExpiring.title} (${
          firstExpiringDays === 0
            ? '오늘 만료'
            : firstExpiringDays < 0
            ? '만료 경과'
            : `${firstExpiringDays}일 남음`
        })`
      : '터치해서 바로 사용하세요.';

  const renderQuickBadge = (item: WalletItem) => {
    if (item.type === 'membership') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-600">
          💳 상시 멤버십
        </span>
      );
    }
    const daysLeft = getDaysRemaining(item.expiry);
    if (daysLeft === null) return null;
    if (daysLeft < 0) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-600">
          기간만료
        </span>
      );
    }
    if (daysLeft === 0) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-600 animate-pulse">
          🔥 오늘 만료 (D-Day)
        </span>
      );
    }
    if (daysLeft <= 3) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-600">
          ⚠️ 만료 임박 D-{daysLeft}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-600">
        유효기간 D-{daysLeft}
      </span>
    );
  };

  return (
    <div className="w-full max-w-lg mx-auto min-h-[100dvh] bg-slate-50 flex flex-col relative pb-safe-container">
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/60 px-4 pt-safe pb-3 flex items-center justify-between">
        <div
          className="flex items-center gap-2.5 cursor-pointer"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <WalletLogo />
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-900 leading-tight">
              스마트 월렛
            </h1>
            <p className="text-[11px] font-medium text-slate-500">자동 순차 사용 & 만료 알림</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsNotiOpen(true)}
            className="relative p-3 rounded-full bg-slate-100 active:bg-slate-200 text-slate-700 transition active:scale-95"
            aria-label="알림 센터"
          >
            <Bell className="w-5 h-5" />
            {counts.expiring > 0 && (
              <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-white animate-pulse" />
            )}
          </button>
        </div>
      </header>

      {/* 만료 임박 요약 배너 */}
      {counts.expiring > 0 && (
        <div
          onClick={() => setCurrentTab('expiring')}
          className="mx-4 mt-3.5 p-3.5 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow-lg shadow-rose-500/20 cursor-pointer transition active:scale-[0.98]"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-white/20 rounded-xl shrink-0">
                <AlertTriangle className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-xs font-bold">
                  만료 임박 쿠폰 {counts.expiring}건이 있습니다!
                </p>
                <p className="text-[11px] text-white/90 mt-0.5">{firstExpiringDesc}</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/80 shrink-0" />
          </div>
        </div>
      )}

      {/* 결제 시퀀스 (순차 사용 추천 카드) */}
      <section className="px-4 mt-4">
        <div className="flex items-center justify-between mb-2 px-1">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
            지금 바로 순차 사용하기
          </h2>
          <span className="text-[11px] text-slate-400">좌우 스와이프 전환 가능</span>
        </div>

        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 relative overflow-hidden select-none"
        >
          {!currentQuickItem ? (
            <div className="py-8 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Inbox className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-700">
                사용 가능한 쿠폰이나 멤버십이 없습니다
              </p>
              <p className="text-xs text-slate-400 mt-1">
                직접 입력하거나 이미지로 간편하게 등록해 보세요!
              </p>
              <input
                ref={emptyImageInputRef}
                type="file"
                accept="image/*"
                onChange={handleQuickImagePick}
                className="hidden"
              />
              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={isReadingImage}
                  onClick={() => emptyImageInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-600 active:bg-brand-700 text-white text-xs font-bold shadow-sm shadow-brand-500/20 transition active:scale-95 disabled:opacity-60"
                >
                  <ImagePlus className="w-4 h-4 shrink-0" />
                  <span>{isReadingImage ? '이미지 읽는 중...' : '이미지로 넣기'}</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* 상단 컬러 액센트 바 */}
              <div
                className={`absolute top-0 left-0 right-0 h-1.5 ${
                  getColorClasses(currentQuickItem.color).bg
                }`}
              />

              <div className="flex items-start justify-between mb-3 pt-1">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-extrabold text-slate-500">
                      {currentQuickItem.brand}
                    </span>
                    {renderQuickBadge(currentQuickItem)}
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                    {currentQuickItem.title}
                  </h3>
                </div>
                <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg shrink-0">
                  {safeQuickIndex + 1} / {sortedActive.length}
                </span>
              </div>

              {/* 바코드 / 이미지 디스플레이 (클릭 시 확대) */}
              <div
                onClick={() => setZoomItemId(currentQuickItem.id)}
                className="cursor-pointer bg-slate-50 active:bg-slate-100 border border-slate-200/80 rounded-2xl p-3.5 flex flex-col items-center justify-center transition mb-4 gap-2"
              >
                {currentQuickItem.imageDataUrl && !currentQuickItem.barcode ? (
                  <>
                    <img
                      src={currentQuickItem.imageDataUrl}
                      alt={`${currentQuickItem.brand} ${currentQuickItem.title}`}
                      className="w-full max-h-28 object-contain rounded-xl bg-white"
                    />
                    <span className="text-[11px] font-semibold text-slate-500">
                      터치하여 이미지 크게 보기
                    </span>
                  </>
                ) : (
                  <>
                    <BarcodeSvg
                      code={currentQuickItem.barcode}
                      height={54}
                      className="w-full h-16"
                    />
                    <span className="text-xs font-mono font-semibold text-slate-600 tracking-widest mt-1">
                      {formatBarcodeText(currentQuickItem.barcode)}
                    </span>
                  </>
                )}
              </div>

              {/* 순차 제어 액션 버튼 */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={prevQuickCard}
                  className="p-3.5 rounded-xl bg-slate-100 active:bg-slate-200 text-slate-700 transition active:scale-95"
                  aria-label="이전 카드"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                {currentQuickItem.type === 'coupon' ? (
                  <button
                    type="button"
                    onClick={() => markAsUsed(currentQuickItem.id)}
                    className="flex-1 py-3.5 px-3 rounded-xl bg-brand-600 active:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center justify-center gap-1.5 transition active:scale-95"
                  >
                    <Check className="w-4 h-4 shrink-0" />
                    <span className="truncate">사용 완료 & 다음 전환</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={nextQuickCard}
                    className="flex-1 py-3.5 px-3 rounded-xl bg-slate-900 active:bg-slate-800 text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition active:scale-95"
                  >
                    <ArrowRightCircle className="w-4 h-4 shrink-0" />
                    <span className="truncate">적립 완료 & 다음 수단</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={nextQuickCard}
                  className="p-3.5 rounded-xl bg-slate-100 active:bg-slate-200 text-slate-700 transition active:scale-95"
                  aria-label="다음 카드"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      {/* 카테고리 탭 & 보관함 리스트 */}
      <section className="px-4 mt-5 flex-1">
        <div className="flex p-1 bg-slate-200/70 rounded-2xl mb-3.5">
          <button
            type="button"
            onClick={() => setCurrentTab('all')}
            className={`flex-1 py-2.5 text-xs rounded-xl transition ${
              currentTab === 'all'
                ? 'bg-white text-slate-900 font-bold shadow-sm'
                : 'text-slate-600 font-medium active:text-slate-900'
            }`}
          >
            전체 (<span>{counts.all}</span>)
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab('coupon')}
            className={`flex-1 py-2.5 text-xs rounded-xl transition ${
              currentTab === 'coupon'
                ? 'bg-white text-slate-900 font-bold shadow-sm'
                : 'text-slate-600 font-medium active:text-slate-900'
            }`}
          >
            쿠폰 (<span>{counts.coupon}</span>)
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab('membership')}
            className={`flex-1 py-2.5 text-xs rounded-xl transition ${
              currentTab === 'membership'
                ? 'bg-white text-slate-900 font-bold shadow-sm'
                : 'text-slate-600 font-medium active:text-slate-900'
            }`}
          >
            멤버십 (<span>{counts.membership}</span>)
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab('expiring')}
            className={`flex-1 py-2.5 text-xs rounded-xl transition ${
              currentTab === 'expiring'
                ? 'bg-white text-slate-900 font-bold shadow-sm'
                : 'text-rose-600 font-medium active:text-rose-700'
            }`}
          >
            임박 (<span>{counts.expiring}</span>)
          </button>
        </div>

        {/* 보관함 리스트 */}
        <div className="space-y-2.5">
          {filteredList.length === 0 && (currentTab !== 'all' || usedItems.length === 0) ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-slate-200/60">
              <p className="text-sm font-semibold text-slate-500">
                해당 분류에 보관된 항목이 없습니다.
              </p>
            </div>
          ) : (
            <>
              {filteredList.map((item, idx) => {
                const daysLeft = getDaysRemaining(item.expiry);
                const colors = getColorClasses(item.color);
                const isUrgent = daysLeft !== null && daysLeft <= 3;

                let statusBadge = null;
                if (item.type === 'membership') {
                  statusBadge = (
                    <span className="text-[11px] font-semibold text-slate-400">상시 적립</span>
                  );
                } else if (daysLeft !== null) {
                  if (daysLeft < 0) {
                    statusBadge = (
                      <span className="text-[11px] font-bold text-slate-400">만료됨</span>
                    );
                  } else if (daysLeft === 0) {
                    statusBadge = (
                      <span className="text-[11px] font-bold text-rose-600">오늘 만료</span>
                    );
                  } else if (daysLeft <= 3) {
                    statusBadge = (
                      <span className="text-[11px] font-bold text-rose-600">
                        D-{daysLeft} 임박
                      </span>
                    );
                  } else {
                    statusBadge = (
                      <span className="text-[11px] font-semibold text-emerald-600">
                        D-{daysLeft} ({item.expiry})
                      </span>
                    );
                  }
                }

                return (
                  <div
                    key={item.id}
                    className={`bg-white rounded-2xl p-3.5 border ${
                      isUrgent ? 'border-rose-200 bg-rose-50/20' : 'border-slate-200/70'
                    } shadow-sm flex items-center justify-between transition`}
                  >
                    <div
                      onClick={() => selectQuickCard(item.id)}
                      className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                    >
                      <div
                        className={`w-10 h-10 rounded-xl ${colors.bg} text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-sm`}
                      >
                        {idx + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-500">{item.brand}</span>
                          <span className="text-slate-300">•</span>
                          {statusBadge}
                        </div>
                        <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                          {item.title}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 ml-2">
                      <button
                        type="button"
                        onClick={() => setZoomItemId(item.id)}
                        className="p-2.5 rounded-xl bg-slate-50 active:bg-brand-50 text-slate-600 active:text-brand-600 transition"
                        title="바코드 열기"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteItem(item.id)}
                        className="p-2.5 rounded-xl bg-slate-50 active:bg-rose-50 text-slate-400 active:text-rose-600 transition"
                        title="삭제"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {currentTab === 'all' && usedItems.length > 0 && (
                <div className="pt-4">
                  <div className="flex items-center justify-between px-1 mb-2">
                    <span className="text-xs font-bold text-slate-400">
                      사용 완료된 쿠폰 ({usedItems.length})
                    </span>
                    <button
                      type="button"
                      onClick={clearUsedItems}
                      className="text-[11px] text-slate-400 active:text-rose-500"
                    >
                      기록 비우기
                    </button>
                  </div>
                  <div className="space-y-2 opacity-60">
                    {usedItems.map((item) => (
                      <div
                        key={item.id}
                        className="bg-slate-100 rounded-xl p-3 flex items-center justify-between"
                      >
                        <div className="min-w-0">
                          <span className="text-[11px] font-semibold text-slate-500">
                            {item.brand}
                          </span>
                          <p className="text-xs font-bold text-slate-600 line-through truncate">
                            {item.title}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => restoreItem(item.id)}
                          className="text-[11px] font-bold text-brand-600 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 shrink-0"
                        >
                          복원
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* 하단 플로팅 액션 바 */}
      <div className="fixed bottom-0 left-0 right-0 w-full max-w-lg mx-auto px-4 pt-3 pb-safe bg-gradient-to-t from-slate-50 via-slate-50/95 to-transparent pointer-events-none flex justify-center z-20">
        <button
          type="button"
          onClick={() => {
            setPendingImage(null);
            setIsAddOpen(true);
          }}
          className="pointer-events-auto w-full py-4 px-6 rounded-2xl bg-slate-900 active:bg-slate-800 text-white font-bold text-sm shadow-xl shadow-slate-900/20 flex items-center justify-center gap-2 transition transform active:scale-95"
        >
          <PlusCircle className="w-5 h-5 text-brand-400" />
          새 멤버십 / 쿠폰 등록하기
        </button>
      </div>

      {/* 모달 1: 새 카드/쿠폰 등록 */}
      <AddModal
        isOpen={isAddOpen}
        onClose={() => {
          setIsAddOpen(false);
          setPendingImage(null);
        }}
        onAdd={handleAddItem}
        initialImage={pendingImage}
      />

      {/* 모달 2: 알림 센터 */}
      <NotificationModal
        isOpen={isNotiOpen}
        onClose={() => setIsNotiOpen(false)}
        sortedActive={sortedActive}
        onUseNow={(id) => setZoomItemId(id)}
        onShowToast={showToast}
      />

      {/* 모달 3: 전체화면 바코드 확대 */}
      <BarcodeZoomModal
        item={zoomItem}
        onClose={() => setZoomItemId(null)}
        onMarkUsed={markAsUsed}
      />

      {/* 토스트 메시지 */}
      <div
        className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 text-white px-4 py-2.5 rounded-full text-xs font-semibold shadow-xl pointer-events-none transition-all duration-300 flex items-center gap-2 whitespace-nowrap ${
          toastVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
        }`}
      >
        <CheckCircle className="w-4 h-4 text-brand-400" />
        <span>{toastMsg}</span>
      </div>
    </div>
  );
}
