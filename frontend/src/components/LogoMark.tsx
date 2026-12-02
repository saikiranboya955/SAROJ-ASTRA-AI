import { useTheme } from '../lib/theme'

/**
 * SarojAstra AI primary brand mark.
 * Preserves exact proportions and original artwork colors of
 * /branding/sarojastra-logo.png and /branding/sarojastra-icon.png
 * while ensuring crisp legibility in both light and dark themes.
 */
export default function LogoMark({
  size = 36,
  className = '',
  variant = 'icon',
  dark,
}: {
  size?: number | string
  className?: string
  variant?: 'logo' | 'icon'
  dark?: boolean
}) {
  const { isDark } = useTheme()
  const resolvedDark = dark !== undefined ? dark : isDark
  const src = variant === 'logo' ? '/branding/sarojastra-logo.png' : '/branding/sarojastra-icon.png'

  if (variant === 'logo' && resolvedDark) {
    // Wrap the untouched original PNG inside a soft, pill-contoured neutral backing
    // so deep navy "Saroj" lettering remains clearly readable in dark theme
    // with zero color distortion and no harsh white rectangle box.
    const innerHeight = typeof size === 'number' ? Math.max(22, size - 6) : size
    return (
      <span
        className={`inline-flex shrink-0 items-center rounded-full border border-white/20 bg-gradient-to-r from-[#DCE4F2]/[0.94] via-[#E8EEF8]/[0.96] to-[#DCE4F2]/[0.94] px-2.5 py-0.5 shadow-sm ${className}`}
      >
        <img
          src={src}
          alt="SarojAstra AI"
          className="block shrink-0 select-none object-contain"
          style={{ height: innerHeight, width: 'auto' }}
          draggable={false}
        />
      </span>
    )
  }

  return (
    <img
      src={src}
      alt="SarojAstra AI"
      className={`block shrink-0 select-none object-contain ${className}`}
      style={{ height: size, width: 'auto' }}
      draggable={false}
    />
  )
}
