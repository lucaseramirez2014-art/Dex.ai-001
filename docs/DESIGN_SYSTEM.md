# DEX.AI | ECOSYSTEM DESIGN SYSTEM & VECTORBROWSE AUDIT

**Document Status:** Approved Foundation v1.0.0  
**Design Reference:** VectorBrowse v1.3.0 (`app.css`, `control-panel.css`, `newtab.html`, `popup.html`, `control-panel.html`, `lib/icons.js`)

---

## 1. Executive Summary of the VectorBrowse Design Audit

We conducted a complete line-by-line audit of the existing VectorBrowse v1.3.0 codebase (`/Users/lucasramirez/Downloads/VectorBrowse`). VectorBrowse exhibits a distinct, high-velocity **"Technical Charcoal & Electric Orange"** visual identity built for speed, keyboard-first interaction, and developer-grade clarity.

Dex.ai will **preserve and extend** this exact visual DNA so that a user moving between VectorBrowse's browser command bar / Control Panel and Dex.ai's full-stack web workspace experiences two cohesive sibling products from the same engineering organization.

---

## 2. Exact Design Tokens Extracted from VectorBrowse

### 2.1 Color Palette (Dark Mode — Primary Default)

VectorBrowse defines two harmonious dark token sets: one for the **Launcher / Command Bar** (`app.css`) and one for the full-screen **Control Panel** (`control-panel.css`). Dex.ai unifies these into a canonical semantic token scale:

| Token Name | CSS Variable | VectorBrowse Hex / Value | Usage in VectorBrowse & Dex.ai |
| :--- | :--- | :--- | :--- |
| **Background Root** | `--bg` | `#0e0f12` | Primary application canvas background |
| **Sidebar Surface** | `--sidebar` | `#131519` | Left navigation rail (`250px` fixed width) |
| **Panel / Surface 1** | `--surface` / `--panel` | `#181a20` (`#14151a` in launcher) | Cards, command bar shell, modals, data tables |
| **Elevated / Surface 2** | `--elevated` / `--panel2` | `#20232b` (`#1a1c23` in launcher) | Hover states, table headers, secondary controls, chips |
| **Border / Hairline** | `--border` / `--line` | `#2e323b` | `1px solid` structural dividers, card borders, input outlines |
| **Primary Text** | `--text` | `#f4f5f8` | High-contrast crisp off-white headings and body copy |
| **Muted Text** | `--text-muted` / `--muted` | `#9298a5` | Secondary descriptions, timestamps, table headers, hints |
| **Brand Accent (Primary)** | `--accent` | `#FF7A00` | Signature **Electric Orange** — primary CTAs, active tabs, focus rings |
| **Brand Accent Hover** | `--accent-hover` / `--accent2` | `#ff8f26` / `#FF9433` | Hover state for primary orange buttons and interactive badges |
| **Brand Accent Dim** | `--accent-dim` | `rgba(255, 122, 0, 0.14)` | Selected tile backgrounds, custom badges, active command rows |
| **Brand Gradient** | `--brand-gradient` | `linear-gradient(135deg, #FF8C00, #FF3700)` | Brand logo mark (`V` in VectorBrowse, `D` in Dex.ai) |
| **Brand Glow Shadow** | `--brand-glow` | `0 4px 18px rgba(255, 122, 0, 0.4)` | Ambient elevation shadow under brand marks and active rings |
| **Success Semantic** | `--success` / `--success-dim` | `#48C78E` / `rgba(72, 199, 142, 0.12)` | Active status badges, verified citations, completed tasks |
| **Warning / Modified** | `--warning` / `--warning-dim` | `#ffd580` / `rgba(255, 213, 128, 0.08)` | Modified config tags, cost/latency alerts |
| **Error / Danger** | `--error` / `--error-dim` | `#F16D75` / `rgba(241, 109, 117, 0.12)` | Destructive actions, validation alerts, failed stream indicators |

### 2.2 Color Palette (Light Mode — `[data-theme="light"]`)

