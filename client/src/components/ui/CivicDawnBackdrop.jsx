export function CivicDawnBackdrop({ className = '' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 540 200"
      fill="none"
      preserveAspectRatio="xMaxYMax slice"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Warm rising civic dawn arc */}
      <circle cx="430" cy="148" r="78" fill="#F59E0B" fillOpacity="0.12" />
      <circle cx="430" cy="148" r="52" fill="#F59E0B" fillOpacity="0.14" />
      <circle cx="430" cy="148" r="28" stroke="#FDE68A" strokeOpacity="0.35" strokeWidth="1.2" />

      {/* Subtle horizon & village road perspective */}
      <path d="M0 176 H540" stroke="#FDE68A" strokeOpacity="0.28" strokeWidth="1.2" />
      <path d="M292 176 L342 200 M350 176 L418 200" stroke="#FDE68A" strokeOpacity="0.18" strokeWidth="1.2" />

      {/* Overhead Village Water Tower */}
      <g stroke="#E2E8F0" strokeOpacity="0.34" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        <rect x="462" y="88" width="38" height="22" rx="3" />
        <path d="M460 88 H502 M468 110 L463 176 M494 110 L499 176 M481 110 V176" />
        <path d="M466 132 H496 M464 154 H498" />
        <path d="M467 88 L481 78 L495 88" />
      </g>

      {/* Gram Panchayat Bhavan (central architectural silhouette) */}
      <g stroke="#FDE68A" strokeOpacity="0.42" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        {/* Main steps & podium */}
        <path d="M242 176 V168 H392 V176" />
        {/* Main building body */}
        <rect x="254" y="122" width="126" height="46" />
        {/* Central pediment & dome */}
        <path d="M286 122 V106 H348 V122" />
        <path d="M300 106 C300 92 334 92 334 106" />
        <path d="M317 95 V80 M317 81 L329 85 L317 89" />
        {/* Columns & arches */}
        <path d="M270 122 V168 M288 122 V168 M346 122 V168 M364 122 V168" />
        <path d="M305 168 V144 C305 136 329 136 329 144 V168" />
        {/* Side windows */}
        <rect x="260" y="136" width="6" height="12" rx="1" />
        <rect x="368" y="136" width="6" height="12" rx="1" />
      </g>

      {/* Village Schoolhouse (left) */}
      <g stroke="#CBD5E1" strokeOpacity="0.28" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
        <path d="M126 176 V138 H206 V176" />
        <path d="M120 138 L166 116 L212 138" />
        <rect x="158" y="150" width="16" height="26" />
        <rect x="136" y="148" width="12" height="12" rx="1" />
        <rect x="184" y="148" width="12" height="12" rx="1" />
      </g>

      {/* Village Trees */}
      <g stroke="#86EFAC" strokeOpacity="0.34" strokeWidth="1.3" strokeLinecap="round">
        <path d="M98 176 V154" />
        <circle cx="98" cy="144" r="13" />
        <path d="M226 176 V156" />
        <circle cx="226" cy="147" r="11" />
        <path d="M418 176 V154" />
        <circle cx="418" cy="143" r="14" />
        <path d="M518 176 V159" />
        <circle cx="518" cy="151" r="10" />
      </g>
    </svg>
  );
}
