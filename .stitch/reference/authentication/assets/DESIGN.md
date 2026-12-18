---
name: "SthalSync — Urban Parking Intelligence"
description: "An architectural, cartography-first design system pairing Syne display typography, Manrope interface sans, and IBM Plex Mono telemetry with precision cobalt and emerald signal tokens across light and dark modes."
---

## Overview

SthalSync is a spatial urban mobility and parking intelligence platform built for drivers navigating dense metropolitan districts. The visual language is **Chamfered Instrument**: it rejects generic rounded SaaS cards, decorative gradients, and frosted glass in favor of crisp 1px structural keylines, flat tonal surface stepping, and high-legibility cartographic hierarchy. Every surface reads like a calibrated geospatial instrument—authoritative, calm under time pressure, and transparent about verification confidence.

## Colors

The palette pairs **Precision Cobalt** (`#0037B0` light / `#B7C4FF` dark) for active selection, navigation routes, and primary actions with **Emerald Signal** (`#006A61` light / `#6BD8CB` dark) for verified available parking. Dark mode uses deep oceanic slate (`#031427` to `#26364A`) rather than pure black, preventing text halation and preserving map contrast.

- **Status Semantics:** Available bays use Emerald Signal (`available`), occupied bays use Slate Neutral (`occupied`), unverified or stale telemetry uses Amber Caution (`unknown`), and permit-only or no-parking zones use Crimson Alert (`restricted`). Never present an `unknown` zone as legally confirmed.
- **Map Surfaces:** Cartographic canvas grounds sit one tonal step below floating instrument panels so road networks, blocks, and markers maintain figure-ground separation.

```yaml
colors:
  brand-cobalt: "#1D4ED8"
  brand-emerald: "#0D9488"
  light:
    primary: "#0037B0"
    on-primary: "#FFFFFF"
    primary-container: "#1D4ED8"
    on-primary-container: "#CAD3FF"
    secondary: "#006A61"
    on-secondary: "#FFFFFF"
    secondary-container: "#86F2E4"
    on-secondary-container: "#006F66"
    tertiary: "#7F2500"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#A73400"
    on-tertiary-container: "#FFC9B7"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F8F9FF"
    on-background: "#0B1C30"
    surface: "#F8F9FF"
    surface-dim: "#CBDBF5"
    surface-bright: "#F8F9FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#EFF4FF"
    surface-container: "#E5EEFF"
    surface-container-high: "#DCE9FF"
    surface-container-highest: "#D3E4FE"
    on-surface: "#0B1C30"
    surface-variant: "#E0E1F4"
    on-surface-variant: "#434655"
    outline: "#747686"
    outline-variant: "#C4C5D7"
    inverse-surface: "#213145"
    inverse-on-surface: "#EAF1FF"
    inverse-primary: "#B7C4FF"
    available: "#047857"
    on-available: "#FFFFFF"
    available-container: "#D1FAE5"
    on-available-container: "#064E3B"
    occupied: "#475569"
    on-occupied: "#FFFFFF"
    occupied-container: "#E2E8F0"
    on-occupied-container: "#1E293B"
    unknown: "#B45309"
    on-unknown: "#FFFFFF"
    unknown-container: "#FEF3C7"
    on-unknown-container: "#78350F"
    restricted: "#B91C1C"
    on-restricted: "#FFFFFF"
    restricted-container: "#FEE2E2"
    on-restricted-container: "#7F1D1D"
  dark:
    primary: "#B7C4FF"
    on-primary: "#002682"
    primary-container: "#1D4ED8"
    on-primary-container: "#CAD3FF"
    secondary: "#6BD8CB"
    on-secondary: "#003732"
    secondary-container: "#29A195"
    on-secondary-container: "#001D1A"
    tertiary: "#FFB59C"
    on-tertiary: "#5C1900"
    tertiary-container: "#A73400"
    on-tertiary-container: "#FFC9B7"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#031427"
    on-background: "#D3E4FE"
    surface: "#031427"
    surface-dim: "#031427"
    surface-bright: "#2A3A4F"
    surface-container-lowest: "#000F21"
    surface-container-low: "#0B1C30"
    surface-container: "#102034"
    surface-container-high: "#1B2B3F"
    surface-container-highest: "#26364A"
    on-surface: "#D3E4FE"
    surface-variant: "#434655"
    on-surface-variant: "#C4C5D7"
    outline: "#8E90A0"
    outline-variant: "#434655"
    inverse-surface: "#D3E4FE"
    inverse-on-surface: "#213145"
    inverse-primary: "#2151DA"
    available: "#34D399"
    on-available: "#022C22"
    available-container: "#064E3B"
    on-available-container: "#A7F3D0"
    occupied: "#94A3B8"
    on-occupied: "#0F172A"
    occupied-container: "#1E293B"
    on-occupied-container: "#CBD5E1"
    unknown: "#FBBF24"
    on-unknown: "#451A03"
    unknown-container: "#451A03"
    on-unknown-container: "#FDE68A"
    restricted: "#F87171"
    on-restricted: "#450A0A"
    restricted-container: "#450A0A"
    on-restricted-container: "#FECACA"
```

