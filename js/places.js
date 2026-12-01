// Small London — Curated Places, Trails & Saved Itinerary Manager
class PlacesManager {
  constructor() {
    this.places = [];
    this.trails = [];
    this.transit = {};
    this.bookmarks = new Set(JSON.parse(localStorage.getItem('small_london_saved_v2') || '[]'));
    this.activeCategory = 'all';
    this.activeNeighborhood = 'all';
    this.onlySaved = false;
  }

  async loadAll() {
    const [placesRes, trailsRes, transitRes] = await Promise.all([
      fetch('data/london-places.json'),
      fetch('data/london-trails.json'),
      fetch('data/london-transit.json'),
    ]);
    this.places = await placesRes.json();
    this.trails = await trailsRes.json();
    this.transit = await transitRes.json();
    return { places: this.places, trails: this.trails, transit: this.transit };
  }

  getAll() { return this.places; }
  getTrails() { return this.trails; }
  getTransit() { return this.transit; }
  getById(id) { return this.places.find((p) => p.id === id); }

  getNeighborhoods() {
    const set = new Set(this.places.map((p) => p.neighborhood));
    return ['all', ...Array.from(set)];
  }

  search(query) {
    const q = (query || '').toLowerCase().trim();
    if (!q) {
      return this.places.filter((p) => p.hero || p.rating >= 4.8).slice(0, 14);
    }
    return this.places.filter((p) =>
      p.name.toLowerCase().includes(q) ||
      p.neighborhood.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.badge && p.badge.toLowerCase().includes(q)) ||
      p.tagline.toLowerCase().includes(q) ||
      (p.signature && p.signature.toLowerCase().includes(q)) ||
      (p.tube && p.tube.toLowerCase().includes(q)) ||
      (p.tubeLine && p.tubeLine.toLowerCase().includes(q))
    );
  }

  filter({ category, neighborhood, onlySaved } = {}) {
    if (category !== undefined) this.activeCategory = category;
    if (neighborhood !== undefined) this.activeNeighborhood = neighborhood;
    if (onlySaved !== undefined) this.onlySaved = onlySaved;

    return this.places.filter((p) => {
      if (this.onlySaved && !this.bookmarks.has(p.id)) return false;
      const catOk = this.activeCategory === 'all' || p.category === this.activeCategory;
      const neighOk = this.activeNeighborhood === 'all' || p.neighborhood === this.activeNeighborhood;
      return catOk && neighOk;
    });
  }

  toggleBookmark(id) {
    if (this.bookmarks.has(id)) this.bookmarks.delete(id);
    else this.bookmarks.add(id);
    localStorage.setItem('small_london_saved_v2', JSON.stringify(Array.from(this.bookmarks)));
    return this.bookmarks.has(id);
  }

  isBookmarked(id) { return this.bookmarks.has(id); }
  getSavedCount() { return this.bookmarks.size; }
}

window.PlacesManager = PlacesManager;
