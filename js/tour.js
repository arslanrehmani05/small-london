// Small London - London Cab TV Tour (Cinematic Autopilot Guide)
class LondonTour {
  constructor(map, placesManager) {
    this.map = map;
    this.placesManager = placesManager;
    this.isActive = false;
    this.currentIndex = 0;
    this.timer = null;

    // Curated Cinematic Tour Stops
    this.stops = [
      {
        id: 'big-ben-westminster',
        title: 'Westminster & Big Ben',
        narrative: 'Welcome to London! The Great Bell of Elizabeth Tower rings out across the Thames as red double-deckers rumble across Westminster Bridge.',
        duration: 7000,
      },
      {
        id: 'london-eye',
        title: 'The London Eye & South Bank',
        narrative: 'Across the water, the Millennium Wheel turns gracefully above riverside buskers and evening strollers on the South Bank.',
        duration: 6500,
      },
      {
        id: 'the-french-house',
        title: 'Soho & The French House',
        narrative: 'Diving into Soho’s bohemian labyrinth. Charles de Gaulle and Dylan Thomas drank here — half pints of chilled cider only!',
        duration: 7000,
      },
      {
        id: 'dishoom-covent-garden',
        title: 'Dishoom & Covent Garden',
        narrative: 'The fragrance of toasted cardamom and 24-hour slow-simmered black daal wafts down Upper St Martin’s Lane.',
        duration: 6500,
      },
      {
        id: 'st-pauls-cathedral',
        title: 'St Paul’s Cathedral',
        narrative: 'Sir Christopher Wren’s colossal dome towers over the City of London, a timeless symbol of British resilience.',
        duration: 7000,
      },
      {
        id: 'borough-market',
        title: 'Borough Market & Padella',
        narrative: 'Trading for over a millennium under Victorian railway arches: bubbling raclette cheese, fresh native oysters, and silk handkerchief pasta.',
        duration: 7000,
      },
      {
        id: 'the-shard',
        title: 'The Shard',
        narrative: ' पश्चिमी Europe’s tallest spire rises 72 storeys in glass, reflecting the ever-changing London clouds.',
        duration: 6500,
      },
      {
        id: 'tower-bridge',
        title: 'Tower Bridge & The River Thames',
        narrative: 'The definitive silhouette of the capital. Victorian steam bascules lifting high as Thames Clippers cruise beneath.',
        duration: 7500,
      }
    ];

    this.tvBarEl = document.getElementById('tv-bar');
    this.tvTitleEl = document.getElementById('tv-title');
    this.tvSubtitleEl = document.getElementById('tv-subtitle');
  }

  start() {
    this.isActive = true;
    this.currentIndex = 0;
    if (this.tvBarEl) this.tvBarEl.hidden = false;
    this.visitCurrentStop();
  }

  stop() {
    this.isActive = false;
    clearTimeout(this.timer);
    if (this.tvBarEl) this.tvBarEl.hidden = true;
  }

  toggle() {
    if (this.isActive) {
      this.stop();
    } else {
      this.start();
    }
    return this.isActive;
  }

  next() {
    this.currentIndex = (this.currentIndex + 1) % this.stops.length;
    this.visitCurrentStop();
  }

  prev() {
    this.currentIndex = (this.currentIndex - 1 + this.stops.length) % this.stops.length;
    this.visitCurrentStop();
  }

  visitCurrentStop() {
    if (!this.isActive) return;
    clearTimeout(this.timer);

    const stop = this.stops[this.currentIndex];
    const place = this.placesManager.getPlaceById(stop.id);

    if (place) {
      this.map.flyTo(place.coord.x, place.coord.y, 1.45);
      this.map.selectedPlace = place;
    }

    if (this.tvTitleEl) {
      this.tvTitleEl.textContent = `${this.currentIndex + 1}/${this.stops.length}: ${stop.title}`;
    }
    if (this.tvSubtitleEl) {
      this.tvSubtitleEl.textContent = stop.narrative;
    }

    this.timer = setTimeout(() => {
      if (this.isActive) {
        this.next();
      }
    }, stop.duration);
  }
}

window.LondonTour = LondonTour;

