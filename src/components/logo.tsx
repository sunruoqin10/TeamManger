import type { SVGProps } from "react";

export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M24 4C18 14 8 16 8 26C8 34 14 42 24 42C34 42 40 34 40 26C40 16 30 14 24 4Z"
        fill="url(#logo-grad-1)"
        opacity="0.9"
      />
      <path
        d="M24 8C20 16 14 18 14 26C14 31 18 36 24 36C30 36 34 31 34 26C34 18 28 16 24 8Z"
        fill="url(#logo-grad-2)"
      />
      <defs>
        <linearGradient
          id="logo-grad-1"
          x1="8"
          y1="4"
          x2="40"
          y2="42"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#818CF8" />
          <stop offset="1" stopColor="#4F46E5" />
        </linearGradient>
        <linearGradient
          id="logo-grad-2"
          x1="14"
          y1="8"
          x2="34"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#A78BFA" />
          <stop offset="1" stopColor="#6366F1" />
        </linearGradient>
      </defs>
    </svg>
  );
}