// enables landmark layers
export function addLandmarksLayer(map) {

    map.addLayer({
        id: 'landmarks-layer',

        type: 'circle',

        source: 'landmarks',

        paint: {
            'circle-radius': 7,

            'circle-color': '#dc2626',

            'circle-stroke-color': '#ffffff',

            'circle-stroke-width': 2
        }
    });

}