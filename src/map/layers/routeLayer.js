export function addRouteLayer(map) {
  map.addLayer({
    id: 'route-layer',
    type: 'line',
    source: 'active-route',
    layout: {
      'line-join': 'round',
      'line-cap': 'round'
    },
    paint: {
      'line-color': '#2563eb',
      'line-width': 5,
      'line-opacity': 0.9
    }
  });
}