Extracted directly from `control-panel.css` and `app.css`:
- `--bg`: `#f6f7fa`
- `--sidebar`: `#ebeef4`
- `--surface` / `--panel`: `#ffffff`
- `--elevated` / `--panel2`: `#f4f6f9` (`#edf0f5`)
- `--border` / `--line`: `#d8dce6`
- `--text`: `#14161b`
- `--text-muted`: `#666d7e`
- `--accent`: `#FF6B00` (slightly deeper orange for WCAG contrast on white surfaces)
- `--accent-hover`: `#ff8526` (`#FF8833`)
- `--accent-dim`: `rgba(255, 107, 0, 0.12)`
- `--success`: `#27AE60` (`rgba(39, 174, 96, 0.1)`)
- `--error`: `#EB5757` (`rgba(235, 87, 87, 0.1)`)

---

## 3. Typography & Hierarchy Conventions

VectorBrowse uses a strict 3-font typographic system:

1. **Display & Brand Font (`--font-display`):** `'Space Grotesk', sans-serif` (weights: `500`, `600`, `700`)
   - Used in `.brand` (`700 19px 'Space Grotesk'`, `letter-spacing: -0.6px`), `.brand-mark` (`700 16px`), `.modal h2` (`700 22px`), and hero metrics/clocks.
   - **In Dex.ai:** Used for the `Dex.ai` brand wordmark, module headers (`Arena`, `Council`, `Research`, `Studio`), and modal titles.
2. **Primary UI & Body Font (`--font-sans`):** `'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` (weights: `400`, `500`, `600`, `700`)
   - Base body size: `13px` in Control Panel (`line-height: 1.5`), `14px` in Launcher.
   - Section headers (`h1`): `20px`, `font-weight: 600`, `letter-spacing: -0.4px`.
   - Card titles (`.card-title`): `14px`, `font-weight: 600`.
   - Section / Field labels (`.metric-label`, `.field-label`, `th`): `10px–11px`, `font-weight: 600`, `text-transform: uppercase`, `letter-spacing: 0.5px–1px`, `color: var(--text-muted)`.
3. **Technical & Telemetry Monospace (`--font-mono`):** `'SF Mono', Menlo, Consolas, Monaco, monospace`
   - Used for `.version-badge` (`10px`), `.metric-value` (`24px`, `font-weight: 700`), `.badge` (`11px`), keyboard shortcuts (`<kbd>`), slash commands (`/yt`, `/model`), and code/URL patterns.
   - **In Dex.ai:** Used for model identifiers (`claude-3-7-sonnet`, `gpt-4o`), token counters, TTFT latency badges (`240ms`), cost meters (`$0.0042`), and Studio code blocks.

---

## 4. Geometry, Borders, Shadows & Ambient Effects

### 4.1 Border Radius System
VectorBrowse intentionally distinguishes between **Command/Prompt surfaces** and **Workspace/Control surfaces**:
- `--radius-sm`: `4px` (Badges, inline `<code>`, version tags, small brand mark)
- `--radius`: `6px` (Buttons, inputs, selects, metric cards, nav items, data table wrappers)
- `--radius-lg`: `8px` (Primary content cards `.card`, modal dialogs in Control Panel)
- `--radius-modal`: `16px` (Launcher modals)
- `--radius-search`: `17px` (Pill-rounded command bar shell, configurable down to `6px` in technical mode)
- `--radius-pill`: `999px` (Quick-filter chips `.chip`)

### 4.2 Borders, Focus Rings & Elevation Shadows
- **Hairline Borders:** Every card, input, button, and sidebar uses `1px solid var(--border)` (`#2e323b`). Never rely on drop shadows alone to separate dark surfaces.
- **Interactive Hover Convention:** Hovering an interactive card, tile, or ghost button transitions `border-color` to `var(--accent)` (`#FF7A00`) and background to `var(--elevated)` or `var(--accent-dim)` over `0.12s–0.16s ease`.
- **Command Bar Focus Halo:** When the prompt/search shell is focused (`.search-shell:focus-within`):
  - `border-color: var(--accent)`
  - `box-shadow: 0 0 0 4px rgba(255, 122, 0, 0.18), 0 16px 45px #0009`
  - `transform: translateY(-1px)`
