import * as maplibregl from 'maplibre-gl';
import { mapConfig, unicalBounds } from './mapConfig.js';
import { addMapControls } from './mapControl.js';
import { addSources, updateSources, updateRouteSource } from './sources/sources.js';
import { addAllLayers } from './layers/index.js';
import { fetchUnicalMapData } from '../services/mapDataService.js';
import { buildRoadGraph, computeRoute } from '../services/routingService.js';
import { registerMapClicks } from './interactions/mapClick.js';
import { registerMapHover } from './interactions/mapHover.js';
import { getCurrentLocation, watchUserLocation } from '../utils/geolocation.js';
import { distanceToPolyline } from '../utils/coordinates.js';

export const map = new maplibregl.Map(mapConfig);

// UI elements
const statusBox = document.getElementById('status-box');
const destInput = document.getElementById('destination-input');
const searchResultsList = document.getElementById('search-results');
const findRouteBtn = document.getElementById('find-route-btn');
const clearRouteBtn = document.getElementById('clear-route-btn');
const routeInfo = document.getElementById('route-info');
const routeDestName = document.getElementById('route-dest-name');
const routeDistance = document.getElementById('route-distance');
const routeNote = document.getElementById('route-note');
const wrongWayAlert = document.getElementById('wrong-way-alert');

// App state
let searchablePlaces = [];
let roadGraph = null;
let selectedPlace = null;
let activeRouteCoords = null;
let userMarker = null;
let destMarker = null;
let lastVibrationTime = 0;

function setStatus(message) {
  if (statusBox) {
    statusBox.textContent = message;
  }
}

function updateUserMarker(lngLat) {
  if (!userMarker) {
    userMarker = new maplibregl.Marker({ color: '#0f766e' })
      .setLngLat(lngLat)
      .addTo(map);
  } else {
    userMarker.setLngLat(lngLat);
  }
}

function checkOffRoute(userLngLat) {
  if (!activeRouteCoords || activeRouteCoords.length < 2) {
    wrongWayAlert.classList.add('hidden');
    return;
  }

  const distanceOffRoute = distanceToPolyline(userLngLat, activeRouteCoords);
  const OFF_ROUTE_THRESHOLD_METERS = 35;

  if (distanceOffRoute > OFF_ROUTE_THRESHOLD_METERS) {
    wrongWayAlert.classList.remove('hidden');

    const now = Date.now();
    if (navigator.vibrate && now - lastVibrationTime > 4000) {
      navigator.vibrate([250, 120, 250]);
      lastVibrationTime = now;
    }
  } else {
    wrongWayAlert.classList.add('hidden');
  }
}

function renderSearchResults(matches) {
  searchResultsList.innerHTML = '';

  if (!matches.length) {
    searchResultsList.classList.add('hidden');
    return;
  }

  for (const place of matches.slice(0, 8)) {
    const li = document.createElement('li');
    li.innerHTML = `
      <span>${place.name}</span>
      <span class="result-type">${place.category}</span>
    `;
    li.addEventListener('click', () => {
      selectedPlace = place;
      destInput.value = place.name;
      searchResultsList.classList.add('hidden');
      map.flyTo({ center: place.center, zoom: 17 });
    });
    searchResultsList.appendChild(li);
  }

  searchResultsList.classList.remove('hidden');
}

function clearRoute() {
  activeRouteCoords = null;
  selectedPlace = null;
  destInput.value = '';
  searchResultsList.classList.add('hidden');
  routeInfo.classList.add('hidden');
  wrongWayAlert.classList.add('hidden');
  updateRouteSource(map, []);

  if (destMarker) {
    destMarker.remove();
    destMarker = null;
  }
}

