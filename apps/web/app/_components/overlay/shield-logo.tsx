// Logo MoSafeMe: khiên hồng tím với kính lúp. Không dùng dấu tích: biểu tượng không được gợi ý "an toàn".
// Biểu tượng tiện ích và favicon vẽ cùng hình này, đổi hình thì tạo lại các file ảnh.
const SHIELD_PATH =
  "M32 3c8 6.2 17 8.8 25 9.4V30c0 15.5-10 26-25 31.5C17 56 7 45.5 7 30V12.4C15 11.8 24 9.2 32 3z";

export function ShieldIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`overflow-visible ${className}`} aria-hidden>
      <path d={SHIELD_PATH} fill="#a50064" stroke="#ff4fae" strokeWidth="2" />
      {/* Nhóm kính lúp tách riêng để có hiệu ứng soi quét khi rê chuột. */}
      <g className="scamlens-lens" fill="none" stroke="#fff" strokeLinecap="round">
        <circle cx="29" cy="28" r="11" strokeWidth="6" />
        <path d="M37.5 36.5l9 9" strokeWidth="7" />
      </g>
    </svg>
  );
}
