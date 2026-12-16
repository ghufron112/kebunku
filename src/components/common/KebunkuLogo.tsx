import React from 'react';

interface KebunkuLogoProps {
  className?: string;
}

export const KebunkuLogo: React.FC<KebunkuLogoProps> = ({ className = 'w-9 h-9' }) => {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Kebunku Logo"
    >
      <rect width="40" height="40" rx="12" fill="#ECFDF3" className="dark:opacity-90" />
      {/* Left leaf */}
      <path
        d="M19.5 29C19.5 29 10 27.5 9.5 18.5C9.2 13.5 13.5 10.5 18.5 11.5C21.5 12.1 22.5 16 21.5 20.5"
        fill="#4ADE80"
        fillOpacity="0.35"
        stroke="#228B4E"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right main leaf */}
      <path
        d="M20 30C20 30 30.5 27.5 31 16.5C31.2 11.5 26.8 8.5 22 10.2C18 11.6 17.5 17 18.8 22.5"
        fill="#2E9B54"
        fillOpacity="0.22"
        stroke="#228B4E"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Central stem & vein */}
      <path
        d="M20 31V20.5M20 20.5C21.8 18 24.5 15.8 27 14.5M20 22.5C17.8 20.2 15.5 18.5 13.5 17.5"
        stroke="#1D6837"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
};
