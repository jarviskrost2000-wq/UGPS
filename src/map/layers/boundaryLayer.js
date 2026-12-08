// enables location boundary
export function addBoundaryLayer(map) {

    map.addLayer({
        id: 'boundary-fill',

        type: 'fill',

        source: 'unical-boundary',

        paint: {
            'fill-color': '#16a34a',
            'fill-opacity': 0.08
        }
    });

    map.addLayer({
        id: 'boundary-outline',

        type: 'line',

        source: 'unical-boundary',

        paint: {
            'line-color': '#15803d',
            'line-width': 3
        }
    });

}