# Design System

## Direction

A high-trust editorial field guide for a local growth studio. The visual language combines a deep evergreen ink, warm paper, signal lime, and a small coral accent. The site should feel precise, practical, and human rather than like a stock agency template.

## Tokens

- **Ink:** `oklch(0.22 0.035 155)` for the primary brand surface and text.
- **Paper:** `oklch(0.96 0.018 90)` for the main page background.
- **Surface:** `oklch(0.985 0.01 90)` for cards and form surfaces.
- **Signal lime:** `oklch(0.86 0.19 122)` for primary actions and moments of emphasis.
- **Coral:** `oklch(0.68 0.18 38)` for a restrained secondary accent.
- **Muted ink:** `oklch(0.42 0.035 155)` for supporting copy and metadata.
- **Hairline:** `oklch(0.78 0.025 90)` for dividers on the light surface.

## Typography

- **Display:** Bricolage Grotesque, 500–800. Use tight tracking and large, confident line breaks for headlines.
- **Body:** Manrope, 400–700. Keep paragraphs between 60 and 72 characters per line where possible.
- **Utility labels:** Manrope, 600–700, uppercase, with 0.14em tracking.

## Layout

- Content is centered at a maximum of 1180px with generous gutters.
- Sections use a vertical rhythm of 8px increments and alternate between paper and ink surfaces.
- Prefer editorial rows, split sections, and asymmetric project compositions over repeated equal-size cards.
- The hero is a two-column composition on desktop and stacks on small screens.

## Components

- Buttons use a compact rectangular silhouette, clear hover state, and a visible focus ring.
- Links use an arrow icon to reinforce direction without relying on color alone.
- Forms use visible labels, strong contrast, inline error text, and a live status region.
- Decorative grid lines and signal dots support the field-guide direction without becoming visual noise.

## Motion

- Use short 180–260ms transitions with ease-out curves.
- Reveal content on scroll only when motion is allowed.
- Disable nonessential transitions under `prefers-reduced-motion: reduce`.
