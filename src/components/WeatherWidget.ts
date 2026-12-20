import { UI_ICONS, createSvgIcon } from '../services/icons';
import { store } from '../services/storage';
import { describeWeatherCode, fetchWeather, searchCities } from '../services/weather';
import type { WeatherData } from '../types';

export class WeatherWidget {
  private el: HTMLElement;
  private currentCity = '';
  private editingCity = false;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('section');
    this.el.className = 'weather-widget';
    this.el.setAttribute('aria-label', 'Weather');
    parent.appendChild(this.el);
  }

  async load(city: string, force = false): Promise<void> {
    if (!force && city === this.currentCity && this.el.childElementCount > 0) return;
    this.currentCity = city;

    if (this.el.childElementCount === 0) {
      this.renderLoading(city);
    }

    try {
      const data = await fetchWeather(city, force);
      this.renderData(data);
    } catch {
      this.renderError(city);
    }
  }

  private renderLoading(city: string): void {
    this.el.innerHTML = `
      <div class="weather-top">
        <span class="weather-city">${this.escapeHtml(city)}</span>
        <span class="weather-feels">Loading...</span>
      </div>
    `;
  }

  private renderError(city: string): void {
    this.el.innerHTML = '';
    const top = document.createElement('div');
    top.className = 'weather-top';

    const cityBtn = document.createElement('button');
    cityBtn.type = 'button';
    cityBtn.className = 'weather-city-btn';
    cityBtn.textContent = city;
    cityBtn.title = 'Click to change city';
    cityBtn.addEventListener('click', () => this.openCityEditor());

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'weather-feels weather-retry';
    retryBtn.textContent = 'Unavailable · Retry';
    retryBtn.addEventListener('click', () => void this.load(this.currentCity, true));

    top.append(cityBtn, retryBtn);
    this.el.appendChild(top);
  }

  private openCityEditor(): void {
    if (this.editingCity) return;
    this.editingCity = true;

    const top = this.el.querySelector('.weather-top');
    if (!top) return;

    const wrap = document.createElement('div');
    wrap.className = 'weather-city-form city-autocomplete-wrap';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'weather-city-input';
    input.value = this.currentCity;
    input.placeholder = 'Search city...';
    input.autocomplete = 'off';

    const dropdown = document.createElement('div');
    dropdown.className = 'city-suggestions';
    dropdown.hidden = true;

    wrap.append(input, dropdown);
    top.replaceChildren(wrap);
    input.focus();
    input.select();

    const finish = (selectedCity?: string) => {
      if (!this.editingCity) return;
      this.editingCity = false;
      dropdown.hidden = true;
      if (selectedCity && selectedCity !== this.currentCity) {
        store.updateSettings({ weatherCity: selectedCity });
        void this.load(selectedCity, true);
      } else {
        void this.load(this.currentCity, false);
      }
    };

    let debounce = 0;
    input.addEventListener('input', () => {
      clearTimeout(debounce);
      const q = input.value.trim();
      if (q.length < 2) {
        dropdown.hidden = true;
        return;
      }
      debounce = window.setTimeout(async () => {
        const results = await searchCities(q);
        dropdown.innerHTML = '';
        if (results.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'city-suggestion-empty';
          empty.textContent = 'No cities found';
          dropdown.appendChild(empty);
        } else {
          results.forEach((city) => {
            const opt = document.createElement('button');
            opt.type = 'button';
            opt.className = 'city-suggestion-item';
            const nameSpan = document.createElement('span');
            nameSpan.textContent = city.name;
            const subSpan = document.createElement('span');
            subSpan.className = 'city-suggestion-sub';
            subSpan.textContent = [city.admin1, city.country].filter(Boolean).join(', ');
            opt.append(nameSpan, subSpan);
            opt.addEventListener('mousedown', (e) => {
              e.preventDefault();
              finish(city.name);
            });
            dropdown.appendChild(opt);
          });
        }
        dropdown.hidden = false;
      }, 240);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        finish();
      }
    });

    input.addEventListener('blur', () => {
      setTimeout(() => finish(), 160);
    });
  }

  private renderData(data: WeatherData): void {
    this.el.innerHTML = '';

    // Top row: City + Feels like
    const top = document.createElement('div');
    top.className = 'weather-top';

    const cityBtn = document.createElement('button');
    cityBtn.type = 'button';
    cityBtn.className = 'weather-city-btn';
    cityBtn.textContent = data.city;
    cityBtn.title = 'Click to change city';
    cityBtn.addEventListener('click', () => this.openCityEditor());

    const feels = document.createElement('span');
    feels.className = 'weather-feels';
    feels.textContent = `Feels ${data.feelsLike}°`;

    top.append(cityBtn, feels);

    // Main row: Icon + Condition | Big Temp
    const main = document.createElement('div');
    main.className = 'weather-main';

    const condWrap = document.createElement('div');
    condWrap.className = 'weather-cond-wrap';

    const meta = describeWeatherCode(data.weatherCode);
    const iconSvg = createSvgIcon(UI_ICONS[meta.icon], 28, 'weather-main-icon');

    const desc = document.createElement('span');
    desc.className = 'weather-desc';
    desc.textContent = data.description;

    condWrap.append(iconSvg, desc);

    const temp = document.createElement('div');
    temp.className = 'weather-temp';
    temp.textContent = `${data.temperature}°`;

    main.append(condWrap, temp);

    // Divider
    const divider = document.createElement('div');
    divider.className = 'weather-divider';

    // Forecast row
    const forecastRow = document.createElement('div');
    forecastRow.className = 'weather-forecast';

    data.forecast.forEach((day) => {
      const dayEl = document.createElement('div');
      dayEl.className = 'weather-day';

      const name = document.createElement('div');
      name.className = 'weather-day-name';
      name.textContent = day.dayName;

      const dayMid = document.createElement('div');
      dayMid.className = 'weather-day-mid';
      const dayMeta = describeWeatherCode(day.weatherCode);
      dayMid.appendChild(createSvgIcon(UI_ICONS[dayMeta.icon], 15));
      const dayTemp = document.createElement('span');
      dayTemp.textContent = `${day.tempMax}°`;
      dayMid.appendChild(dayTemp);

      const dayDesc = document.createElement('div');
      dayDesc.className = 'weather-day-desc';
      dayDesc.textContent = dayMeta.label;

      dayEl.append(name, dayMid, dayDesc);
      forecastRow.appendChild(dayEl);
    });

    this.el.append(top, main, divider, forecastRow);
  }

  private escapeHtml(str: string): string {
    return str.replace(/[&<>"']/g, (c) => {
      const map: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };
      return map[c] ?? c;
    });
  }
}
