export function WaveLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 124 24"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Wave logo"
    >
      <defs>
        <linearGradient
          id="wave-grad"
          x1="0"
          y1="0"
          x2="124"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#818CF8" />
          <stop offset="1" stopColor="#4F46E5" />
        </linearGradient>
      </defs>
      <path
        d="M2 12 Q 12 2 22 12 T 42 12 T 62 12 T 82 12 T 102 12 T 122 12"
        fill="none"
        stroke="url(#wave-grad)"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}