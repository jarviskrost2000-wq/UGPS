// enables map interactions
const layers = [
    'buildings-layer',
    'roads-layer',
    'landmarks-layer'
];

export function registerMapHover(map) {

    for (const layer of layers) {

        map.on('mouseenter', layer, () => {

            map.getCanvas().style.cursor = 'pointer';

        });

        map.on('mouseleave', layer, () => {

            map.getCanvas().style.cursor = '';

        });

    }

}