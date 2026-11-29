---
name: ReMarket System
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#464555'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#777587'
  outline-variant: '#c7c4d8'
  surface-tint: '#4d44e3'
  primary: '#3525cd'
  on-primary: '#ffffff'
  primary-container: '#4f46e5'
  on-primary-container: '#dad7ff'
  inverse-primary: '#c3c0ff'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#6cf8bb'
  on-secondary-container: '#00714d'
  tertiary: '#00505f'
  on-tertiary: '#ffffff'
  tertiary-container: '#006a7c'
  on-tertiary-container: '#93e8ff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e2dfff'
  primary-fixed-dim: '#c3c0ff'
  on-primary-fixed: '#0f0069'
  on-primary-fixed-variant: '#3323cc'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#acedff'
  tertiary-fixed-dim: '#4cd7f6'
  on-tertiary-fixed: '#001f26'
  on-tertiary-fixed-variant: '#004e5c'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  display-hero:
    fontFamily: Plus Jakarta Sans
    fontSize: 48px
    fontWeight: '800'
    lineHeight: 56px
    letterSpacing: -0.03em
  display-hero-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '800'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
    letterSpacing: -0.005em
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

The design system establishes a high-trust, frictionless peer-to-peer re-commerce environment bridging the visual polish of modern enterprise software with the approachability of a consumer marketplace. The aesthetic balances utilitarian precision with refined vibrancy—combining structured data density for sellers with fluid, inspiring browsing for buyers.

### Visual Style
- **Aesthetic Movement:** Modern Minimalist with Premium SaaS sensibilities.
- **Atmosphere:** Clean, daylight-filled surfaces, disciplined architectural grids, crisp micro-borders, and purposeful pops of vivid chroma.
- **Emotional Signature:** Trustworthy, efficient, contemporary, and circular-economy-forward.

## Colors

The color architecture is engineered to emphasize product photography, seller performance metrics, and transaction clarity without interface fatigue.

- **Primary (`#4F46E5`):** The primary interaction anchor. Used for primary call-to-actions, active navigation markers, focus indicators, and verified seller trust markers.
- **Secondary (`#10B981`):** Purpose-built for financial positivity—listing prices, completed deals, positive reputation badges, and escrow transaction success states.
- **Tertiary (`#06B6D4`):** Used for logistical states, delivery progression, and live offer counters.
- **Neutral Palette (`#0F172A`, `#334155`, `#64748B`, `#94A3B8`, `#E2E8F0`, `#F8FAFC`, `#FFFFFF`):
  - Canvas Surface: `#F8FAFC`
  - Elevated Container / Cards: `#FFFFFF`
  - Structural Hairlines & Dividers: `#E2E8F0`
  - Primary Body & Headlines: `#0F172A`
  - Secondary Metadata & Inactive Icons: `#64748B`

## Typography

The typographic hierarchy pairs **Plus Jakarta Sans** for expressive, geometric headers with **Inter** for dense, ultra-legible body text and interface controls.

- **Headlines:** Use tight negative letter spacing to project modernity and editorial confidence.
- **Numbers & Monetary Values:** Utilize tabular figures (`tnum`) for price tags, order totals, and dashboard statistics to maintain strict vertical alignment across rows and summary panels.

## Layout & Spacing

The layout is built upon an 8-point baseline rhythm with a responsive 12-column grid system designed to support dual usage modes: comprehensive discovery feeds and structured seller inventory tables.

- **Breakpoints:**
  - Mobile (`< 768px`): 4 columns, `margin-mobile` (1rem / 16px), `gutter-mobile` (1rem / 16px).
  - Tablet (`768px – 1024px`): 8 columns, `margin` (2rem / 32px), `gutter` (1.5rem / 24px).
  - Desktop (`> 1024px`): 12 columns, max-width `1440px`, centered with fluid side margins.
- **Reflow Architecture:** Dual-tier top bars on desktop compress into an icon-driven sticky app bar and bottom tab bar on mobile viewport. Product catalog items transition from 4-column cards on desktop to a 2-column masonry grid on mobile.

