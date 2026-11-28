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
4. Verify every prop, hook, and API against the installed types before using it. Do not invent an
   API, and do not add a dependency for something the platform or the repo already solves.
5. Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:design` before calling it done.
6. Run `/frontend-review` on the diff for a second pass.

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

## Hydration and first paint

- The server and the first client render must agree. Never branch on `typeof window` during render;
  use `useSyncExternalStore` with a server snapshot for client-only values.
- Do not put `Date.now()`, `Math.random()`, `crypto.randomUUID()`, or locale-dependent formatting in
  render. Pass server-provided values or pin the locale and time zone.
- `suppressHydrationWarning` is a narrow escape hatch, never a fix. Require a comment explaining the
  exact attribute or text it hides.
- A Suspense fallback is part of the first paint. It must match the resolved control's box, label, and
  accessible name at every breakpoint. `tests/design/fallback-parity.spec.ts` and
  `tests/design/hydration.spec.ts` guard this.

## Identity and keys

- Keys come from stable domain identity, not array position. Index keys are acceptable only for
  static lists that never reorder, insert, or filter.
- Changing a `key` remounts the subtree and destroys its state. Use that deliberately to reset a
  form or widget, not as a side effect.
- Never define a component inside another component. It creates a new type each render and throws
  away DOM state; hoist it or pass props.
- Do not copy props into state just to give a component an identity; use `key` on the boundary.

## Client/server boundaries

- `"use client"` belongs on the smallest interactive leaf. Do not turn a page or layout into a client
  component to use one hook.
- Never import server-only modules, secrets, or Node built-ins into a client graph. Check the import
  path, not just the component.
- Props crossing into a client component must be serializable and minimal. Do not pass functions,
  class instances, or an entire Shopify response when the component needs three fields.
- Keep `NEXT_PUBLIC_*` values public by definition. A secret belongs on the server, never in a
  client bundle, log, or rendered attribute.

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
- Every `<button>` has an explicit `type`. Inside a form, the default is `submit`, which is a common
  accidental double action.
- Give every control a label or `aria-label`; do not use a `<div>` with `onClick` when a `<button>`
  or `<a>` carries the semantics and keyboard behavior.
- Server Actions parse arguments with a module-private `zod` schema before doing any work.
- Validate at boundaries and return a typed failure instead of throwing across the wire.
- Disable submit and show pending state while a mutation is in flight; guard against double submit.
- Use optimistic UI with rollback; do not `router.refresh()` to paper over local state.

## Security

- `dangerouslySetInnerHTML` is only for Shopify HTML that passed `sanitizeShopifyHtml`.
- External links that open a new tab need `rel="noopener noreferrer"`.
- Never interpolate user input into `href`, `src`, or a redirect. Reject or validate protocols.
- Do not persist secrets, tokens, prices, or availability in browser storage as trusted data.
- Treat URL params, search params, webhook bodies, and Server Action arguments as untrusted.

## Performance

- Use `next/image` with reserved dimensions and correct `sizes`; only the LCP image is eager or
  priority. A grid of images is lazy below the first row.
- Keep the client bundle small: direct imports, no barrels, and `next/dynamic` for heavy leaves.
- Animate `transform` and `opacity`, not layout properties. Honor `prefers-reduced-motion`.
- Avoid client waterfalls. Start independent work together and let the server render what it can.

## Working as an AI agent

- Read the existing implementation and its types before writing. Do not invent component props,
  hook return shapes, route handlers, or CSS tokens.
- Do not copy older React/Next patterns: no Pages Router APIs, `next/router`, `next/head`, or
  `next/link` outside `components/ui/link.tsx`.
- Do not add a dependency, script, or abstraction for a one-off. Name the existing stack that fails
  and the measured cost first.
- Do not suppress a lint rule to get green. Fix the cause, or add a one-line justification with the
  narrowest possible disable.
- Do not use `any`, `@ts-ignore`, `as unknown as`, or an empty `catch` to make types or errors go
  away. Fix the boundary and handle the failure.
- Keep the diff focused. Do not rewrite unrelated code, rename files, or reformat whole modules.
- A bug fix needs a regression test. A UI change needs the browser/design check, not just a build.
- Stop and ask when behavior, data ownership, or design intent is ambiguous. A plausible guess is
  worse than a question.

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
| `key={index}` on a reorderable list | Use stable domain identity. |
| Component declared inside another component | Hoist it out of the render. |
| `typeof window`, `Date.now()`, or `Math.random()` in render | Move it behind `useSyncExternalStore` or pass it from the server. |
| `<button>` without an explicit `type` | Use `type="submit"` or `type="button"`. |
| `target="_blank"` without `rel` | Add `rel="noopener noreferrer"`. |
| `any`, `@ts-ignore`, `as unknown as` | Model the real type or validate at the boundary. |
| `import ... from "next/link"` | Use `@/components/ui/link`. |
| Lint disable without a reason | Fix the cause or document the narrow exception. |
| A drive-by rewrite of unrelated files | Keep the diff scoped. |

## Verify

```sh
pnpm lint        # warnings are errors
pnpm typecheck
pnpm test:design
```

Then run `/frontend-review` on the diff.
