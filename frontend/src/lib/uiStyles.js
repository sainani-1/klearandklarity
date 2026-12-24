export const UI_STYLES = [
  { key: 'nocturne-editorial', name: 'Nocturne Editorial', description: 'The current refined layout with cinematic spacing and quiet depth.', icon: '◒' },
  { key: 'glass-atlas', name: 'Glass Atlas', description: 'Layered translucent panels, floating navigation and soft glass depth.', icon: '◇' },
  { key: 'studio-grid', name: 'Studio Grid', description: 'Structured dashboard blocks with sharp alignment and editorial rhythm.', icon: '▦' },
  { key: 'soft-orbit', name: 'Soft Orbit', description: 'Rounded, airy surfaces with gentle movement and friendly proportions.', icon: '◌' },
  { key: 'terminal-console', name: 'Terminal Console', description: 'Dense information layout with monospace labels and command-center energy.', icon: '>_' },
  { key: 'magazine-cut', name: 'Magazine Cut', description: 'Large headlines, offset sections and strong print-inspired composition.', icon: '✦' },
  { key: 'compact-ops', name: 'Compact Ops', description: 'High-density admin-first layout for scanning many records quickly.', icon: '≡' },
  { key: 'quiet-gallery', name: 'Quiet Gallery', description: 'Minimal chrome, generous breathing room and gallery-like content blocks.', icon: '□' },
]

export const DEFAULT_UI_STYLE = UI_STYLES[0]

export function findUiStyle(key) {
  return UI_STYLES.find((style) => style.key === key) || DEFAULT_UI_STYLE
}

export function applyUiStyle(key) {
  const style = findUiStyle(key)
  document.documentElement.dataset.uiStyle = style.key
  return style
}
