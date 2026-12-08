// stuff
import { toFeatureCollection } from '../utils/geojson.js';

import { isValidCoordinate } from '../utils/coordinates.js';

const OVERPASS_URL =
    'https://overpass-api.de/api/interpreter';

const [west, south, east, north] = [
    8.333333,
    4.933333,
    8.366667,
    4.958333
];

const bbox = `${south},${west},${north},${east}`;

const query = `
[out:json][timeout:90];

(
    // Roads and pathways
    way["highway"](${bbox});

    // Building footprints
    way["building"](${bbox});

    // University land candidates
    way["landuse"="university"](${bbox});

    way["boundary"="campus"](${bbox});

    // Named university features
    nwr["name"~"University of Calabar|UNICAL",i](${bbox});

    // Points of interest
    node["amenity"~"university|college|hospital|library|school"](${bbox});

    node["tourism"="attraction"](${bbox});
);

out body geom;
`;

export async function fetchUnicalMapData() {

    const response = await fetch(OVERPASS_URL, {
        method: 'POST',

        headers: {
            'Content-Type':
                'application/x-www-form-urlencoded'
        },

        body: new URLSearchParams({
            data: query
        })
    });

    if (!response.ok) {
        throw new Error(
            `Overpass request failed: ${response.status}`
        );
    }

    const data = await response.json();

    const roads = [];
    const buildings = [];
    const boundaries = [];
    const landmarks = [];

    for (const element of data.elements) {

        const tags = element.tags || {};

        // Process road geometries
        if (
            element.type === 'way' &&
            tags.highway &&
            element.geometry
        ) {

            const coordinates = element.geometry.map(point => [
                point.lon,
                point.lat
            ]);

            roads.push({
                type: 'Feature',

                properties: {
                    id: element.id,
                    name: tags.name || 'Unnamed Road',
                    roadType: tags.highway
                },

                geometry: {
                    type: 'LineString',
                    coordinates
                }
            });

        }

        // Process building footprints
        else if (
            element.type === 'way' &&
            tags.building &&
            element.geometry
        ) {

            const coordinates = element.geometry.map(point => [
                point.lon,
                point.lat
            ]);

            // Only closed ways can be used as polygons
            if (
                coordinates.length >= 4 &&
                coordinates[0][0] === coordinates.at(-1)[0] &&
                coordinates[0][1] === coordinates.at(-1)[1]
            ) {

                buildings.push({
                    type: 'Feature',

                    properties: {
                        id: element.id,
                        name: tags.name || 'Unnamed Building',
                        buildingType: tags.building
                    },

                    geometry: {
                        type: 'Polygon',
                        coordinates: [coordinates]
                    }
                });

            }

        }

        // Find possible campus boundary polygons
        if (
            element.type === 'way' &&
            element.geometry &&
            (
                tags.landuse === 'university' ||
                tags.boundary === 'campus'
            )
        ) {

            const coordinates = element.geometry.map(point => [
                point.lon,
                point.lat
            ]);

            if (
                coordinates.length >= 4 &&
                coordinates[0][0] === coordinates.at(-1)[0] &&
                coordinates[0][1] === coordinates.at(-1)[1]
            ) {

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

        // Process named point landmarks
        if (
            element.type === 'node' &&
            element.lat !== undefined &&
            element.lon !== undefined &&
            (
                tags.amenity ||
                tags.tourism
            )
        ) {

            if (!isValidCoordinate(element.lat, element.lon)) {
                continue;
            }

            landmarks.push({
                type: 'Feature',

                properties: {
                    id: element.id,
                    name: tags.name || 'Unnamed Place',
                    category: tags.amenity || tags.tourism
                },

                geometry: {
                    type: 'Point',
                    coordinates: [
                        element.lon,
                        element.lat
                    ]
                }
            });

        }

    }

    return {
        roads: toFeatureCollection(roads),
        buildings: toFeatureCollection(buildings),
        boundaries: toFeatureCollection(boundaries),
        landmarks: toFeatureCollection(landmarks)
    };

}