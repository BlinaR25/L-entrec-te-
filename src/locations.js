import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { gsap } from 'gsap';
import { venues } from './venues.js';

const list = document.querySelector('#city-list');
const photo = document.querySelector('#location-photo');
const caption = document.querySelector('#location-caption');
const city = document.querySelector('#location-city');
const country = document.querySelector('#location-country');
const locationDistance = document.querySelector('#location-distance');
const address = document.querySelector('#location-address');
const telephone = document.querySelector('#location-phone');
const hours = document.querySelector('#location-hours');
const directions = document.querySelector('#location-directions');
const official = document.querySelector('#location-official');
const overview = document.querySelector('#map-overview');
const nearestButtons = [...document.querySelectorAll('[data-find-nearest]')];
const finder = document.querySelector('#restaurant-finder');
const feedback = document.querySelector('#finder-feedback');
const finderHeading = document.querySelector('#finder-heading');
const nearestStatus = document.querySelector('#nearest-status');
const citySearch = document.querySelector('#city-search');
const cityQuery = document.querySelector('#city-query');
const citySearchStatus = document.querySelector('#city-search-status');
const mapStatus = document.querySelector('#map-status');
const mapElement = document.querySelector('#location-map');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const outlineBounds = L.latLngBounds([[38.4, -5.75], [49.2, 6.2]]);
const streetZoom = 16;
const earthRadiusKm = 6371.0088;
const longDistanceKm = 150;
const numberFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
let selected = venues[0];
let map;
let detailAnimation;
let markers = [];
let outlines = [];
let nearestMatch;
let finding = false;
let requestId = 0;
let mapReveal;

const buttons = venues.map((venue) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.city = venue.id;
  button.textContent = venue.city;
  button.setAttribute('aria-controls', 'location-detail');
  button.addEventListener('click', () => chooseVenue(venue));
  return button;
});
list.replaceChildren(...buttons);

function updateDetail(venue) {
  city.textContent = venue.city;
  country.textContent = venue.country;
  address.replaceChildren(venue.street, document.createElement('br'), venue.postal);
  telephone.textContent = venue.telephone;
  telephone.href = 'tel:' + venue.telephone.replaceAll(' ', '');
  official.href = venue.official ?? 'https://www.entrecote.fr/contact/';
  const destination = encodeURIComponent('L’Entrecôte, ' + [venue.street, venue.postal, venue.country].join(', '));
  directions.href = 'https://www.google.com/maps/dir/?api=1&destination=' + destination;
  if (photo.dataset.venue !== venue.id) {
    photo.dataset.venue = venue.id;
    photo.alt = venue.photoAlt ?? 'Illustrative brasserie exterior in ' + venue.city;
    photo.src = '/assets/journey/' + venue.id + '.webp';
    caption.replaceChildren(venue.photoCaption ?? 'Illustrative streetscape · ' + venue.city);
    if (venue.photoCredit) {
      const creditLink = document.createElement('a');
      creditLink.href = venue.photoCredit;
      creditLink.textContent = venue.creditText;
      caption.append(' ', creditLink);
    }
  }

  const schedule = document.createElement('p');
  schedule.append('Daily · Lunch ' + (venue.lunch ?? '12:00–14:00'), document.createElement('br'), 'Dinner ' + (venue.dinner ?? '19:00–22:15'));
  hours.replaceChildren(schedule);
  if (venue.hoursNote) {
    const note = document.createElement('p');
    note.textContent = venue.hoursNote;
    hours.append(note);
  }

  if (!reduced.matches) {
    detailAnimation?.kill();
    detailAnimation = gsap.fromTo([photo, city], { opacity: .54 }, { opacity: 1, duration: .38, ease: 'power2.out' });
  }
}

function selectVenue(venue, zoom = false) {
  cancelMapReveal();
  const changed = venue !== selected;
  selected = venue;
  const match = nearestMatch?.venue === venue ? nearestMatch : null;
  buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(venues[index] === venue)));
  if (changed || !city.textContent) updateDetail(venue);
  locationDistance.hidden = !match;
  locationDistance.textContent = match ? match.distance + ' in a straight line' : '';
  markers.forEach((marker, index) => {
    const active = venues[index] === venue;
    const markerElement = marker.getElement();
    markerElement?.classList.toggle('is-selected', active);
    markerElement?.classList.toggle('is-nearest', active && Boolean(match));
    marker.setZIndexOffset(active ? 500 : 0);
    if (active) marker.openTooltip();
    else marker.closeTooltip();
  });

  if (zoom) zoomToVenue(venue);
}

