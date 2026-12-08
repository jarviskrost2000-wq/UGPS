// setups the maplibre
import maplibregl from 'maplibre-gl';

import {
    mapConfig,
    unicalBounds
} from './mapConfig.js';

import { addMapControls }
    from './mapControls.js';

import {
    addSources,
    updateSources
} from './sources/sources.js';

import { addAllLayers }
    from './layers/index.js';

import { fetchUnicalMapData }
    from '../services/mapDataService.js';

import { registerMapClicks }
    from './interactions/mapClick.js';

import { registerMapHover }
    from './interactions/mapHover.js';

export const map = new maplibregl.Map(mapConfig);

map.on('load', async () => {

    console.log('Map initialized');

    // Position the initial view
    map.fitBounds(unicalBounds, {
        padding: 50
    });

    // Register geographical sources
    addSources(map);

    // Register visual layers
    addAllLayers(map);

    // Add navigation controls
    addMapControls(map);

    // Register interactions
    registerMapClicks(map);

    registerMapHover(map);

    // Retrieve geographical data
    try {

        console.log('Loading UNICAL geographical data...');

        const data = await fetchUnicalMapData();

        // Update the registered sources
        updateSources(map, data);

        console.log('UNICAL map data loaded');

        console.log({
            roads: data.roads.features.length,
            buildings: data.buildings.features.length,
            boundaries: data.boundaries.features.length,
            landmarks: data.landmarks.features.length
        });

        if (!data.boundaries.features.length) {
            console.warn(
                'No verified campus boundary polygon was found in the retrieved OSM ways.'
            );
        }

    } catch (error) {

        console.error(
            'Unable to load geographical data:',
            error
        );

    }

});