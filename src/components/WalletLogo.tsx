export function WalletLogo() {
  return (
    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md shadow-emerald-500/20 relative overflow-hidden">
      <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* 튀어나오는 쿠폰/멤버십 카드 */}
        <g className="logo-card-anim">
          <rect x="9" y="6" width="22" height="16" rx="3" fill="#FBBF24" />
          <rect x="12" y="10" width="8" height="2" rx="1" fill="#FEF3C7" />
          <circle cx="27" cy="11" r="1.5" fill="#FEF3C7" />
        </g>
        {/* 지갑 본체 */}
        <rect x="6" y="14" width="28" height="19" rx="4.5" fill="#FFFFFF" />
        {/* 지갑 잠금 고리 */}
        <path
          d="M26 21.5H34V26.5H26C24.6193 26.5 23.5 25.3807 23.5 24C23.5 22.6193 24.6193 21.5 26 21.5Z"
          fill="#059669"
        />
        <circle cx="26.5" cy="24" r="1.2" fill="#FFFFFF" />
        {/* 반짝임 포인트 */}
        <path
          className="logo-sparkle-anim"
          d="M33 5L33.8 7.2L36 8L33.8 8.8L33 11L32.2 8.8L30 8L32.2 7.2L33 5Z"
          fill="#FDE047"
        />
      </svg>
    </div>
  );
}
