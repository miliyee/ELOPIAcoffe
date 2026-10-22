# ELOPIA Coffee Professional Color Theme

## Color Palette Inspired by Logo

### [PRIMARY] Coffee Brown
**Usage:** Headers, primary buttons, navigation, admin sections
- `coffee-50`: `#FAF6F0` - Lightest cream (backgrounds)
- `coffee-100`: `#F5F1E8` - Cream (cards, subtle backgrounds)
- `coffee-200`: `#E8DCC8` - Light beige (borders)
- `coffee-300`: `#C4A57B` - Light coffee (inactive states)
- `coffee-400`: `#A0826D` - Medium coffee (hover states)
- `coffee-500`: `#8B5A3C` - Warm coffee (accents)
- `coffee-600`: `#5D3A1A` - **Rich coffee brown** ⭐ Primary Brand Color
- `coffee-700`: `#4A2C1A` - Deep coffee (text, dark mode)
- `coffee-800`: `#3D2416` - Darker coffee
- `coffee-900`: `#2A1810` - Darkest coffee

### [SECONDARY] Leaf Green
**Usage:** Waiter sections, finance, success states, secondary actions
- `leaf-50`: `#F0F9F4` - Lightest green (backgrounds)
- `leaf-100`: `#D1F4DD` - Light green (cards)
- `leaf-200`: `#A7E9C0` - Soft green
- `leaf-300`: `#6FD89C` - Medium green
- `leaf-400`: `#4CAF50` - **Fresh green** ⭐ Secondary Brand Color
- `leaf-500`: `#2E7D32` - Deep green (buttons)
- `leaf-600`: `#1B5E20` - Forest green
- `leaf-700`: `#0D4715` - Dark forest (text)

### [ACCENT] Cherry Red
**Usage:** Kitchen, orders, alerts, important actions
- `cherry-50`: `#FFEBEE` - Light pink (backgrounds)
- `cherry-100`: `#FFCDD2` - Soft red (cards)
- `cherry-200`: `#EF9A9A` - Light red
- `cherry-300`: `#E57373` - Medium red
- `cherry-400`: `#EF5350` - Bright red
- `cherry-500`: `#C62828` - **Cherry red** ⭐ Accent Color
- `cherry-600`: `#B71C1C` - Deep red (buttons)
- `cherry-700`: `#8E0000` - Dark red (critical states)

---

## Role-Based Color Mapping

### [ADMIN] Admin / Dashboard
- **Active:** `from-coffee-600` → `to-coffee-400`
- **Background:** `bg-coffee-50`
- **Text:** `text-coffee-600`
- **Icon:** Coffee brown gradients

### [WAITER] Waiter / Service
- **Active:** `from-leaf-600` → `to-leaf-400`
- **Background:** `bg-leaf-50`
- **Text:** `text-leaf-600`
- **Icon:** Fresh green gradients

### [TABLES] Tables / Seating
- **Active:** `from-coffee-700` → `via-leaf-600` → `to-leaf-500`
- **Background:** `bg-coffee-100`
- **Text:** `text-coffee-700`
- **Icon:** Coffee-to-green blend

### [MENU] Menu Management
- **Active:** `from-coffee-500` → `to-coffee-300`
- **Background:** `bg-coffee-100`
- **Text:** `text-coffee-500`
- **Icon:** Warm coffee tones

### [ORDERS] Orders / Customer Orders
- **Active:** `from-cherry-600` → `to-cherry-400`
- **Background:** `bg-cherry-50`
- **Text:** `text-cherry-600`
- **Icon:** Cherry red gradients

### [KITCHEN] Kitchen
- **Active:** `from-cherry-700` → `to-cherry-500`
- **Background:** `bg-cherry-100`
- **Text:** `text-cherry-700`
- **Icon:** Deep red gradients

### [CASHIER] Cashier / Payments
- **Active:** `from-leaf-500` → `via-coffee-500` → `to-coffee-400`
- **Background:** `bg-leaf-100`
- **Text:** `text-leaf-700`
- **Icon:** Green-to-coffee blend

