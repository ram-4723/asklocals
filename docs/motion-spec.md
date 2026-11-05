# Motion spec

Library: `motion` (Framer Motion). Principles: purposeful, fast, interruptible.

| Token | Value | Use |
|---|---|---|
| dur-fast | 150ms | hover, press |
| dur-base | 240ms | fades, menus |
| dur-slow | 400ms | route, dialogs |
| ease-out | cubic-bezier(.2,.8,.2,1) | enter |
| ease-in | cubic-bezier(.4,0,1,1) | exit |
| spring-snappy | stiffness 500, damping 30 | vote, toggles |
| spring-soft | stiffness 220, damping 26 | cards, layout |

Patterns
- Route change: fade + 8px rise, 240ms.
- Lists: `layout` + 40ms stagger (stagger only the first 8 items).
- Card → detail: shared `layoutId` on the title.
- Skeleton shimmer in CSS, 1.4s linear.
- Toasts: 16px slide + fade. Hero pins: CSS keyframes, not JS.

Rules
- Animate only `transform` and `opacity`.
- `useReducedMotion()` → swap motion for opacity or none; CSS `prefers-reduced-motion` override in tokens.css.
- Never delay input; exits ≤ 200ms.
- Use `LazyMotion` + `domAnimation` to reduce bundle size.
- Check INP with 4x CPU throttling.
