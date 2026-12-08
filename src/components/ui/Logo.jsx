export function Logo({ className = 'h-8 w-8' }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" className="fill-brand-600" />
      {/* Left shoe/footprint */}
      <path
        d="M14.5 12C12.3 12 11 14 11 17.5C11 20.3 12.1 22 14.3 22C16.5 22 17.4 20.1 17.4 17.5C17.4 14 16.4 12 14.5 12Z"
        fill="white"
      />
      <path
        d="M14.4 24C12.8 24 12 25.1 12 26.8C12 28.4 13 29.5 14.4 29.5C15.9 29.5 16.7 28.3 16.7 26.8C16.7 25.1 15.9 24 14.4 24Z"
        fill="white"
        fillOpacity="0.9"
      />
      {/* Right shoe/footprint slightly higher */}
      <path
        d="M25.5 9.5C23.3 9.5 22 11.5 22 15C22 17.8 23.1 19.5 25.3 19.5C27.5 19.5 28.4 17.6 28.4 15C28.4 11.5 27.4 9.5 25.5 9.5Z"
        fill="white"
        fillOpacity="0.95"
      />
      <path
        d="M25.4 21.5C23.8 21.5 23 22.6 23 24.3C23 25.9 24 27 25.4 27C26.9 27 27.7 25.8 27.7 24.3C27.7 22.6 26.9 21.5 25.4 21.5Z"
        fill="white"
        fillOpacity="0.85"
      />
    </svg>
  );
}
