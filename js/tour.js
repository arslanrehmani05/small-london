// Small London — Cinematic "London TV" Autopilot Tour (works seamlessly in Atlas & 3D modes)
class LondonTour {
  constructor(options) {
    this.onVisit = options.onVisit;
    this.onStop = options.onStop;
    this.isActive = false;
    this.index = 0;
    this.timer = null;

    this.stops = [
      {
        id: 'big-ben-westminster',
        title: 'Elizabeth Tower & Westminster Bridge',
        narrative: 'Begin beside the Palace of Westminster as Routemaster buses stream across the emerald iron arches of Westminster Bridge.',
        duration: 7200,
      },
      {
        id: 'london-eye',
        title: 'The London Eye & South Bank',
        narrative: 'Across the Thames, 32 glass capsules turn quietly above riverside bookstalls and South Bank musicians.',
        duration: 6800,
      },
      {
        id: 'the-french-house',
        title: 'Soho & The French House',
        narrative: 'Into Soho’s tightly packed Georgian lanes: no music, no screens, and chilled Breton cider poured strictly in half-pints.',
        duration: 7000,
      },
      {
        id: 'dishoom-covent-garden',
        title: 'Covent Garden & Dishoom',
        narrative: 'Toasted cardamom, smoky chargrills, and 24-hour black daal echoing the vanished Irani cafés of 1960s Bombay.',
        duration: 6800,
      },
      {
        id: 'st-pauls-cathedral',
        title: 'St Paul’s Cathedral',
        narrative: 'Sir Christopher Wren’s Portland stone dome rises 111 metres above the City, linked straight to Tate Modern across the Millennium Bridge.',
        duration: 7200,
      },
      {
        id: 'borough-market',
        title: 'Borough Market & Padella',
        narrative: 'A thousand years of London trading beneath Victorian railway arches — molten raclette, native oysters, and silk-rolled pasta.',
        duration: 7200,
      },
      {
        id: 'the-shard',
        title: 'The Shard',
        narrative: 'Western Europe’s tallest glass spire rises 72 storeys above London Bridge, mirroring every shift of the British sky.',
        duration: 6800,
      },
      {
        id: 'tower-bridge',
        title: 'Tower Bridge & The Pool of London',
        narrative: 'Victorian Gothic towers painted Royal Blue, lifting 1,000-tonne bascules as Thames Clippers glide underneath.',
        duration: 7500,
      },
    ];

    this.barEl = document.getElementById('tv-bar');
    this.titleEl = document.getElementById('tv-title');
    this.subtitleEl = document.getElementById('tv-subtitle');
    this.progressEl = document.getElementById('tv-progress');
  }

  start() {
    this.isActive = true;
    this.index = 0;
    this.barEl.hidden = false;
    this.visit();
  }

  stop() {
    this.isActive = false;
    clearTimeout(this.timer);
    this.barEl.hidden = true;
    if (this.onStop) this.onStop();
  }

  toggle() {
    if (this.isActive) this.stop();
    else this.start();
    return this.isActive;
  }

  next() {
    this.index = (this.index + 1) % this.stops.length;
    this.visit();
  }

  prev() {
    this.index = (this.index - 1 + this.stops.length) % this.stops.length;
    this.visit();
  }

  visit() {
    if (!this.isActive) return;
    clearTimeout(this.timer);
    const stop = this.stops[this.index];
    this.titleEl.textContent = stop.title;
    this.subtitleEl.textContent = stop.narrative;
    this.progressEl.textContent = `${this.index + 1} / ${this.stops.length}`;

    if (this.onVisit) this.onVisit(stop);

    this.timer = setTimeout(() => {
      if (this.isActive) this.next();
    }, stop.duration);
  }
}

window.LondonTour = LondonTour;
