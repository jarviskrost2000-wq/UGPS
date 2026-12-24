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

  map.addSource('active-route', {
    type: 'geojson',
    data: toFeatureCollection()
  });
}

export function updateSources(map, data) {
  map.getSource('unical-boundary').setData(data.boundaries);
  map.getSource('roads').setData(data.roads);
  map.getSource('buildings').setData(data.buildings);
  map.getSource('landmarks').setData(data.landmarks);
}

export function updateRouteSource(map, coordinates) {
  const source = map.getSource('active-route');
  if (!source) return;

  if (!coordinates || coordinates.length < 2) {
    source.setData(toFeatureCollection());
    return;
  }

  source.setData(
    toFeatureCollection([
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates
        }
      }
    ])
  );
}
