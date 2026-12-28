# Design Guide: Kangaroo Soft Playful

The current visual direction for PTE Study. If it conflicts with `legacy/`, this guide wins.

## References

| File | Use |
|---|---|
| `references/01-mascot-anchor.png` | Master mascot. Keep its proportions and look in every variant. |
| `references/02-illustration-guide.png` | Mascot poses by situation |
| `references/03-ui-style-board.png` | Component style |
| `references/04-desktop-mockup.png` | Page layout |

These images are references only. Do not use them as interface assets.

## Rules

- **Type:** Nunito for headings and buttons, Inter for body text at 16px.
- **Color:** white or very light green background, dark green buttons, one pastel per skill. No purple-blue gradients or glass effects.
- **Shape:** 16–24px radius, 8px spacing grid, main buttons at least 48px high.
- **Mascot:** supports the page and never competes with the main button.
- **Accessibility:** WCAG AA contrast, visible keyboard focus, reduced-motion support.
- **Data:** show real data only. Never hardcode numbers from the mockup.

## Where things live

| Item | Path |
|---|---|
| Color tokens | `docs/design/design-tokens.json`, `frontend/tailwind.config.js` |
| Shared styles and animation | `frontend/src/index.css` |
| Mascot images | `frontend/public/kangaroo/` |
| Question type icons | `frontend/src/pages/SkillPage.tsx` |

## Behavior to preserve

- After email sign-up, users go to the sign-in page. The email is filled in; the password is not.
- Submitting a mock test sends every current answer. A late autosave or a second submit must not overwrite a finished result.
- If Speaking is still being scored, the server keeps the answers and returns 409 so the user can submit again.
- Question numbers follow the full list, before filters and paging.

Progress notes: [HANDOFF_UI_QA.md](../HANDOFF_UI_QA.md)
