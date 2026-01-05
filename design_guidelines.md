# Artist Web App Landing Page - Design Guidelines

## Design Approach
**Reference**: Spotify's immersive dark UI + OpenSea's premium NFT aesthetics + Linear's app-like precision

**Core Principle**: Treat this as a web application, not a marketing page. Create an immersive, gallery-like experience with persistent navigation and content-rich sections.

---

## Layout Architecture

### App Shell Structure
- **Persistent Sidebar**: Fixed left navigation (280px desktop, collapsible on mobile)
- **Main Content Area**: Scrollable content with full-bleed sections
- **Layout**: `flex` with sidebar + main content split
- **Spacing System**: Use Tailwind units of 4, 6, 8, 12, 16 (p-4, gap-6, py-8, etc.)

### Sidebar Navigation
- Artist logo/avatar at top (80px circular image)
- Navigation links stacked vertically with icons
- Active state: vibrant accent border-left (4px)
- Social links at bottom
- Background: Elevated dark surface (one shade lighter than main bg)

---

## Typography Hierarchy

**Fonts**: Inter (primary UI) + Unbounded or Space Grotesk (display)

**Scale**:
- Hero Headlines: 4xl-6xl (display font, bold)
- Section Titles: 3xl-4xl (display font, semibold)
- Card Titles: xl (primary font, semibold)
- Body Text: base (primary font, regular)
- Metadata: sm (primary font, medium)

---

## Content Sections (Main Area)

### 1. Hero Section
**Large hero image** featuring artist performance/portrait (full-width, 70vh)
- Gradient overlay bottom to blend with content
- Centered headline + tagline overlaid on image
- Primary CTA button with blurred background (backdrop-blur-xl)
- Metadata bar below image: follower count, latest stats, location

### 2. Music Section (Featured)
- Grid layout: 3 columns desktop, 1 column mobile
- Large album artwork cards (1:1 ratio)
- Play button overlay on hover (centered, vibrant accent)
- Card metadata: song title, release date, stream count
- "View All Music" link at section end

### 3. NFT Drops Section
- 2-column grid of NFT showcases
- Large preview images (portrait orientation)
- Drop countdown timers (if upcoming)
- Pricing + edition info
- "Explore Collection" CTA

### 4. Merchandise Grid
- 4-column grid desktop, 2-column tablet, 1-column mobile
- Product photos with hover zoom effect
- Price tags, "Add to Cart" buttons
- Category filters at section top (All, Apparel, Vinyl, Accessories)

### 5. Behind-the-Scenes Content
- Masonry grid layout for varied content (videos, photos, clips)
- Video thumbnails with play icons
- Image lightbox functionality
- Caption overlays with date/location

### 6. Perks/Member Benefits
- Large feature cards (2-column layout)
- Icons for each perk category
- Tier-based layout (Free, Premium, VIP)
- "Join Now" CTAs with gradient backgrounds

---

## Component Specifications

### Cards
- Rounded corners: rounded-xl
- Padding: p-6
- Background: Elevated surface (subtle lighter shade)
- Border: 1px subtle divider or none
- Hover: Subtle lift (transform scale-105, duration-300)

### Buttons
- Primary: Vibrant accent background, semibold text, px-8 py-4
- Secondary: Outlined with accent border, px-6 py-3
- Icon buttons: 40px square, rounded-full
- Backdrop blur for overlay buttons: backdrop-blur-xl bg-black/30

### Images
- Aspect ratios: 1:1 (albums), 3:4 (NFTs), 4:3 (products), 16:9 (videos)
- Rounded corners: rounded-lg to rounded-xl
- Lazy loading indicators
- Subtle border or shadow for elevation

---

## Images Required

1. **Hero Image**: Full-width artist performance/portrait (professional photography, high-energy or moody aesthetic)
2. **Sidebar Avatar**: Circular artist logo (80x80px)
3. **Album Artworks**: 6-8 square images for music section
4. **NFT Previews**: 4-6 portrait-oriented digital art pieces
5. **Merchandise Photos**: 8-12 product shots on neutral backgrounds
6. **BTS Content**: 10+ varied photos/video thumbnails (candid, studio, tour)
7. **Perk Icons**: Abstract/geometric illustrations for benefits

---

## Navigation & Interactions

- Smooth scroll between sections
- Section indicators: active dot navigation (optional right side)
- Mobile: Hamburger menu to reveal sidebar overlay
- Sticky positioning for sidebar

---

## Responsive Breakpoints

- **Mobile** (< 768px): Single column, hidden sidebar (menu icon)
- **Tablet** (768-1024px): 2-column grids, compact sidebar
- **Desktop** (> 1024px): Full layout with 280px sidebar, multi-column grids

---

**Visual Density**: Content-rich with breathing room. Each section feels complete with 6-12+ items visible. Prioritize immersive browsing over scrolling fatigue.