## Elevation & Depth

Visual hierarchy combines low-contrast structural borders with soft, ambient ambient shadows. Instead of pitch-black dropshadows, the elevation leverages cool slate tints to maintain a luminous atmosphere.

- **Hairline Dividers:** 1px solid `#E2E8F0` defines all functional component splits, card contours, and tabular divisions.
- **Level 0 (Flat):** Direct canvas placement (`#F8FAFC`) with no shadow.
- **Level 1 (Resting Cards & Listings):** `box-shadow: 0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.04);` enclosed by a 1px border.
- **Level 2 (Hover States & Active Cards):** `box-shadow: 0 10px 15px -3px rgba(15, 23, 42, 0.06), 0 4px 6px -4px rgba(15, 23, 42, 0.03);` with a slight -2px translateY shift.
- **Level 3 (Flyouts, Menus & Notifications):** `box-shadow: 0 20px 25px -5px rgba(15, 23, 42, 0.08), 0 8px 10px -6px rgba(15, 23, 42, 0.04);` backed by a 12px blur backdrop filter when placed over translucent navigation bars (`rgba(255, 255, 255, 0.85)`).

## Shapes

The design system employs a balanced, rounded shape profile (`0.5rem / 8px` standard base) that conveys approachability while keeping content density high.

- **Base Components (Inputs, Primary/Secondary Buttons, Cards):** `0.5rem` (8px).
- **Large Components (Modals, Product Image Canvas, Summary Modules):** `1rem` (16px).
- **Status Tags, Category Pills, Counter Badges:** Pill-shaped (`9999px`) to visually differentiate metadata from interactable square-corner layout containers.

## Components

### Buttons
- **Primary:** Background `#4F46E5`, foreground `#FFFFFF`, border-radius 8px. Hover state shifts to `#4338CA`. Active state scales subtly to `0.98`.
- **Secondary / Ghost:** White background, 1px border `#E2E8F0`, foreground `#0F172A`. Hover transitions background to `#F8FAFC` and border to `#CBD5E1`.
- **Success / Purchase (Buy Now):** Background `#10B981`, foreground `#FFFFFF`. Used selectively for checkout triggers.

### Chips & Badges
- **Status Pills:** Fully rounded (`rounded-full`), padded `4px 10px`. Background is a 10% opacity tint of the status color (e.g., emerald for "Available / Verified", amber for "Pending Offer", slate for "Sold"). Typography uses `label-sm`.
- **Category Filter Chips:** White background with `#E2E8F0` border. Active filter toggles to primary `#4F46E5` fill with white text.

### Input Fields & Search Bars
- **Global Search:** Minimalist enclosed search bar with 40px height, inset search icon (`#94A3B8`), subtle keyboard shortcut pill (`⌘K`), and placeholder text in `#94A3B8`. Focus rings utilize a 2px outer halo of `#4F46E5` with 20% opacity.
- **Form Inputs:** 1px border `#E2E8F0`, 8px radius, height 42px, padding `0 12px`. Error states replace border with `#EF4444`.

### Cards (Product Listing)
- **Structure:** 1:1 or 4:5 image container with `overflow: hidden`, subtle image scale on hover (`scale-105` over 250ms), floating wishlist heart button (frosted glass surface), followed by metadata: Title (`body-md`, semibold), condition tag (e.g., "Like New"), and primary price in bold `#0F172A` with secondary original price strikethrough in `#94A3B8`.

### Navigation Header
- **Composition:** Fixed height (68px), background `rgba(255, 255, 255, 0.9)` with 12px blur backdrop. Horizontal structure: Brand logo, category dropdown, global auto-suggest search bar, seller switch CTA, icon notifications with dot badge, and a 36px circular avatar with online availability status indicator.

### Seller Dashboard Metric Card
- **Structure:** White card container, 1px `#E2E8F0` border, containing metric label (`label-md`), large tabular figure (`headline-md`), and inline growth pill badge (e.g., "+14.2% this week" in secondary `#10B981`).