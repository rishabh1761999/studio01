import type { LucideProps } from "lucide-react";

export const Icons = {
  logo: (props: LucideProps) => (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
      {...props}
    >
      <path d="M3 3v18h18"/>
      <path d="M18.7 8a6 6 0 0 0-8.4-8.4"/>
      <path d="M14 10a4 4 0 0 0-5.6-5.6"/>
      <path d="M10 14a2 2 0 0 0-2.8-2.8"/>
    </svg>
  ),
};
