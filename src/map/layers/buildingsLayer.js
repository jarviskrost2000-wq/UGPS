// enables building layers
export function addBuildingsLayer(map) {

    map.addLayer({
        id: 'buildings-layer',

        type: 'fill',

        source: 'buildings',

        paint: {
            'fill-color': '#64748b',
            'fill-opacity': 0.75,

            'fill-outline-color': '#334155'
        }
    });

}