function zoomToVenue(venue) {
  map.stop();
  if (reduced.matches) map.setView(venue.coordinates, streetZoom, { animate: false });
  else map.flyTo(venue.coordinates, streetZoom, { duration: 1.05 });
}

function showOverview() {
  if (!map) return;
  cancelMapReveal();
  map.stop();
  map.fitBounds(outlineBounds, { padding: [19, 24], maxZoom: 6, animate: !reduced.matches });
}

function startMap() {
  map = L.map(mapElement, {
    zoomSnap: .25, minZoom: 3, maxZoom: 19, scrollWheelZoom: false,
    zoomAnimation: !reduced.matches, fadeAnimation: !reduced.matches,
    attributionControl: true,
  });
  map.attributionControl.setPrefix(false);
  map.attributionControl.addAttribution('<a href="https://www.naturalearthdata.com/">Natural Earth</a>');
  const outlinePane = map.createPane('countryOutline');
  outlinePane.style.zIndex = '150';

  const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    referrerPolicy: 'strict-origin-when-cross-origin',
    keepBuffer: 0,
    updateWhenIdle: true,
    maxZoom: 19,
  });

  tiles.on('tileerror', () => {
    mapStatus.textContent = 'Some street tiles could not load. Directions are still available.';
  });
  tiles.on('tileload', () => { if (mapStatus.textContent) mapStatus.textContent = ''; });
  map.on('zoomend', () => {
    if (map.getZoom() >= 9 && !map.hasLayer(tiles)) tiles.addTo(map);
    else if (map.getZoom() < 9 && map.hasLayer(tiles)) {
      tiles.remove();
      mapStatus.textContent = '';
    }
  });

  fetch('/assets/journey/countries.geojson').then((response) => {
    if (!response.ok) throw new Error('Country outlines unavailable');
    return response.json();
  }).then((countries) => {
    outlines = countries.features;
    L.geoJSON(countries, {
      pane: 'countryOutline', interactive: false,
      style: ({ properties }) => ({
        color: '#a48260', weight: .85, opacity: 1,
        fillColor: ['France', 'Spain'].includes(properties.name) ? '#efdcac' : '#e0dfce',
        fillOpacity: 1,
      }),
    }).addTo(map);
  }).catch(() => { mapStatus.textContent = 'Country outlines could not load. Restaurant pins are still available.'; });

  showOverview();
  markers = venues.map((venue) => {
    const icon = L.divIcon({ className: 'map-marker', html: '<span aria-hidden="true"></span>', iconSize: [21, 21], iconAnchor: [10, 10] });
    const marker = L.marker(venue.coordinates, { icon, title: venue.city, alt: venue.city, keyboard: true, autoPanOnFocus: false })
      .addTo(map)
      .bindTooltip(venue.city, { direction: 'top', offset: [0, -11] });
    marker.getElement()?.setAttribute('aria-label', venue.city + ' restaurant');
    marker.on('click', () => chooseVenue(venue));
    return marker;
  });
  selectVenue(selected);
  overview.addEventListener('click', showOverview);
}

function haversineDistance(latitude, longitude, [destinationLat, destinationLon]) {
  const radians = Math.PI / 180;
  const latitudeTerm = Math.sin((destinationLat - latitude) * radians / 2) ** 2;
  const longitudeTerm = Math.sin((destinationLon - longitude) * radians / 2) ** 2;
  const haversine = latitudeTerm + Math.cos(latitude * radians) * Math.cos(destinationLat * radians) * longitudeTerm;
  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(haversine)));
}

function insideRing(latitude, longitude, ring) {
  let inside = false;
  for (let current = 0, previous = ring.length - 1; current < ring.length; previous = current++) {
    const [x, y] = ring[current];
    const [lastX, lastY] = ring[previous];
    if ((y > latitude) !== (lastY > latitude) && longitude < x + (lastX - x) * (latitude - y) / (lastY - y)) {
      inside = !inside;
    }
  }
  return inside;
}

function countryAt(latitude, longitude) {
  return outlines.find(({ geometry }) => geometry.coordinates.some(([outer, ...holes]) => (
    insideRing(latitude, longitude, outer) && !holes.some((hole) => insideRing(latitude, longitude, hole))
  )))?.properties.name;
}

