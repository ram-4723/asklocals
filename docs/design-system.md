# Design system

## Personality
Warm, local, trustworthy, a little playful — "a friendly neighbour with a map".

## Colour (design/tokens.css)
- Primary teal 600 `#0F766E`, 500 `#14B8A6` (dark theme primary `#2DD4BF`)
- Accent coral `#F97362` (highlights, verified-local, CTA glow); Sun `#FBBF24` (badges)
- Neutrals: stone scale; dark background `#0C1412`
- Semantic: success `#16A34A`, warning `#D97706`, danger `#DC2626`, info `#2563EB`
Verify every text pair ≥ 4.5:1 in both themes.

## Type
Display: Plus Jakarta Sans 700/800; UI: Inter 400/500/600. Visible interface text has a 14px minimum, including metadata, helper copy, controls, tags and counts. Icon-only controls may visually hide their text labels when the accessible label remains available. Scale (rem): .875, 1, 1.125, 1.25, 1.5, 2, 2.5, 3.5 (hero via `clamp()`). Line height 1.5 body, 1.15 display. Self-host fonts with `font-display: swap`, preload the display weight.

## Layout
Container 1200px; feed 680px + sidebar 320px; mobile bottom nav (Home, Nearby, Ask, Alerts, Me). 4px spacing base. Radius sm 8 / md 12 / lg 16 / xl 24 / full.

## Elevation
Soft teal-tinted shadows (`--shadow-sm/md/lg`). Sticky glass header: `backdrop-blur-md bg-surface/80`.

## Component inventory
Button, IconButton, Input/Textarea/Select (RHF), TagInput, LocationPicker (map + place search), Avatar (+ verified ring), Badge, Chip, Card, QuestionCard, AnswerCard, VoteControl, Tabs, Dialog, Sheet (mobile), Toast, Tooltip, Skeleton, EmptyState, CommandPalette, InfiniteList, MapPreview.

## Signature moments
1. Hero: map illustration with pulsing pins and floating question bubbles.
2. Ask flow: Where → What → Details with live duplicate suggestions.
3. Vote: spring bump + number tick, optimistic.
4. Accepted answer: small confetti burst (reduced motion: static check).
5. Verified-local badge with a hover shine.

## Icons
Lucide React only — see assets/icons/ICONS.md.

## Maps
MapLibre GL JS with free tiles (OpenFreeMap or a MapTiler free tier). Avoid paid Google Maps unless required. Lazy-load the map chunk.
