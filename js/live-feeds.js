// Small London — Live TfL Unified API, Open-Meteo London Weather & GMT/BST Clock
class LiveLondonFeeds {
  constructor() {
    this.tflStatus = [];
    this.weather = {
      temp: 12,
      code: 2,
      description: 'Partly Cloudy',
      icon: '⛅',
      isDay: 1,
      cloudCover: 45,
      windSpeed: 12,
      recommendedMood: 'daylight',
      live: false,
    };
    this.lineColors = {
      bakerloo: '#B36305',
      central: '#DC241F',
      circle: '#FFD300',
      district: '#00782A',
      elizabeth: '#6950A1',
      'hammersmith-city': '#F3A9BB',
      jubilee: '#A0A5A9',
      metropolitan: '#9B0056',
      northern: '#111111',
      piccadilly: '#003688',
      victoria: '#0098D4',
      'waterloo-city': '#95CDBA',
      dlr: '#00AFAD',
      'london-overground': '#EE7C0E',
      liberty: '#61686B',
      lioness: '#FFA600',
      mildmay: '#006FE6',
      suffragette: '#18A95D',
      weaver: '#9B0058',
      windrush: '#DC241F',
    };
    this.listeners = [];
  }

  onUpdate(fn) {
    this.listeners.push(fn);
  }

  emit() {
    for (const fn of this.listeners) fn({ tfl: this.tflStatus, weather: this.weather });
  }

  getLondonClock() {
    const now = new Date();
    try {
      const timeStr = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/London',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(now);
      const hour = parseInt(timeStr.split(':')[0], 10);
      return { timeStr, hour };
    } catch {
      const h = now.getUTCHours();
      const m = String(now.getUTCMinutes()).padStart(2, '0');
      return { timeStr: `${String(h).padStart(2, '0')}:${m}`, hour: h };
    }
  }

  async fetchAll() {
    await Promise.allSettled([this.fetchTflStatus(), this.fetchLondonWeather()]);
    this.emit();
  }

  async fetchTflStatus() {
    const fallback = [
      { id: 'central', name: 'Central', status: 'Good Service', severity: 10 },
      { id: 'piccadilly', name: 'Piccadilly', status: 'Good Service', severity: 10 },
      { id: 'elizabeth', name: 'Elizabeth line', status: 'Good Service', severity: 10 },
      { id: 'jubilee', name: 'Jubilee', status: 'Good Service', severity: 10 },
      { id: 'northern', name: 'Northern', status: 'Good Service', severity: 10 },
      { id: 'victoria', name: 'Victoria', status: 'Good Service', severity: 10 },
      { id: 'district', name: 'District', status: 'Good Service', severity: 10 },
      { id: 'circle', name: 'Circle', status: 'Good Service', severity: 10 },
      { id: 'bakerloo', name: 'Bakerloo', status: 'Good Service', severity: 10 },
      { id: 'metropolitan', name: 'Metropolitan', status: 'Good Service', severity: 10 },
      { id: 'dlr', name: 'DLR', status: 'Good Service', severity: 10 },
    ];

    try {
      const res = await fetch(
        'https://api.tfl.gov.uk/Line/Mode/tube,elizabeth-line,dlr/Status',
        { headers: { Accept: 'application/json' } }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      this.tflStatus = data.map((line) => {
        const st = (line.lineStatuses && line.lineStatuses[0]) || {};
        return {
          id: line.id,
          name: line.name,
          color: this.lineColors[line.id] || '#0019A8',
          status: st.statusSeverityDescription || 'Good Service',
          severity: st.statusSeverity ?? 10,
          reason: st.reason || '',
          live: true,
        };
      });
    } catch (err) {
      console.warn('TfL API fallback active:', err.message);
      this.tflStatus = fallback.map((l) => ({
        ...l,
        color: this.lineColors[l.id] || '#0019A8',
        reason: '',
        live: false,
      }));
    }
  }

  async fetchLondonWeather() {
    try {
      const url =
        'https://api.open-meteo.com/v1/forecast?latitude=51.5074&longitude=-0.1278&current=temperature_2m,weather_code,is_day,wind_speed_10m,cloud_cover&timezone=Europe%2FLondon';
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const c = data.current || {};
      const code = c.weather_code ?? 2;
      const isDay = c.is_day ?? 1;
      const info = this.decodeWMO(code, isDay);

      let mood = 'daylight';
      if (!isDay) {
        mood = code >= 51 ? 'rain-night' : 'night';
      } else if (code >= 51) {
        mood = 'drizzle';
      } else if (code === 45 || code === 48) {
        mood = 'fog';
      } else {
        const { hour } = this.getLondonClock();
        if (hour >= 16 && hour <= 19) mood = 'golden';
        else if (hour >= 6 && hour <= 8) mood = 'golden';
        else mood = 'daylight';
      }

      this.weather = {
        temp: Math.round(c.temperature_2m ?? 12),
        code,
        description: info.label,
        icon: info.icon,
        isDay,
        cloudCover: c.cloud_cover ?? 50,
        windSpeed: Math.round(c.wind_speed_10m ?? 10),
        recommendedMood: mood,
        live: true,
      };
    } catch (err) {
      console.warn('Weather API fallback active:', err.message);
    }
  }

  decodeWMO(code, isDay) {
    if (code === 0) return { label: isDay ? 'Clear Sky' : 'Clear Night', icon: isDay ? '☀️' : '🌙' };
    if (code <= 3) return { label: isDay ? 'Partly Cloudy' : 'Cloudy Night', icon: isDay ? '⛅' : '☁️' };
    if (code === 45 || code === 48) return { label: 'Thames Mist', icon: '🌫️' };
    if (code >= 51 && code <= 57) return { label: 'London Drizzle', icon: '🌦️' };
    if (code >= 61 && code <= 67) return { label: 'Steady Rain', icon: '🌧️' };
    if (code >= 71 && code <= 77) return { label: 'Snow Flurries', icon: '❄️' };
    if (code >= 80 && code <= 82) return { label: 'Passing Showers', icon: '🌦️' };
    if (code >= 95) return { label: 'Thunderstorm', icon: '⛈️' };
    return { label: 'Overcast', icon: '☁️' };
  }
}

window.LiveLondonFeeds = LiveLondonFeeds;

