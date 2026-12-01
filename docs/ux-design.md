# UI/UX and design system

**Owner:** Milisen Narváez.

## Unit 5 coverage

| Topic | Implementation |
| --- | --- |
| Responsive/adaptive | Mobile cards become tablet/desktop tables; responsive grids |
| Mobile-first | Base classes target small screens; `md:`/`lg:` add layout; bottom mobile navigation and desktop sidebar |
| Functional minimalism | Clear type hierarchy and at most two main actions per screen |
| Dark mode | Zustand `persist`, root `.dark` class and initialization before paint |
| Microinteractions | Skeletons, pending buttons, toasts and reduced-motion support |
| Accessibility/inclusion | Labels, keyboard focus, status text and live announcements |
| Design system | Tailwind v4 `@theme` tokens and shared `src/components/ui` primitives |
| AI-assisted interface | `/demo/ai`, optional Gemini and labeled rules fallback |

PWA is excluded by the assignment.

## Tokens and components

`src/app/globals.css` defines institutional blue (`--color-brand-700: #114068`), primary text (`#1e2b37`), muted text (`#52606d`), semantic danger/success/warning colors, card/control radii (0.75rem/0.5rem) and 44 px touch controls. Shared primitives include Button, Input, Select, Card, Table, Pagination, Alert, Badge, Skeleton, Modal and Toast, plus navigation and theme controls.

## Accessibility checks

Target WCAG 2.2 AA: text contrast at least 4.5:1, labels associated with inputs, required markers, `aria-invalid` and described errors, `role="alert"`, visible focus, skip link, keyboard-operable dialogs, current-page indication and non-color status cues. Touch targets aim for 44 px, above the 24 px minimum target. Tables have captions, hidden accessible labels and toast live regions. Honor `prefers-reduced-motion`.

Validate with keyboard-only navigation (Tab, Shift+Tab, arrows, Enter, Escape), browser accessibility inspection, axe/Lighthouse and a screen reader such as NVDA or VoiceOver. These are review procedures; a complete conformance audit is not claimed without recorded results.

## AI limitations

The performance comment is advisory and can be wrong. It does not decide grades. The server uses Gemini only when configured and otherwise returns a rules-based analysis; response `source` is `ai` or `rules`. Provider requests must exclude identifying personal data. Course summaries use `midterm1`, `midterm2` and `absences`. Display source and limitations to the user.

## Defense prompts

Mobile-first means adding larger-screen improvements to a small-screen baseline. Persisted theme is a browser preference, while server records belong to TanStack Query. Tokens keep styling consistent across roles. Chakra and MUI stay in isolated demos so the core uses the shared Tailwind-based design system.
