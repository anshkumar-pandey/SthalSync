---
name: "SthalSync Aurora Glass"
description: "Aurora Glassmorphism design system for SthalSync — urban parking discovery, navigation, and management in Nagpur, supporting both Dark and Light themes."
---

## Overview

SthalSync Aurora Glass is a premium mobility-technology design system built for **SthalSync** ("Find Parking. Move Smarter.") in Nagpur, Maharashtra, India. It combines deep atmospheric surfaces (in dark mode) and crisp mint-tinted surfaces (in light mode) with semi-transparent glassmorphic cards, softly illuminated 1px borders, controlled multicolour lighting, and clear typographic hierarchy.

The visual balance follows a **70 / 20 / 10** distribution: approximately 70% neutral surfaces, 20% lightly tinted glass surfaces, and 10% strong accent colour so the interface feels calm, trustworthy, and engineered rather than overly saturated.

## Colors

The colour system pairs a primary **Emerald / Teal** brand identity with three purposeful secondary accents: **Electric Blue** for maps and navigation, **Soft Violet** for saved locations and analytics, and **Warm Amber** for administrative operations and alerts.

- **Emerald (Primary):** Brand identity, active navigation highlights, and primary calls to action.
- **Electric Blue (Secondary):** Map routes, spatial markers, and turn-by-turn navigation cues.
- **Soft Violet (Tertiary):** Saved locations, driver preferences, and analytical insights.
- **Warm Amber (Operations):** Administrative tools, resource management, and operational highlights.

```yaml
colors:
  brand-emerald: "#10D6A0"
  brand-blue: "#35B8FF"
  brand-violet: "#A66CFF"
  brand-amber: "#FFBD59"
  light:
    primary: "#006C4F"
    on-primary: "#FFFFFF"
    primary-container: "#10B981"
    on-primary-container: "#002116"
    secondary: "#1F6FB8"
    on-secondary: "#FFFFFF"
    secondary-container: "#D8EEFF"
    on-secondary-container: "#00344D"
    tertiary: "#6D46B2"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#ECDCFF"
    on-tertiary-container: "#280057"
    amber: "#9A5F12"
    on-amber: "#FFFFFF"
    amber-container: "#FFF0D6"
    on-amber-container: "#3D2200"
    background: "#F5FAF7"
    on-background: "#172B21"
    surface: "#F5FAF7"
    on-surface: "#172B21"
    surface-container-low: "#FBFDFC"
    surface-container: "#EDF6F0"
    surface-container-high: "#E2EFE7"
    on-surface-variant: "#4D5E53"
    outline: "#64756A"
    outline-variant: "#C7D9CE"
  dark:
    primary: "#10D6A0"
    on-primary: "#002B1E"
    primary-container: "#00513A"
    on-primary-container: "#BCFFE0"
    secondary: "#35B8FF"
    on-secondary: "#00253A"
    secondary-container: "#004C6E"
    on-secondary-container: "#C9E6FF"
    tertiary: "#A66CFF"
    on-tertiary: "#1E0045"
    tertiary-container: "#430089"
    on-tertiary-container: "#ECDCFF"
    amber: "#FFBD59"
    on-amber: "#2E1900"
    amber-container: "#4A2B00"
    on-amber-container: "#FFE8C4"
    background: "#080F17"
    on-background: "#F4F8FC"
    surface: "#080F17"
    on-surface: "#F4F8FC"
    surface-container-low: "#101B27"
    surface-container: "#142230"
    surface-container-high: "#1B2C3D"
    on-surface-variant: "#AAB8C8"
    outline: "#7D8FA3"
    outline-variant: "#26384B"
```

## Typography

SthalSync uses **Wix Madefor Display** for geometric, high-impact headlines, **Instrument Sans** for crisp, legible UI and body copy, and **Source Code Pro** for technical metadata, coordinates, and status tags. Every display and headline token above `32px` includes a dedicated `-mobile` counterpart.

```yaml
typography:
  display-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 64px
    fontWeight: 700
    lineHeight: 70px
    letterSpacing: -1.5px
  display-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.75px
  headline-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.75px
  headline-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Wix Madefor Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.25px
```

## Layout & Spacing

The layout uses a **Fixed-Max-Width 12-Column Grid** (`max-w-7xl`, 1280px container) on desktop with `24px`–`32px` gutters, collapsing to balanced 2-column or stacked sections on tablet (`768px`–`1023px`) and a single-column **Fluid Grid** on mobile (`390px`) with `16px`–`20px` horizontal page margins. All spacing follows a strict `4px` / `8px` rhythmic scale.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section-sm: 48px
  section-lg: 80px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is conveyed through **Aurora Glassmorphism**: layered translucent surfaces with `backdrop-blur-xl`, soft 1px illuminated borders (`border-dark-outline-variant` in dark mode, `border-light-outline-variant` in light mode), and subtle inner top-edge highlights. In dark mode, atmospheric radial aurora washes (emerald, electric blue, and violet at low opacity) sit behind neutral glass cards without overwhelming text contrast. In light mode, frosted white-mint glass panels use soft diffused shadows and subtle tinted borders.

## Shapes

Rounded pill capsules (`full`) define the floating navigation bar, location badges, theme toggle, and primary action buttons. Feature cards, map containers, and showcase frames use generous `lg` (`16px`) and `xl` (`24px`) radii, stepping inner icon badges down to `md` (`12px`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is restrained, smooth, and purposeful. Hovering a feature card lifts it gently (`translateY(-2px)`) and brightens its border illumination. Floating navigation pills and theme switches transition smoothly without layout shifts. All animations honour `prefers-reduced-motion: reduce`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  card-hover:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Confident, clear, grounded, and practical. Avoid buzzwords ("revolutionise", "seamlessly") and fabricated statistics or live-availability claims.
- **Capitalisation:** Title Case for primary hero headlines and navigation items; Sentence case for supporting descriptions, feature body copy, and labels.
- **Terminology:** Always refer to the city as **Nagpur** (or **Nagpur, Maharashtra, India**), and keep platform roles distinct: **Driver** (discover, review, save, navigate) and **Admin** (manage resources, review operational information, maintain records).
- **Action Labels:** Verb-first, clear outcomes (`Explore Parking`, `See How It Works`, `Open Driver View`, `Explore Nagpur Locations`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
