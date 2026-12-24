import { toFeatureCollection } from '../utils/geojson.js';
import { isValidCoordinate, getFeatureCenter } from '../utils/coordinates.js';

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

// [west, south, east, north] for UNICAL area
const [west, south, east, north] = [8.333333, 4.933333, 8.366667, 4.958333];
const bbox = `${south},${west},${north},${east}`;

const query = `
[out:json][timeout:60];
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

export async function fetchUnicalMapData() {
  const response = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({ data: query })
  });

  if (!response.ok) {
    throw new Error(`Overpass request failed: ${response.status}`);
  }

  const data = await response.json();

  const roads = [];
  const buildings = [];
  const boundaries = [];
  const landmarks = [];
  const searchablePlaces = [];

  for (const element of data.elements || []) {
    const tags = element.tags || {};

    // Roads and walkways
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

    // Buildings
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

    // Campus boundaries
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

    // Landmarks & named points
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