- **Keyboard Focus Visibility:** `outline: 2px solid var(--accent); outline-offset: 2px`.
- **Ambient Background Orbs (`.ambient` / `.orb`):**
  - Fixed background layer (`z-index: -1`, `pointer-events: none`) with two blurred `440px` circles (`filter: blur(110px); opacity: 0.18`), one `#FF7A00` (top-left) and one `#FF4500` (bottom-right), subtly drifting over `18s`. Used selectively in hero/empty-state views (such as new chat / Arena launchpad) while keeping dense workspaces distraction-free.

---

## 5. Component Inventory & Reusability Mapping

### 5.1 Shared Ecosystem Components (Directly Adapted into `@dex-ai/ui`)

1. **App Shell & Left Navigation Sidebar (`.app-container`, `.sidebar`):**
   - `250px` fixed left sidebar (`background: var(--sidebar)`, `border-right: 1px solid var(--border)`).
   - Header with `24px–28px` orange gradient brand mark, product title, and monospace `.version-badge`.
   - Navigation items (`.nav-item button`) with `3px solid var(--accent)` left border accent when `.active`.
   - Footer slot for workspace/settings switchers.
2. **Command / Prompt Shell (`.search-shell` -> `DexPromptShell`):**
   - The signature centrepiece of VectorBrowse becomes the universal **Prompt & Command Bar** in Dex.ai.
   - Left circular trigger button (`.circle-btn`, `42px`) opens the Model / Tool Picker popover (`.picker`).
   - Center auto-expanding input supporting `/slash` commands and `!bang` multi-model triggers.
   - Right circular electric orange submit button (`.circle-btn.submit-btn`).
   - Top floating status toast (`.toast`) that confirms inline keyword switches (e.g., `Switched to Claude 3.7 Sonnet` or `Arena fanout: 3 models`).
3. **Metric Cards (`.metrics-grid`, `.metric-card`):**
   - Uppercase `11px` muted label, `24px` bold monospace value, `12px` sub-label. Reused in Dex.ai for Token Usage, Latency Benchmarks, Arena Win Rates, and Active Memory Chunks.
4. **Action Tiles & Grid Tiles (`.action-tile`, `.grid-tile`):**
   - Surface cards that lift `transform: translateY(-2px)` or shift to `--elevated` with an `--accent` border on hover. Reused for Model Hub cards, Agent Persona cards in Council, and Quick-Start workflows.
5. **Filter Chips & Quick-Picks (`.chip`, `.history-chip`):**
   - Pill-shaped (`999px`) or `6px` rounded tags with `rgba(255, 122, 0, 0.16)` selected states. Reused for active Memory context pills, model capability filters, and citation badges.
6. **Data Tables & Badges (`.data-table`, `.badge-builtin`, `.badge-custom`, `.badge-active`, `.badge-disabled`):**
   - Reused in Model Hub (provider key management), Arena Leaderboards, Memory Inspector, and Security Audit Logs.
7. **Modals & Coordinated Conflict Dialogs (`.modal-overlay`, `.modal-dialog`):**
   - Backdrop blur (`backdrop-filter: blur(4px)` to `10px`), uppercase `11px` field labels, inline `.alert-banner` error states, and right-aligned footer buttons.
8. **Interface Density Modes (`comfortable` vs. `compact`):**
   - Preserves VectorBrowse's `body.density-compact` toggle for power users who want maximum vertical information density.

### 5.2 Product-Specific Components (Unique to VectorBrowse vs. Unique to Dex.ai)

| Keep Specific to VectorBrowse | Build Specifically for Dex.ai (Using Shared Tokens) |
| :--- | :--- |
| New-tab digital wall clock (`.clock-time`, `.clock-date`) | **Multi-Pane Arena Viewport:** 2-to-4 column synchronized streaming split view with blind mask overlays & voting bar |
| Chrome `manifest.json` omnibox (`vb`) XML formatter | **Council Deliberation Timeline:** Stage-by-stage DAG visualizer showing agent critiques, consensus, and chairman synthesis |
| Browser popup fixed `390px × 560px` container (`body.popup`) | **Studio Split-Screen Canvas:** Resizable code/markdown artifact editor with inline diff gutter and revision selector |
| Local URL pattern `{query}` regex plugin generator | **Memory Context Drawer:** Live token budget bar showing pinned project facts and `pgvector` similarity scores |
| `chrome.storage.local` backup/restore modals | **Citation Inspector Popover:** Verified source cards with snippet preview and domain trust indicators |