function formatDistance(kilometres) {
  if (kilometres < .1) return 'Under 100 m';
  if (kilometres < .95) return 'About ' + numberFormat.format(Math.round(kilometres * 20) * 50) + ' m';
  const rounded = kilometres < 10 ? Math.round(kilometres * 10) / 10 : Math.round(kilometres);
  return 'About ' + numberFormat.format(rounded) + ' km';
}

function setFinderStatus(state, heading = '', message = '') {
  finding = state === 'loading';
  feedback.dataset.state = state;
  finderHeading.textContent = heading;
  nearestStatus.textContent = message;
  nearestButtons.forEach((button) => {
    button.setAttribute('aria-disabled', String(finding));
    button.setAttribute('aria-busy', String(finding));
  });
}

function chooseVenue(venue) {
  if (finding) {
    requestId++;
    setFinderStatus('idle');
  }
  if (nearestMatch && nearestMatch.venue !== venue) {
    nearestMatch = undefined;
    setFinderStatus('idle');
  }
  selectVenue(venue, true);
}

function scrollToFinder(focusTarget) {
  focusTarget.focus({ preventScroll: true });
  finder.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'auto' : 'smooth' });
}

function cancelMapReveal() {
  mapReveal?.disconnect();
  mapReveal = undefined;
}

function showManualSearch(state, heading, message) {
  setFinderStatus(state, heading, message);
  citySearch.hidden = false;
  updateCitySearch();
  scrollToFinder(cityQuery);
}

function updateCitySearch() {
  const normalize = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  const query = normalize(cityQuery.value);
  buttons.forEach((button) => { button.hidden = !normalize(button.textContent).includes(query); });
  const count = buttons.filter((button) => !button.hidden).length;
  citySearchStatus.textContent = count ? '' : 'No restaurants match that city. Try another name.';
}

cityQuery.addEventListener('input', updateCitySearch);
citySearch.addEventListener('submit', (event) => {
  event.preventDefault();
  const matches = buttons.filter((button) => !button.hidden);
  if (matches.length === 1) matches[0].click();
  matches[0]?.focus();
});

function revealNearest(venue) {
  selectVenue(venue);
  if (reduced.matches) {
    zoomToVenue(venue);
  } else {
    // Begin the flight once the map has come into view from the hero or invitation.
    const observer = new IntersectionObserver(([entry]) => {
      if (mapReveal !== observer || entry.intersectionRatio < .22) return;
      cancelMapReveal();
      zoomToVenue(venue);
    }, { threshold: .22 });
    mapReveal = observer;
    observer.observe(mapElement);
  }
  scrollToFinder(finder);
}

function requestNearest() {
  if (finding) return;
  const currentRequest = ++requestId;
  nearestMatch = undefined;
  selectVenue(selected);
  if (!navigator.geolocation || !window.isSecureContext) {
    showManualSearch('unavailable', 'Location is unavailable', 'Search by city or select a restaurant below.');
    return;
  }

  setFinderStatus('loading', 'Finding your closest restaurant', 'Allow location access in your browser to continue.');
  navigator.geolocation.getCurrentPosition(({ coords: { latitude, longitude } }) => {
    if (currentRequest !== requestId) return;
    let closest = venues[0];
    let minimum = Infinity;
    for (const venue of venues) {
      const distance = haversineDistance(latitude, longitude, venue.coordinates);
      if (distance < minimum) {
        closest = venue;
        minimum = distance;
      }
    }
    nearestMatch = { venue: closest, distance: formatDistance(minimum) };
    const visitorCountry = countryAt(latitude, longitude);
    const borderNote = visitorCountry && visitorCountry !== closest.country ? ' The restaurant is across a national border.' : '';
    const travelNote = minimum >= longDistanceKm ? ' Check directions for the full travel distance.' : '';
    citySearch.reset();
    updateCitySearch();
    citySearch.hidden = true;
    setFinderStatus('success', 'Closest of six restaurants · ' + closest.city + ', ' + closest.country,
      nearestMatch.distance + ' in a straight line.' + borderNote + travelNote);
    revealNearest(closest);
  }, ({ code }) => {
    if (currentRequest !== requestId) return;
    if (code === 1) {
      showManualSearch('denied', 'Location access is off', 'Search by city or choose a restaurant below.');
    } else {
      const reason = code === 3 ? 'The location request timed out.' : 'Your browser couldn’t determine your location.';
      showManualSearch('unavailable', 'Location is unavailable', reason + ' Search by city or choose a restaurant below.');
    }
  }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 });
}

nearestButtons.forEach((button) => button.addEventListener('click', requestNearest));

selectVenue(selected);
startMap();
