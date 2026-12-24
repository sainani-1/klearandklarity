/**
 * The Klear And Klarity logo. The image sits on a light plate so it stays legible
 * whatever colours the artwork uses.
 */
export default function Logo({ size = 'md', showText = true, className = '' }) {
  const box = { sm: 'h-10 w-10', md: 'h-12 w-12', lg: 'h-16 w-16' }[size] ?? 'h-12 w-12'
  const text = { sm: 'text-base', md: 'text-lg', lg: 'text-2xl' }[size] ?? 'text-lg'

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span
        className={`${box} flex shrink-0 items-center justify-center overflow-hidden rounded-full
                    border border-white/60 bg-[#f4f1e9] shadow-[0_0_0_3px_rgba(228,170,85,0.16)]`}
      >
        <img src="/logo.jpeg" alt="Klear And Klarity logo" className="h-[88%] w-[88%] rounded-full object-contain" />
      </span>
      {showText && (
        <span className={`${text} theme-logo-text font-bold leading-tight tracking-tight`}>
          Klear <span className="theme-logo-accent">And Klarity</span>
        </span>
      )}
    </span>
  )
}
