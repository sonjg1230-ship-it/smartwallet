import { useEffect, useState } from 'react';
import { BellRing, X } from 'lucide-react';
import type { WalletItem } from '../types';
import { getDaysRemaining } from '../utils/wallet';

interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  sortedActive: WalletItem[];
  onUseNow: (id: string) => void;
  onShowToast: (msg: string) => void;
}

export function NotificationModal({
  isOpen,
  onClose,
  sortedActive,
  onUseNow,
  onShowToast,
}: NotificationModalProps) {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');

  useEffect(() => {
    if (!isOpen) return;
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
    } else {
      setPermission(Notification.permission);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const expiring = sortedActive.filter((item) => {
    const d = getDaysRemaining(item.expiry);
    return d !== null && d <= 3;
  });

  const sendSampleNotification = () => {
    const target = expiring[0] || sortedActive[0];
    if (target && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('[스마트 월렛] 만료 임박 알림', {
        body: `${target.brand} - ${target.title} 사용을 잊지 마세요!`,
      });
    } else if (!target) {
      onShowToast('알림을 발송할 등록된 카드가 없습니다.');
    }
  };

  const handleRequestPermission = () => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      sendSampleNotification();
      return;
    }
    Notification.requestPermission().then((perm) => {
      setPermission(perm);
      if (perm === 'granted') {
        onShowToast('알림 권한이 허용되었습니다.');
        sendSampleNotification();
      }
    });
  };

  let statusText = '만료 3일 전부터 자동으로 알려드립니다.';
  let showButton = true;
  let buttonLabel = '알림 켜기';

  if (permission === 'unsupported') {
    statusText = '이 브라우저는 푸시 알림을 지원하지 않습니다.';
    showButton = false;
  } else if (permission === 'granted') {
    statusText = '✅ 자동 알림이 활성화되어 있습니다.';
    buttonLabel = '테스트 발송';
  } else if (permission === 'denied') {
    statusText = '브라우저 설정에서 알림 권한이 차단되어 있습니다.';
    showButton = false;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end justify-center"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-lg rounded-t-3xl p-5 pb-safe shadow-2xl max-h-[85dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mb-4" />
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <BellRing className="w-5 h-5 text-brand-600" />
            <h3 className="text-lg font-bold text-slate-900">만료 임박 알림 센터</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-full bg-slate-100 text-slate-500 active:bg-slate-200"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 브라우저 푸시 알림 권한 요청 카드 */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 mb-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-slate-800">스마트 자동 알림 수신</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{statusText}</p>
          </div>
          {showButton && (
            <button
              type="button"
              onClick={handleRequestPermission}
              className="px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold active:bg-brand-700 transition shrink-0"
            >
              {buttonLabel}
            </button>
          )}
        </div>

        {/* 임박 알림 리스트 */}
        <div className="space-y-2.5 overflow-y-auto flex-1 pr-1 no-scrollbar">
          {expiring.length === 0 ? (
            <div className="py-10 text-center text-slate-400">
              <p className="text-sm font-semibold">현재 만료가 임박한 쿠폰이 없습니다.</p>
              <p className="text-xs mt-1">모든 쿠폰의 유효기간이 여유롭습니다.</p>
            </div>
          ) : (
            expiring.map((item) => {
              const d = getDaysRemaining(item.expiry);
              const badge =
                d !== null && d < 0 ? '기간 만료' : d === 0 ? '오늘 마감!' : `D-${d} 남음`;
              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-bold">
                        {badge}
                      </span>
                      <span className="text-xs font-bold text-slate-700">{item.brand}</span>
                    </div>
                    <p className="text-sm font-extrabold text-slate-900 mt-1">{item.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">만료일: {item.expiry}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onUseNow(item.id);
                    }}
                    className="px-3 py-2 rounded-xl bg-white border border-rose-200 text-rose-600 text-xs font-bold active:bg-rose-500 active:text-white transition shrink-0"
                  >
                    바로 쓰기
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
