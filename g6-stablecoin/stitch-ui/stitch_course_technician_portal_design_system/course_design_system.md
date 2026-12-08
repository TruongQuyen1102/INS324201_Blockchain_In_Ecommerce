---
name: "Course — Technician Portal"
description: "Coursera-inspired, minimalist light-mode design system for the Course ERC-20 Stablecoin payment gateway Technician administration portal."
---

## Overview

The **Course Technician Portal** design system establishes a clean, high-trust, Coursera-inspired administrative interface for system administrators and blockchain operations engineers. Built on generous whitespace, a crisp `#FFFFFF` canvas, and a disciplined 16-token color palette anchored by Primary Blue (`#0056D2`) and Navy Blue (`#002761`), the system balances authoritative technical clarity with approachable, modern minimalism.

All authenticated application screens use a 1440px desktop layout with a fixed left sidebar navigation menu (240px–260px width, clean White `#FFFFFF` or Navy `#002761` style with Primary Blue `#0056D2` active state) containing Dashboard, Payment Gateway Management, User Management, Chat & Messages, Notifications, Profile, and Logout.

## Colors

Strictly 16 color tokens define the entire palette across all Technician Portal screens. Never introduce unapproved hex values or decorative gradients.

- **Primary Colors:** Primary (`#0056D2`) drives primary actions, active navigation states, links, and course pricing; Hover / Dark Blue (`#0048B0`) handles interactive hover states; Light Blue (`#E3EEFF`) provides soft active-state highlights and subtle callout tints.
- **Secondary Colors:** Navy Blue (`#002761`) anchors display headlines, H1 titles, and brand wordmarks; Slate Blue (`#48546E`) styles navigation labels and secondary metadata; Ice Blue (`#F3F8FF`) provides gentle surface tinting for grouped panels.
- **Neutral Colors:** Pure White (`#FFFFFF`) forms the primary page and card surface; Light Gray (`#F5F5F5`) provides subtle recessed surfaces; Border Gray (`#DAE1ED`) defines crisp 1px dividers and card outlines; Medium Gray (`#757575`) carries captions and technical specs; Dark Gray (`#1F1F1F`) renders primary body text and section headings; Black (`#000000`) is reserved for high-emphasis contrast where needed.
- **Semantic Colors:** Success (`#1B8057`), Warning (`#F28100`), Error (`#D32F2F`), and Information (`#0056D2`) communicate system health, worker heartbeats, RPC status, and transaction states—never used decoratively.

```yaml
colors:
  primary: "#0056D2"
  on-primary: "#FFFFFF"
  primary-hover: "#0048B0"
  primary-light: "#E3EEFF"
  navy-blue: "#002761"
  slate-blue: "#48546E"
  ice-blue: "#F3F8FF"
  white: "#FFFFFF"
  light-gray: "#F5F5F5"
  border-gray: "#DAE1ED"
  medium-gray: "#757575"
  dark-gray: "#1F1F1F"
  black: "#000000"
  success: "#1B8057"
  on-success: "#FFFFFF"
  warning: "#F28100"
  on-warning: "#1F1F1F"
  error: "#D32F2F"
  on-error: "#FFFFFF"
  info: "#0056D2"
  on-info: "#FFFFFF"
```

## Typography

**Source Sans Pro** is the sole font family across the entire Course Technician Portal, ensuring crisp legibility for both administrative controls and dense blockchain telemetry. All numeric figures, wallet balances, block heights, and prices use `tabular-nums` alignment.

```yaml
typography:
  display-hero:
    fontFamily: "Source Sans 3"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 58px
    letterSpacing: -0.5px
  display-hero-mobile:
    fontFamily: "Source Sans 3"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  h1-page:
    fontFamily: "Source Sans 3"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 45px
    letterSpacing: -0.25px
  h1-page-mobile:
    fontFamily: "Source Sans 3"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 35px
    letterSpacing: -0.2px
  h2-section:
    fontFamily: "Source Sans 3"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
  h3-subsection:
    fontFamily: "Source Sans 3"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 34px
  h4-card:
    fontFamily: "Source Sans 3"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
  body-text:
    fontFamily: "Source Sans 3"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
  button-text:
    fontFamily: "Source Sans 3"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
  nav-text:
    fontFamily: "Source Sans 3"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 22px
  subtitle-sm:
    fontFamily: "Source Sans 3"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
  spec-caption:
    fontFamily: "Source Sans 3"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
  caption-text:
    fontFamily: "Source Sans 3"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
  badge-pill:
    fontFamily: "Source Sans 3"
    fontSize: 11px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.5px
  course-price:
    fontFamily: "Source Sans 3"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 31px
```

## Layout & Spacing

The application targets a **1440px desktop viewport** built on a strict **8-point grid spacing** scale. Authenticated screens feature a fixed left sidebar (240px–260px) paired with a fluid main workspace framed by generous outer margins (`48px`–`64px` on style guide views, `32px` on operational dashboards).

```yaml
spacing:
  grid-xs: 4px
  grid-sm: 8px
  grid-md: 16px
  grid-lg: 24px
  grid-xl: 32px
  section-gap: 48px
  page-margin: 64px
```

## Elevation & Depth

Elevation relies on **clean flat surfaces and crisp 1px borders (`#DAE1ED`)** rather than heavy drop shadows. Light swatches, cards, and data tables sit on `#FFFFFF` with subtle `#DAE1ED` outlines, using `#F3F8FF` (Ice Blue) or `#F5F5F5` (Light Gray) fills to separate secondary regions without visual clutter.

## Shapes

Corner radii are disciplined and predictable: `6px` on compact pill badges, `8px` on buttons and form inputs, `12px` on cards and color swatches, and `9999px` for circular avatars or status dots.

```yaml
rounded:
  pill: 6px
  DEFAULT: 8px
  card: 12px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp, immediate, and functional—never decorative. Button hovers and navigation state transitions complete in `120ms` using `ease-out`, while modal or drawer entrances decelerate smoothly over `200ms`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is **precise, technical, and operational**, written for blockchain operations engineers and system administrators.

- **Tone:** Direct, calm, and factual—avoid marketing hype or vague filler.
- **Capitalisation:** Title Case for page headings, navigation items, and primary button labels (`Trigger Manual Sweep`, `Save Config`); sentence case for descriptions, alerts, and technical captions.
- **Numbers & Telemetry:** Always format currency with explicit units (`$49.00 USD / 49.00 USDC`), block confirmations (`Confirmed after 40 Ethereum blocks`), and relative heartbeats (`Last heartbeat 12 seconds ago`) using `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