async function handleFindRoute() {
  const queryText = destInput.value.trim().toLowerCase();
  if (!queryText) {
    setStatus('Please enter a destination name first.');
    return;
  }

  if (!selectedPlace || selectedPlace.name.toLowerCase() !== queryText) {
    selectedPlace = searchablePlaces.find((p) =>
      p.name.toLowerCase().includes(queryText)
    );
  }

  if (!selectedPlace) {
    setStatus(`No campus place found matching "${destInput.value}".`);
    return;
  }

  setStatus('Getting your current location...');

  try {
    const loc = await getCurrentLocation();
    const startLngLat = [loc.longitude, loc.latitude];
    const endLngLat = selectedPlace.center;

    updateUserMarker(startLngLat);

    if (destMarker) destMarker.remove();
    destMarker = new maplibregl.Marker({ color: '#dc2626' })
      .setLngLat(endLngLat)
      .addTo(map);

    const route = computeRoute(startLngLat, endLngLat, roadGraph);
    activeRouteCoords = route.coordinates;
    updateRouteSource(map, activeRouteCoords);

    const bounds = new maplibregl.LngLatBounds();
    for (const c of activeRouteCoords) bounds.extend(c);
    map.fitBounds(bounds, { padding: 70 });

    routeDestName.textContent = selectedPlace.name;
    const dist =
      route.distanceMeters >= 1000
        ? `${(route.distanceMeters / 1000).toFixed(2)} km`
        : `${Math.round(route.distanceMeters)} m`;
    routeDistance.textContent = `Estimated distance: ${dist}`;
    routeNote.textContent = route.isDirectFallback
      ? 'Showing a direct line because this location is not yet connected to a mapped road.'
      : 'Following mapped UNICAL roads. Live wrong-way alerts are active.';

    routeInfo.classList.remove('hidden');
    wrongWayAlert.classList.add('hidden');
    setStatus(`Route ready to ${selectedPlace.name}.`);
  } catch (err) {
    setStatus(`Could not get your location: ${err.message}`);
  }
}

destInput.addEventListener('input', () => {
  const term = destInput.value.trim().toLowerCase();
  selectedPlace = null;

  if (!term) {
    searchResultsList.classList.add('hidden');
    return;
  }

  const matches = searchablePlaces.filter((place) =>
    place.name.toLowerCase().includes(term)
  );
  renderSearchResults(matches);
});

findRouteBtn.addEventListener('click', handleFindRoute);
clearRouteBtn.addEventListener('click', clearRoute);

window.addEventListener('resize', () => {
  map.resize();
});

map.on('load', async () => {
  map.resize();
  map.fitBounds(unicalBounds, { padding: 50 });

  addSources(map);
  addAllLayers(map);
  addMapControls(map);
  registerMapClicks(map);
  registerMapHover(map);

  setStatus('Map ready. Loading UNICAL places...');

  try {
    const data = await fetchUnicalMapData();
    updateSources(map, data);
    searchablePlaces = data.searchablePlaces || [];
    roadGraph = buildRoadGraph(data.roads);

    const buildingsCount = data.buildings?.features?.length || 0;
    const roadsCount = data.roads?.features?.length || 0;
    const landmarksCount = data.landmarks?.features?.length || 0;
    const boundariesCount = data.boundaries?.features?.length || 0;

    if (buildingsCount + roadsCount + landmarksCount + boundariesCount === 0) {
      setStatus(
        'Campus places could not load right now (Overpass slow or timed out). Base map is still usable.'
      );
    } else {
      setStatus(
        `Ready — ${buildingsCount} buildings, ${roadsCount} roads, ${landmarksCount} landmarks loaded.`
      );
    }
  } catch (error) {
    console.error('Unable to load geographical data:', error);
    setStatus(
      'Failed to load UNICAL map data from Overpass. Base map is still usable.'
    );
  }

  // Start watching live user position for wrong-way detection
  watchUserLocation(
    (loc) => {
      const lngLat = [loc.longitude, loc.latitude];
      updateUserMarker(lngLat);
      checkOffRoute(lngLat);
    },
    () => {
      // Permission denied or unavailable; handled on demand when user clicks Find Route
    }
  );
});
