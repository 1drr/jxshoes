# Design System & Responsive Philosophy

This document defines the visual identity, typography hierarchy, color palette, and responsiveness guidelines for MEGHRO. All current and future interfaces must adhere to these guidelines to maintain a cohesive brand feel.

---

## 1. Brand Aesthetics & Visual Philosophy

MEGHRO's visual language is **understated, editorial, and calm**. Rather than overwhelming shoppers with flashy popups or aggressive countdown timers, the design emphasizes:
- **Generous Whitespace:** Clean spacing allowing apparel fabrics and colors to stand out.
- **Editorial Typography:** Condensed high-fashion headline typography paired with modern geometric body text.
- **Natural Color Harmony:** Deep organic teal reflecting calm, balanced with icy mint accents.
- **Restraint:** Simple, crisp borders (`1px`) and subtle micro-interactions (soft image zoom, smooth transitions).

---

## 2. Color System (OKLCH Color Space)

MEGHRO utilizes the perceptual **OKLCH** color format in Tailwind CSS v4, guaranteeing uniform visual contrast across all displays.

| Token | OKLCH Value | Approximate Hex | Usage |
| :--- | :--- | :--- | :--- |
| `--primary` | `oklch(0.3 0.055 215)` | `#00333D` | Navbar, Primary buttons, Footer, Main brand accents |
| `--primary-foreground` | `oklch(0.985 0.025 195)` | `#E6FFFF` | Button text, Header text, Contrasting brand foreground |
| `--accent` | `oklch(0.93 0.04 190)` | `#D1F4F2` | Announcement strip, Hero background, Hover backgrounds |
| `--accent-foreground` | `oklch(0.3 0.055 215)` | `#00333D` | Text on announcement bar and accent containers |
| `--background` | `oklch(0.995 0.003 200)`| `#FDFEFE` | Main page canvas background |
| `--foreground` | `oklch(0.27 0.045 215)` | `#132B32` | Primary body copy and headings |
| `--card` | `oklch(1 0 0)` | `#FFFFFF` | Product cards, Dialog modals, Form containers |
| `--muted` | `oklch(0.965 0.008 200)`| `#F3F6F6` | Image placeholder backgrounds, Inactive chips |
| `--muted-foreground` | `oklch(0.5 0.03 215)` | `#57727B` | Secondary details, Original strike-through prices |
| `--sale` | `oklch(0.6 0.2 30)` | `#DE4426` | Discount badges (`-20%`), Urgent stock alerts |
| `--border` | `oklch(0.91 0.015 200)` | `#E0E6E8` | Card borders, Dividers, Table borders |

---

## 3. Typography & Hierarchy

### 3.1 Font Families
- **Display / Headings (`--font-display`):** `Big Shoulders Display`, `Oswald`, `sans-serif`  
  *Characteristics:* Ultra-condensed, architectural, uppercase tracking (`tracking-wider`, `tracking-[0.2em]`).
- **Body / Interface (`--font-sans`):** `Manrope`, `system-ui`, `sans-serif`  
  *Characteristics:* Clean geometric sans-serif with open apertures, optimal for mobile legibility.

### 3.2 Type Scale
- `H1 (Hero):` `text-6xl md:text-8xl font-extrabold uppercase leading-none`
- `H2 (Section Titles):` `text-4xl font-bold uppercase`
- `H3 (Card Headings):` `text-sm font-semibold tracking-normal`
- `Subheading / Eyebrow:` `text-sm font-semibold uppercase tracking-[0.3em]`
- `Body Copy:` `text-sm text-foreground/80 leading-relaxed`
- `Caption / Badges:` `text-xs font-semibold uppercase`

---

## 4. Imagery & Media Standards

1. **Aspect Ratio:**
   - **Product Photos:** Always `4:5` (`aspect-[4/5]`) vertical ratio. Ensures complete view of shirt drape, collars, and waistline.
   - **Category Tiles:** `3:4` (`aspect-[3/4]`) with bottom gradient overlay (`from-primary/90 to-transparent`).
2. **Hover Zoom Behavior (`ProductPhoto`):**
   - Active on devices with `hover: hover` and `pointer: fine`.
   - Scale factor: `scale(2)` with smooth `transition: transform 180ms ease-out`.
   - Resets automatically on pointer exit or when switching active gallery thumbnail.
   - Disabled for touch devices to preserve native mobile scroll feel.
3. **Lazy Loading:** All catalog images below the fold must use `loading="lazy"`.

---

## 5. Responsive Design Rules

Every interface in MEGHRO must be strictly mobile-responsive:

### 5.1 Mobile (Default `< 768px`)
- Sticky Top Header with announcement strip.
- Hamburger navigation menu (`Sheet` drawer) with touch-friendly tap targets (`min-h-[44px]`).
- 2-Column Product Grid (`grid-cols-2 gap-3`) on mobile viewports.
- Bottom floating cart indicator / checkout button with safe area inset padding (`pb-safe`).

### 5.2 Desktop (`>= 768px` / `md` and above)
- Inline uppercase navigation with active route underline indicator (`underline-offset-8`).
- 4-Column Product Grid (`md:grid-cols-4 gap-4`).
- Side-by-side split screen on PDP (`md:grid-cols-2`): Left side fixed gallery with sticky right sidebar.
- Desktop multi-column footer (`md:grid-cols-4`).

---

## 6. Components Anatomy & Behavior

### 6.1 Buttons
- **Primary:** `bg-primary text-primary-foreground shadow hover:bg-primary/90 rounded-md uppercase tracking-wider`
- **Secondary / Outline:** `border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground uppercase tracking-wider`
- **Pills / Filter Chips:** `rounded-full border px-3 py-1 text-xs font-semibold`
  - Active: `border-primary bg-primary text-primary-foreground`
  - Inactive: `bg-card border-border hover:border-primary`
