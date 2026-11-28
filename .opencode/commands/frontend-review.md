---
description: Review the current frontend diff against the storefront's React/Next.js standards
agent: plan
---

Review the current frontend change set for correctness, React/Next.js practice, accessibility, and
effect hygiene.

Target: $ARGUMENTS

1. Load the `frontend-implementation` skill and the `frontend-code-audit` skill. If the skill tool
   cannot find them, read `.agents/skills/frontend-implementation/SKILL.md` and
   `.agents/skills/frontend-code-audit/SKILL.md`.
2. Establish the scope. If no target is given, use `git status --short`, `git diff --stat`,
   `git diff`, and `git diff --cached`.
3. Read each changed file and enough surrounding code to verify every finding.
4. Pay special attention to:
   - `useEffect` used for derived state, event responses, prop resets, or initial data;
   - dependency arrays, cleanup, and state set inside effects;
   - keys, nested component definitions, and `key`-driven remounts;
   - hydration: `typeof window`, randomness, time, locale formatting, and fallback parity;
   - explicit button types, labels, nested interactive elements, and restricted Next imports;
   - `any`, `@ts-ignore`, `as unknown as`, empty catches, and lint suppressions without a reason;
   - server/client boundaries, secrets, serializable props, and client bundle growth;
   - keyboard paths, focus return, accessible names, and 36px targets.
5. Report findings ordered by severity. Each finding names `file:line`, the evidence, and the
   concrete fix. Say "no findings" when the diff is clean. Do not edit files.
