---
name: Frontend implementation
description: Use when writing or changing React/Next.js UI in the storefront — components, hooks, state, effects, data fetching, overlays, forms, and navigation. Keeps effects, client boundaries, and hydration honest before review.
license: MIT
---

# Frontend implementation

Use this while writing, not only when auditing. The audit skill judges finished code; this one keeps
the first draft close to the house rules.

## Ground first

1. Read `AGENTS.md` and `docs/FRONTEND-ARCHITECTURE.md`.
2. Prefer Server Components; push `"use client"` to the smallest leaf.
3. Reuse `components/ui`, the design tokens, and `@/components/ui/link`.
4. Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:design` before calling it done.
5. Run `/frontend-review` on the diff for a second pass.

## The effect decision tree

Before writing `useEffect`, answer these in order:

| Question | If yes |
| --- | --- |
| Is the value derived from props or state? | Compute it during render. |
| Is it caused by a user action? | Put it in the event handler. |
| Is it resetting state when a prop or id changes? | Use `key` on the child, or lift the state. |
| Is it synchronizing with an external system (DOM listener, subscription, timer, analytics, cookie)? | Use an effect; subscribe once and return cleanup. Use `useSyncExternalStore` for external stores. |
| Is it first-paint data? | Fetch on the server (RSC, route handler, cached `get*`). Do not start a client fetch in an effect. |
| Is it a chain of state updates? | Consolidate in the event or a reducer. |
| Is it a client-only hydration guard? | Use `useSyncExternalStore` with a server snapshot. See `components/analytics/shopify-client.tsx`. A documented `oxlint-disable-next-line react/set-state-in-effect` is the last resort. |

If none apply, do not write the effect.

### Effect rules

- An effect synchronizes with something outside React. If it only moves React state around, it is the
  wrong tool.
- Never pass an async function to `useEffect`; define it inside and `void` it, with cancellation.
- Dependency arrays are contracts. No empty array that reads props or state.
- Clean up every subscription, timer, observer, and animation frame.
- Animate with CSS (`animate-in`, transitions), not state plus an effect.
- Do not use a `mounted` boolean to decide whether to render when `useSyncExternalStore` can answer.

### State rules

- Derive, don't mirror.
- Lazy-initialize expensive state.
- Use functional updates when the next value depends on the previous.
- Reset with `key`; never sync props into state in an effect.
- Use `startTransition` / `useDeferredValue` for non-urgent updates, and `useOptimistic` for
  optimistic UI.
- Refs hold values that do not render; state holds values that do.
- Subscribe to the smallest external-store slice.

## Data and streaming

- Server Components read data; client components receive the smallest serializable props.
- Start independent promises together and wrap slow regions in `Suspense`.
- Do not add `loading.tsx`; follow the route `Suspense` plus exported skeleton pattern.
- **A Suspense fallback is a layout and semantics contract.** It must match the resolved control at
  every breakpoint: same box, same visible label, same accessible name. The cart fallback once
  rendered an icon-only placeholder for a resolved desktop `BAG` chip, so a slow first load flashed
  the icon before the text. `tests/design/fallback-parity.spec.ts` guards that class of regression.
- Avoid client waterfalls. If a client fetch is unavoidable, give it pending, error, and empty states.

## Events, forms, and mutations

- User actions belong in handlers, not effects.
- Server Actions parse arguments with a module-private `zod` schema before doing any work.
- Validate at boundaries and return a typed failure instead of throwing across the wire.
- Use optimistic UI with rollback; do not `router.refresh()` to paper over local state.

## Accessibility

- Prefer semantic elements; add ARIA only when native semantics cannot express the pattern.
- Every control has an accessible name; icon-only controls use `aria-label`.
- Escape closes overlays and returns focus; trap focus in dialogs and drawers.
- Targets are at least 36px; honor `prefers-reduced-motion`.
- Announce async updates through a live region.

## Red flags

| Smell | Fix |
| --- | --- |
| `useEffect(() => setState(...), [prop])` | Derive during render or reset with `key`. |
| `useEffect` fetching first-paint data | Move it to an RSC or a cached server function. |
| `useEffect` reacting to a click | Move it into the handler. |
| `useEffect` with `[]` but reading props or state | Add honest deps or restructure. |
| `async () =>` passed to `useEffect` | Define an inner async function and cancel. |
| `mounted` boolean to gate rendering | `useSyncExternalStore` with a server snapshot. |
| `setState` in a rAF or animation effect | CSS animation or transition. |
| Fallback with a different shape than the loaded UI | Match markup, size, label, and accessible name. |

## Verify

```sh
pnpm lint        # warnings are errors
pnpm typecheck
pnpm test:design
```

Then run `/frontend-review` on the diff.
