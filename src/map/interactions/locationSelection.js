// enables location selection
import maplibregl from 'maplibre-gl';

export function enableLocationSelection(map, callback) {

    map.on('click', event => {

        const selectedLocation = {
            longitude: event.lngLat.lng,
            latitude: event.lngLat.lat
        };

        callback(selectedLocation);

        new maplibregl.Popup()
            .setLngLat(event.lngLat)
            .setText(
                `Selected: ${selectedLocation.latitude.toFixed(6)}, ${selectedLocation.longitude.toFixed(6)}`
            )
            .addTo(map);

    });

}