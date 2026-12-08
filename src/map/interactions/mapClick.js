// enables map interactions
import maplibregl from 'maplibre-gl';

export function registerMapClicks(map) {

    const interactiveLayers = [
        'buildings-layer',
        'roads-layer',
        'landmarks-layer'
    ];

    map.on('click', event => {

        const features = map.queryRenderedFeatures(
            event.point,
            {
                layers: interactiveLayers
            }
        );

        if (!features.length) return;

        const feature = features[0];

        const coordinates =
            feature.geometry.type === 'Point'
                ? feature.geometry.coordinates
                : [event.lngLat.lng, event.lngLat.lat];

        const properties = feature.properties;

        new maplibregl.Popup()
            .setLngLat(coordinates)
            .setHTML(`
                <div>
                    <h3>${escapeHTML(properties.name || 'Unnamed place')}</h3>
                    <p>${escapeHTML(properties.category || properties.roadType || properties.buildingType || 'Campus feature')}</p>
                </div>
            `)
            .addTo(map);

    });

}

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);

}