## Typography

A three-voice typographic system balances editorial authority with split-second geospatial legibility:

- **Display & Brand (`Syne`):** Geometric, wide-stanced display face reserved for the SthalSync wordmark, district headers, and zone titles.
- **Interface & Body (`Manrope`):** Crisp neo-grotesk with open apertures for search inputs, inspector metadata, and navigation controls.
- **Telemetry & Coordinates (`IBM Plex Mono`):** Strictly `tabular-nums` monospace for distances (`340 m`), ETAs (`4 min`), verification confidence (`94%`), bay counts, and timestamps (`2m ago`).

```yaml
typography:
  display-lg:
    fontFamily: "Syne"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Syne"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Syne"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.35px
  headline-md:
    fontFamily: "Syne"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Manrope"
    fontSize: 15px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Manrope"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Manrope"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Manrope"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Manrope"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-lg:
    fontFamily: "IBM Plex Mono"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.3px
  mono-md:
    fontFamily: "IBM Plex Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "IBM Plex Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
```

## Layout & Spacing

A strict **4px base grid** governs every spatial decision.

- **Desktop (1440×900):** Fixed-viewport spatial workstation. A 64px left vertical navigation rail anchors primary destinations, paired with a 56px top contextual telemetry bar, a full-bleed interactive cartographic canvas, and a 400px right-docked discovery & zone inspector panel separated by 1px structural keylines.
- **Mobile (390×844):** Full-bleed interactive map with a compact floating search & vehicle selector dock at the top, a draggable/tappable bottom sheet for nearby parking discovery and zone detail inspection, and a 64px anchored bottom navigation bar with thumb-friendly 44px+ hit targets.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

**Flat tonal stepping with 1px structural keylines.** Surfaces step cleanly from `surface` → `surface-container-low` → `surface-container` → `surface-container-lowest`, separated by `1px solid` `outline-variant` borders. Floating map controls and command search overlays use crisp `outline` keylines and tight, low-opacity ambient separation rather than heavy drop shadows or frosted glassmorphism (`backdrop-blur` is forbidden).

## Shapes

**Chamfered Instrument** geometry: sharp, technical 4px (`DEFAULT`) and 2px (`sm`) radii on buttons, inputs, segmented controls, and inspector panels. Circular (`full`) radii are strictly reserved for map status beacons, cluster badges, and user avatars—never for generic pill buttons.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 4px
  md: 6px
  lg: 8px
  full: 9999px
```

## Motion & Micro-interaction

Motion is calibrated, automotive-grade, and purposeful. State changes land within `120ms`, panel/drawer transitions decelerate smoothly over `240ms`, and availability beacons pulse gently only to indicate live active telemetry. All animations respect `@media (prefers-reduced-motion: reduce)` and animate only `transform`, `opacity`, and color.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  drawer-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  drawer-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 1, 1)
  marker-select:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Precise, calm, and factual—like an aviation or automotive navigation co-pilot. Never hype ("Discover amazing spots!") or vague ("Some spaces might be open").
- **Capitalisation:** Sentence case for all UI copy, filter labels, and action buttons (`Navigate to Bay`, `Report Zone Issue`, `Verified 2m ago`). Uppercase monospace is reserved for compact telemetry tags (`BBMP PERMIT`, `CONF 94%`).
- **Legal Transparency:** Verified legal bays carry explicit permit authority (`BBMP Paid Bay · Legal`, `Private Lot · Confirmed`). Unverified or crowd-sourced bays explicitly state `Unverified · Check signage` and use `unknown` status tokens.
- **Numbers & Units:** Metric distances (`280 m`, `1.2 km`), integer minutes (`3 min`), percentage confidence (`94%`), and relative verification age (`2m ago`, `14m ago`) rendered in `IBM Plex Mono` with `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
