# Map surface (`/`)

> Overrides `design-system/MASTER.md` for the public cooperative map.  
> **Note:** Map UI predates the admin token system. New map work should gradually align with admin patterns where practical, but map-specific marker colors remain.

## Layout

- Full-viewport Leaflet map with floating `Sidebar`, `SearchBar`, `BasemapControl`.
- Sidebar: white cards on neutral ground — uses legacy `neutral-*` Tailwind, not `admin-*`.

## Map marker CSS (`globals.css`)

| Class | Colors |
|-------|--------|
| `.kop-marker` | White fill, `#2a78d6` border; verified: `#0ca30c` |
| `.kop-badge` | `#0ca30c` background |
| `.ship-marker` | `#eb6834` border, pulse animation; arrived: `#0ca30c` |
| `.fb-marker` | Category-colored feedback dots |

## Layer semantics (`Sidebar.tsx`)

```ts
const DEMAND_COLOR = "#e34948";
const SUPPLY_COLOR = "#1baf7a";
```

## Known legacy patterns (do not copy to admin)

- `StatTile` with uppercase `tracking-wider` labels and colored dot eyebrows
- `text-[10px] font-semibold uppercase` metric labels
- Emoji in map UI (acceptable on map only until refactored)

## Cross-surface link

- Admin header/footer links to `/` ("Lihat peta")
- Map may link to `/admin/login` for operators

## Future alignment

When refactoring map sidebar, prefer:
- `admin-*` tokens for shared chrome if map gets a unified shell
- SVG icons instead of emoji
- Sentence-case labels without uppercase eyebrows
