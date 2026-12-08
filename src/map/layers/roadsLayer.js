// enables roads layers
export function addRoadsLayer(map) {

    map.addLayer({
        id: 'roads-layer',

        type: 'line',

        source: 'roads',

        paint: {
            'line-color': '#e67e22',
            'line-width': [
                'interpolate',
                ['linear'],
                ['zoom'],
                12, 1,
                18, 4
            ]
        }
    });

}