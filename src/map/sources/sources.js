// enables the map area restriction
import { toFeatureCollection } from '../../utils/geojson.js';

export function addSources(map) {

    map.addSource('unical-boundary', {
        type: 'geojson',
        data: toFeatureCollection()
    });

    map.addSource('roads', {
        type: 'geojson',
        data: toFeatureCollection()
    });

    map.addSource('buildings', {
        type: 'geojson',
        data: toFeatureCollection()
    });

    map.addSource('landmarks', {
        type: 'geojson',
        data: toFeatureCollection()
    });

}

export function updateSources(map, data) {

    map.getSource('unical-boundary')
        .setData(data.boundaries);

    map.getSource('roads')
        .setData(data.roads);

    map.getSource('buildings')
        .setData(data.buildings);

    map.getSource('landmarks')
        .setData(data.landmarks);

}