### [FINANCE] Finance / Reports
- **Active:** `from-leaf-600` → `to-leaf-400`
- **Background:** `bg-leaf-50`
- **Text:** `text-leaf-700`
- **Icon:** Professional green

### [EXPENSE] Expense / Costs
- **Active:** `from-coffee-600` → `via-cherry-600` → `to-cherry-500`
- **Background:** `bg-coffee-100`
- **Text:** `text-coffee-600`
- **Icon:** Coffee-to-red blend

### [ACCOUNT] Account / Settings
- **Active:** `from-coffee-700` → `to-coffee-500`
- **Background:** `bg-coffee-100`
- **Text:** `text-coffee-700`
- **Icon:** Dark coffee gradients

### [ATTENDANCE] Attendance / Time
- **Active:** `from-leaf-500` → `to-leaf-300`
- **Background:** `bg-leaf-100`
- **Text:** `text-leaf-600`
- **Icon:** Light green gradients

### [ROBOT] Robot / Automation
- **Active:** `from-coffee-600` → `via-leaf-600` → `to-cherry-600`
- **Background:** `bg-coffee-50`
- **Text:** `text-coffee-600`
- **Icon:** All three brand colors blend

---

## UI Component Colors

### Buttons
```css
/* Primary Button - Coffee Brown */
.btn-primary {
  background: linear-gradient(135deg, #5D3A1A 0%, #8B5A3C 100%);
  color: white;
}

/* Secondary Button - Green */
.btn-secondary {
  background: linear-gradient(135deg, #2E7D32 0%, #4CAF50 100%);
  color: white;
}

/* Accent Button - Cherry Red */
.btn-accent {
  background: linear-gradient(135deg, #B71C1C 0%, #C62828 100%);
  color: white;
}
```

### Cards
```css
.card-elopia {
  background: #FAF6F0; /* coffee-50 */
  border: 2px solid #E8DCC8; /* coffee-200 */
  box-shadow: 0 2px 12px rgba(93, 58, 26, 0.08);
}
```

### Status Badges
- **[SUCCESS]** `bg-leaf-100`, `text-leaf-700`, `border-leaf-500`
- **[WARNING]** `bg-coffee-100`, `text-coffee-700`, `border-coffee-500`
- **[ERROR]** `bg-cherry-100`, `text-cherry-700`, `border-cherry-600`

### Navigation Bar
```css
background: linear-gradient(90deg, #FAF6F0 0%, white 50%, #FAF6F0 100%);
border-top: 2px solid #E8DCC8;
```

---

## Mobile Optimizations

All colors automatically adjust for mobile screens:
- Shadows reduced (lighter, softer)
- Gradients remain vibrant
- Touch targets optimized
- High contrast maintained

---

## Brand Guidelines

### Primary Actions
Use **Coffee Brown** (#5D3A1A) for:
- Main navigation
- Primary buttons
- Headers and titles
- Admin interfaces

### Secondary Actions
Use **Leaf Green** (#4CAF50) for:
- Success messages
- Waiter/service actions
- Finance operations
- Positive feedback

### Accent/Alerts
Use **Cherry Red** (#C62828) for:
- Orders and kitchen
- Important notifications
- Critical actions
- Delete/remove operations

### Backgrounds
Use **Cream/Beige** (#FAF6F0, #F5F1E8) for:
- Page backgrounds
- Card backgrounds
- Subtle sections
- Professional warmth

---

## Implementation

All colors are available through:
1. **Tailwind Classes:** `bg-coffee-600`, `text-leaf-500`, `border-cherry-600`
2. **CSS Variables:** `var(--coffee-600)`, `var(--leaf-500)`, `var(--cherry-600)`
3. **Theme CSS:** Pre-built classes in `elopia-theme.css`

---

## Visual Identity

The ELOPIA Coffee theme creates a:
- **Warm & Inviting** atmosphere (coffee browns)
- **Fresh & Natural** feel (leaf greens)
- **Energetic & Alert** accent (cherry reds)
- **Professional & Modern** mobile experience

Perfect for a premium coffee shop management system!
