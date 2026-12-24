export const THEMES = [
  { key: 'nocturne', name: 'Nocturne Amber', mode: 'dark', colors: ['#0b0e12', '#e4aa55', '#f1f0eb'] },
  { key: 'midnight-cyan', name: 'Midnight Cyan', mode: 'dark', colors: ['#081116', '#42d3c8', '#e9ffff'] },
  { key: 'graphite-lime', name: 'Graphite Lime', mode: 'dark', colors: ['#101311', '#b8df55', '#f0f4ed'] },
  { key: 'ink-coral', name: 'Ink Coral', mode: 'dark', colors: ['#151112', '#ff8068', '#fff1ed'] },
  {
    key: 'deep-ocean',
    name: 'Ocean Mist',
    mode: 'dark',
    colors: ['#15283a', '#6fc2e9', '#edf8ff'],
    surfaces: { deep: '#102235', surface: '#20394d', raised: '#294b63' },
  },
  { key: 'plum-gold', name: 'Plum Gold', mode: 'dark', colors: ['#17101b', '#e7b45d', '#fff4df'] },
  { key: 'forest-mint', name: 'Forest Mint', mode: 'dark', colors: ['#0b1511', '#70d6a2', '#e9fff1'] },
  { key: 'slate-violet', name: 'Slate Violet', mode: 'dark', colors: ['#101018', '#a99af5', '#f2efff'] },
  { key: 'carbon-blue', name: 'Carbon Blue', mode: 'dark', colors: ['#0d1118', '#74a9e8', '#eef5ff'] },
  { key: 'espresso', name: 'Espresso', mode: 'dark', colors: ['#17110e', '#d99b67', '#fff1e6'] },
  { key: 'black-rose', name: 'Black Rose', mode: 'dark', colors: ['#160d12', '#ec759d', '#ffedf4'] },
  { key: 'night-sky', name: 'Night Sky', mode: 'dark', colors: ['#0b1020', '#91a7ff', '#f0f3ff'] },
  { key: 'terminal', name: 'Terminal', mode: 'dark', colors: ['#08100c', '#72e59a', '#e7ffed'] },
  { key: 'charcoal-saffron', name: 'Charcoal Saffron', mode: 'dark', colors: ['#121211', '#f0b64b', '#fff6df'] },
  { key: 'aurora-teal', name: 'Aurora Teal', mode: 'dark', colors: ['#091719', '#67ddd2', '#eaffff'] },
  { key: 'mono-dark', name: 'Mono Dark', mode: 'dark', colors: ['#111111', '#eeeeee', '#f7f7f7'] },
  { key: 'paper-ink', name: 'Paper & Ink', mode: 'light', colors: ['#f3efe7', '#1e4fd8', '#171717'] },
  { key: 'warm-studio', name: 'Warm Studio', mode: 'light', colors: ['#f7f1e9', '#be5f38', '#24201d'] },
  { key: 'cloud-blue', name: 'Cloud Blue', mode: 'light', colors: ['#edf5fb', '#2476b9', '#152638'] },
  { key: 'sage-paper', name: 'Sage Paper', mode: 'light', colors: ['#edf3ed', '#347b62', '#17251e'] },
  { key: 'lavender-mist', name: 'Lavender Mist', mode: 'light', colors: ['#f3f0fb', '#7653bd', '#211b33'] },
  { key: 'rosewater', name: 'Rosewater', mode: 'light', colors: ['#fff1f1', '#c34d63', '#32151c'] },
  { key: 'sandstone', name: 'Sandstone', mode: 'light', colors: ['#f5eee3', '#a4632d', '#2a1d14'] },
  { key: 'ice-mint', name: 'Ice Mint', mode: 'light', colors: ['#eaf7f4', '#1f8b78', '#102a26'] },
  { key: 'lemon-cream', name: 'Lemon Cream', mode: 'light', colors: ['#fffbe5', '#a06c00', '#2d2511'] },
  { key: 'skyline', name: 'Skyline', mode: 'light', colors: ['#edf2ff', '#3d5fc4', '#17203d'] },
  { key: 'terracotta', name: 'Terracotta', mode: 'light', colors: ['#fbefe9', '#b64e35', '#2b1813'] },
  { key: 'olive-grove', name: 'Olive Grove', mode: 'light', colors: ['#f1f2e9', '#6a7524', '#252817'] },
  { key: 'cobalt-white', name: 'Cobalt White', mode: 'light', colors: ['#f5f8ff', '#2456d6', '#142044'] },
  { key: 'peach-milk', name: 'Peach Milk', mode: 'light', colors: ['#fff3eb', '#d66f41', '#331c15'] },
  { key: 'lilac-slate', name: 'Lilac Slate', mode: 'light', colors: ['#f1f0f7', '#695ca8', '#252039'] },
  { key: 'mint-charcoal', name: 'Mint Charcoal', mode: 'light', colors: ['#edf7f1', '#2f8060', '#17271f'] },
  { key: 'butter-black', name: 'Butter Black', mode: 'light', colors: ['#fff8d8', '#8b6500', '#2b2410'] },
  { key: 'misty-red', name: 'Misty Red', mode: 'light', colors: ['#fff2f3', '#bd3c4d', '#331419'] },
  { key: 'arctic', name: 'Arctic', mode: 'light', colors: ['#f0f7fa', '#2b829e', '#132630'] },
  { key: 'mono-light', name: 'Mono Light', mode: 'light', colors: ['#f5f5f5', '#222222', '#171717'] },
]

export const DEFAULT_THEME = THEMES[0]

export function findTheme(key) {
  return THEMES.find((theme) => theme.key === key) || DEFAULT_THEME
}

export function applyTheme(key) {
  const theme = findTheme(key)
  const [background, accent, foreground] = theme.colors
  const root = document.documentElement
  root.dataset.theme = theme.key
  root.style.colorScheme = theme.mode
  root.style.setProperty('--paper', background)
  root.style.setProperty('--paper-deep', theme.surfaces?.deep || (theme.mode === 'dark' ? '#111820' : '#e8e2d8'))
  root.style.setProperty('--ink', foreground)
  root.style.setProperty('--muted', theme.mode === 'dark' ? '#99a3af' : '#667080')
  root.style.setProperty('--line', theme.mode === 'dark' ? 'rgba(255,255,255,.14)' : 'rgba(20,25,35,.14)')
  root.style.setProperty('--electric', accent)
  root.style.setProperty('--acid', accent)
  root.style.setProperty('--coral', accent)
  root.style.setProperty('--sky', theme.mode === 'dark' ? '#253341' : '#e5edf7')
  root.style.setProperty('--surface', theme.surfaces?.surface || (theme.mode === 'dark' ? '#141a21' : '#fffdf9'))
  root.style.setProperty('--surface-raised', theme.surfaces?.raised || (theme.mode === 'dark' ? '#1b232c' : '#ffffff'))
  root.style.setProperty('--theme-on-accent', theme.mode === 'dark' ? '#17130d' : '#ffffff')
  return theme
}
