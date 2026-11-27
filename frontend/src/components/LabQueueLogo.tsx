export function LabQueueLogo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="0.5"
        y="0.5"
        width="35"
        height="35"
        rx="9"
        fill="#0f1419"
        stroke="#34d399"
        strokeOpacity="0.28"
      />
      <circle cx="17" cy="17.5" r="9" stroke="#ffffff" strokeWidth="2.4" />
      <line x1="13" y1="14.5" x2="19.5" y2="14.5" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
      <line x1="13" y1="17.5" x2="21" y2="17.5" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      <line x1="13" y1="20.5" x2="17.5" y2="20.5" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
      <path d="M22.5 23L27.5 28" stroke="#34d399" strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M28.5 6L29.35 8.15L31.5 9L29.35 9.85L28.5 12L27.65 9.85L25.5 9L27.65 8.15L28.5 6Z"
        fill="#34d399"
      />
    </svg>
  );
}
