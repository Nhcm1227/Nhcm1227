/** Biểu tượng riêng của VinUni Connect (không dùng logo chính thức của trường). */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="2" y="3" width="20" height="16" rx="5" fill="#fff" />
      <path d="M7 18v7l7-7z" fill="#fff" />
      <rect x="11" y="11" width="19" height="14" rx="5" fill="#c4232a" stroke="#35426e" strokeWidth="1.5" />
      <path d="M25 24v6l-6-6z" fill="#c4232a" />
    </svg>
  );
}
