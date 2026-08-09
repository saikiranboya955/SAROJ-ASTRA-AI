/**
 * SarojAstra AI primary brand mark — purple/blue pinwheel "atom-star".
 * Used everywhere: navbar, login, workspace sidebar, chat avatar.
 * This REPLACES the old diamond mark. Keep this the single source of truth
 * for the logo so branding never drifts between screens.
 */
export default function LogoMark({
  size = 28,
  className = '',
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sarojGradA" x1="6" y1="2" x2="30" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5B8DEF" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
        <linearGradient id="sarojGradB" x1="34" y1="6" x2="10" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#6D5CF0" />
        </linearGradient>
        <radialGradient id="sarojCore" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F5F3FF" />
          <stop offset="100%" stopColor="#F5F3FF" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g transform="translate(20 20)">
        <path d="M0 0 C -5.5 -3.5 -7.5 -11.5 0 -17.5 C 7.5 -11.5 5.5 -3.5 0 0 Z" fill="url(#sarojGradA)" />
        <path d="M0 0 C 3.5 -5.5 11.5 -7.5 17.5 0 C 11.5 7.5 3.5 5.5 0 0 Z" fill="url(#sarojGradB)" />
        <path d="M0 0 C 5.5 3.5 7.5 11.5 0 17.5 C -7.5 11.5 -5.5 3.5 0 0 Z" fill="url(#sarojGradA)" opacity="0.92" />
        <path d="M0 0 C -3.5 5.5 -11.5 7.5 -17.5 0 C -11.5 -7.5 -3.5 -5.5 0 0 Z" fill="url(#sarojGradB)" opacity="0.92" />
      </g>

      <circle cx="20" cy="20" r="9.5" fill="url(#sarojCore)" />
      <circle cx="20" cy="20" r="2.1" fill="#ffffff" />
    </svg>
  )
}
