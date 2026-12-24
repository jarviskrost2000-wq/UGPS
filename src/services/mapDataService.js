import { toFeatureCollection } from '../utils/geojson.js';
import { isValidCoordinate, getFeatureCenter } from '../utils/coordinates.js';

const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
];

// [west, south, east, north] for UNICAL area
const [west, south, east, north] = [8.333333, 4.933333, 8.366667, 4.958333];
const bbox = `${south},${west},${north},${east}`;

const query = `
[out:json][timeout:25];
(
  way["highway"](${bbox});
  way["building"](${bbox});
  way["landuse"="university"](${bbox});
  way["boundary"="campus"](${bbox});
  nwr["name"~"University of Calabar|UNICAL|Malabor",i](${bbox});
  node["amenity"~"university|college|hospital|library|school|cafe|restaurant|bank"](${bbox});
  node["tourism"="attraction"](${bbox});
);
out body geom;
`;

async function fetchFromOverpass(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({ data: query }),
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`Overpass request failed: ${response.status}`);
    }

    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function parseElements(elements = []) {
  const roads = [];
  const buildings = [];
  const boundaries = [];
  const landmarks = [];
  const searchablePlaces = [];

  for (const element of elements) {
    const tags = element.tags || {};

    if (element.type === 'way' && tags.highway && element.geometry) {
      const coordinates = element.geometry.map((p) => [p.lon, p.lat]);
      const feature = {
        type: 'Feature',
        properties: {
          id: element.id,
          name: tags.name || 'Unnamed Road',
          roadType: tags.highway,
          kind: 'road'
        },
        geometry: {
          type: 'LineString',
          coordinates
        }
      };

      roads.push(feature);

      if (tags.name) {
        searchablePlaces.push({
          id: `road-${element.id}`,
          name: tags.name,
          category: 'Road',
          center: getFeatureCenter(feature),
          feature
        });
      }
    }

    if (element.type === 'way' && tags.building && element.geometry) {
      const coordinates = element.geometry.map((p) => [p.lon, p.lat]);
      const isClosed =
        coordinates.length >= 4 &&
        coordinates[0][0] === coordinates.at(-1)[0] &&
        coordinates[0][1] === coordinates.at(-1)[1];

      if (isClosed) {
        const feature = {
          type: 'Feature',
          properties: {
            id: element.id,
            name: tags.name || 'Unnamed Building',
            buildingType: tags.building,
            kind: 'building'
          },
          geometry: {
            type: 'Polygon',
            coordinates: [coordinates]
          }
        };

        buildings.push(feature);

        if (tags.name) {
          searchablePlaces.push({
            id: `building-${element.id}`,
            name: tags.name,
            category: 'Building',
            center: getFeatureCenter(feature),
            feature
          });
        }
      }
    }

    if (
      element.type === 'way' &&
      element.geometry &&
      (tags.landuse === 'university' || tags.boundary === 'campus')
    ) {
      const coordinates = element.geometry.map((p) => [p.lon, p.lat]);
      const isClosed =
        coordinates.length >= 4 &&
        coordinates[0][0] === coordinates.at(-1)[0] &&
        coordinates[0][1] === coordinates.at(-1)[1];

      if (isClosed) {
        boundaries.push({
          type: 'Feature',
          properties: {
            name: tags.name || 'Campus boundary',
            osmId: element.id
          },
          geometry: {
            type: 'Polygon',
            coordinates: [coordinates]
          }
        });
      }
    }

    if (
      element.type === 'node' &&
      element.lat !== undefined &&
      element.lon !== undefined &&
      (tags.amenity || tags.tourism || tags.name)
    ) {
      if (!isValidCoordinate(element.lat, element.lon)) continue;

      const feature = {
        type: 'Feature',
        properties: {
          id: element.id,
          name: tags.name || 'Unnamed Place',
          category: tags.amenity || tags.tourism || 'landmark',
          kind: 'landmark'
        },
        geometry: {
          type: 'Point',
          coordinates: [element.lon, element.lat]
        }
      };

      landmarks.push(feature);

      if (tags.name) {
        searchablePlaces.push({
          id: `landmark-${element.id}`,
          name: tags.name,
          category: 'Landmark',
          center: [element.lon, element.lat],
          feature
        });
      }
    }
  }

  return {
    roads: toFeatureCollection(roads),
    buildings: toFeatureCollection(buildings),
    boundaries: toFeatureCollection(boundaries),
    landmarks: toFeatureCollection(landmarks),
    searchablePlaces
  };
}

export async function fetchUnicalMapData() {
  let lastError = null;

  for (const url of OVERPASS_URLS) {
    try {
      const data = await fetchFromOverpass(url, 15000);
      return parseElements(data.elements);
    } catch (error) {
      lastError = error;
    }
  }

  console.warn('All Overpass mirrors failed:', lastError);

  return {
    roads: toFeatureCollection(),
    buildings: toFeatureCollection(),
    boundaries: toFeatureCollection(),
    landmarks: toFeatureCollection(),
    searchablePlaces: []
  };
}