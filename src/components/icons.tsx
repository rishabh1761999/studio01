import type { LucideProps } from "lucide-react";

export const Icons = {
  logo: (props: LucideProps) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 3L2 9.5V14.5L12 21L22 14.5V9.5L12 3Z" />
      <path d="M12 3V12" />
      <path d="M22 9.5L12 15.5L2 9.5" />
      <path d="M17 6.5L12 9.5L7 6.5" />
    </svg>
  ),
};
