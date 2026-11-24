// Small London - Places & Guide Manager
class PlacesManager {
  constructor() {
    this.places = [];
    this.bookmarks = new Set(JSON.parse(localStorage.getItem('small_london_saved') || '[]'));
    this.activeCategory = 'all';
    this.activeNeighborhood = 'all';
  }

  async load() {
    try {
      const res = await fetch('data/london-places.json');
      this.places = await res.json();
    } catch (e) {
      console.error('Failed to load places:', e);
      this.places = [];
    }
    return this.places;
  }

  getAll() {
    return this.places;
  }

  getPlaceById(id) {
    return this.places.find(p => p.id === id);
  }

  search(query) {
    if (!query || !query.trim()) return this.places.slice(0, 10);
    const q = query.toLowerCase().trim();

    return this.places.filter(p => {
      return p.name.toLowerCase().includes(q) ||
             p.neighborhood.toLowerCase().includes(q) ||
             p.category.toLowerCase().includes(q) ||
             p.tagline.toLowerCase().includes(q) ||
             (p.signature && p.signature.toLowerCase().includes(q)) ||
             p.tube.toLowerCase().includes(q);
    });
  }

  filter(category, neighborhood) {
    this.activeCategory = category || this.activeCategory;
    this.activeNeighborhood = neighborhood || this.activeNeighborhood;

    return this.places.filter(p => {
      const matchCat = this.activeCategory === 'all' || p.category === this.activeCategory;
      const matchNeigh = this.activeNeighborhood === 'all' || p.neighborhood.toLowerCase().includes(this.activeNeighborhood.toLowerCase());
      return matchCat && matchNeigh;
    });
  }

  toggleBookmark(id) {
    if (this.bookmarks.has(id)) {
      this.bookmarks.delete(id);
    } else {
      this.bookmarks.add(id);
    }
    localStorage.setItem('small_london_saved', JSON.stringify(Array.from(this.bookmarks)));
    return this.bookmarks.has(id);
  }

  isBookmarked(id) {
    return this.bookmarks.has(id);
  }

  getBookmarkedPlaces() {
    return this.places.filter(p => this.bookmarks.has(p.id));
  }
}

window.PlacesManager = PlacesManager;

