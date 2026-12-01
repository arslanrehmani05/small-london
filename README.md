# Small London

An interactive miniature London running in your browser — combining **both** a bespoke hand-illustrated isometric diorama of Central London and a live 3D architectural model of Greater London powered by real vector tiles, Three.js hero landmarks, live Transport for London (TfL) feeds, and a 66-spot curated city guide.

**Live Demo:** https://arslanrehmani05.github.io/small-london/

---

## Dual-Engine Experience

### 1. Illustrated Atlas Mode
- Custom hand-illustrated isometric watercolor-and-ink diorama of Central London from Buckingham Palace and Big Ben to St Paul's Cathedral, Borough Market, The Shard, the Tower of London, and Tower Bridge.
- Smooth pan, cursor-centered wheel zoom, pinch-to-zoom, and camera glides.
- Animated **Thames Clippers**, **Red Double-Decker Buses**, and **Planes** calibrated to the painted river and bridges.
- Dynamic **Twilight / Night illumination** (glowing Big Ben clock faces, London Eye rim, Tower Bridge lights, Borough Market warmth), **Golden Hour**, **London Drizzle**, and **Thames Fog**.
- Spatial collision-free editorial labels that declutter automatically by zoom level.

### 2. Live 3D City Mode
- Powered by **MapLibre GL JS** + **Three.js** with real Greater London geography and 3D extruded buildings restyled in London's signature palette (Portland stone, Thames slate, Royal Park green, Routemaster red, TfL blue).
- **9 custom Three.js 3D hero landmarks** placed at exact GPS coordinates: Big Ben & Elizabeth Tower, spinning 32-capsule London Eye, The Shard, St Paul's Cathedral, Tower Bridge, The Gherkin, Sky Garden (Walkie-Talkie), Battersea Power Station, and Buckingham Palace.
- Real **London Underground Tube Network** lines & station markers (Central, Piccadilly, Jubilee, Elizabeth line, Northern, Victoria, District).
- Live animated red double-decker buses on real Central London routes, Thames Clippers along the Thames, and Heathrow/City Airport flights.

---

## Curated London Guide, Trails & Live Feeds
- **66 curated venues across 12 London neighborhoods**: Michelin-starred dining (Core by Clare Smyth, Gymkhana, St. JOHN, Brat, Barrafina), cult classics (Dishoom, Padella, Kiln, The Devonshire, Rules est. 1798, Blacklock), centuries-old pubs (The French House, Ye Olde Cheshire Cheese, The George Inn, Gordon's Wine Bar, The Prospect of Whitby, Ye Olde Mitre), markets (Borough, Maltby Street, Old Spitalfields, Portobello Road, Brixton Village), Afternoon Tea & coffee, museums, and hidden gems.
- **5 Curated Walking Trails** plotted directly onto the map (Fleet Street Literary Pub Crawl, Borough to Shoreditch Food Pilgrimage, Soho Dining Loop, Great Thames Architectural Walk, Mayfair Tea & Marylebone Bookshops).
- **Live TfL Underground Status** via the official Transport for London Unified API (`api.tfl.gov.uk`).
- **Live London Weather & Clock** (`Europe/London`) via Open-Meteo.
- **Pure Web Audio London Soundscape**: Big Ben Westminster Quarters bell synth and gentle rain ambiance.

---

## Controls & Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `1` / `2` | Switch between Illustrated Atlas and 3D City |
| `/` | Open instant search |
| `T` | Toggle London TV guided tour |
| `M` | Toggle Big Ben & London ambient audio |
| `+` / `-` | Zoom in / out |
| `Esc` | Close drawers and inspector cards |

---

## Run Locally

```bash
python3 -m http.server 8765
# Open http://localhost:8765
```
