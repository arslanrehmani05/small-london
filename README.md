# Small London 🇬🇧

An interactive, illustrated miniature London running directly in the browser, inspired by Small SF. Features an isometric canvas engine, moving Transport for London (TfL) red double-decker buses, black cabs, Thames Clippers, plane flight corridors, dynamic weather (London drizzle, fog, golden hour), authentic Web Audio soundscapes (Big Ben chime, rain, pub ambiance), and a curated guide to London's finest restaurants, historic pubs, street food markets, and cultural landmarks.

---

## ✨ Features

- **2.5D Isometric London Canvas**:
  - The River Thames with real-time water shimmer and animated ripples.
  - Historic bridges: **Tower Bridge** (with 3D towers and bascules), **Westminster Bridge**, **Waterloo Bridge**, **Blackfriars Bridge**, and **Millennium Bridge**.
  - Iconic landmarks: **Big Ben & Houses of Parliament**, **The London Eye** (with rotating passenger pods), **St Paul's Cathedral**, **The Shard**, **Tower of London**, **Buckingham Palace**, and **The Gherkin**.
  - Royal Parks: **St James's Park** (with duck lake) and **Hyde Park** (with the Serpentine).

- **Moving Transit & City Simulation**:
  - **Red Double-Decker Buses** (Routemasters / Enviro400s) navigating Central London circuits.
  - **London Black Cabs (Hackney Carriages)** with illuminated amber taxi signs.
  - **Thames Clippers (Uber Boat)** cruising between Westminster, Bankside, and Tower piers.
  - **Planes Overhead** with ground shadows on flight paths towards Heathrow and London City Airport.
  - **Subterranean Tube Tunnel Glow** toggle showing Central, Northern, Jubilee, and Elizabeth Lines.

- **Curated Guides & Restaurant Directory**:
  - 26 hand-curated iconic London venues with rich historical notes, signature dishes, nearest tube stations, price ratings, and coordinates:
    - **Restaurants**: Dishoom Covent Garden, Rules (est. 1798), The Wolseley, St. JOHN Smithfield, Padella, Duck & Waffle.
    - **Historic Pubs**: The French House (Soho), The George Inn (1676 coaching inn), Gordon's Wine Bar (1890 cellars), Ye Olde Cheshire Cheese (1667), The Churchill Arms, The Black Friar.
    - **Markets & Street Food**: Borough Market, Seven Dials Market, Mercato Mayfair.
    - **Afternoon Tea**: Fortnum & Mason Diamond Jubilee Salon, The Ritz Palm Court.
  - Search with instant fuzzy matching (`/` shortcut).
  - Category filters and neighborhood filtering (Soho, Covent Garden, Mayfair, The City, Southwark, Westminster).
  - Detailed Inspector Card with "Focus View" camera glide and "Save to Itinerary" bookmarking.

- **Atmosphere & Pure Web Audio Engine**:
  - Dynamic weather cycle: **Classic London Drizzle**, **Morning Fog / Mist**, **Golden Hour**, and **Clear Crisp Day**.
  - Synthesizer (zero audio file dependencies):
    - **Big Ben Westminster Quarters** bell harmonics on the hour.
    - **London Rain** pink-noise cobblestone drizzle.
    - **Pub Murmur & Celebration Clink**.

- **"London Cab TV" Guided Tour Mode**:
  - Autopilot cinematic story glide visiting London's premier landmarks with narration cards.

---

## 🎨 Design System & Colors

Crafted with the Transport for London (TfL) corporate design system:
- **TfL Bus Red**: `#E32017`
- **TfL Roundel Corporate Blue**: `#0019A8`
- **Elizabeth Line Purple**: `#9364CC`
- **Underground Line Colors**: Circle (`#FFD300`), Central (`#EE1C25`), Piccadilly (`#003688`), District (`#00782A`), Bakerloo (`#B36305`), Jubilee (`#A0A5A9`), Northern (`#111111`).
- **Thames River Blue**: `#457B9D` / `#0E2638`
- **British Library Cream / Parchment**: `#F6F2E8`

---

## 🚀 Running the Project

Because Small London is written in clean, modern vanilla JavaScript and HTML5 Canvas with zero dependencies, you can run it with any local static server:

```bash
cd /Users/arslanrehmani/.gemini/antigravity/scratch/small-london

# Option 1: Python 3
python3 -m http.server 8080

# Option 2: Node npx serve
npx serve .

# Option 3: PHP
php -S localhost:8080
```

Then open `http://localhost:8080` in your browser.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `/` | Open Search bar |
| `T` | Toggle "London Cab TV" Guided Tour |
| `M` | Toggle Ambient Audio (Big Ben & Rain) |
| `+` / `-` | Zoom In / Out |
| `Esc` | Close all drawers and exit tour |

