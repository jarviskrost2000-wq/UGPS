// enables maplibre control
import maplibregl from 'maplibre-gl';

export function addMapControls(map) {

    map.addControl(
        new maplibregl.NavigationControl(),
        'top-right'
    );

    map.addControl(
        new maplibregl.ScaleControl(),
        'bottom-left'
    );

    map.addControl(
        new maplibregl.FullscreenControl(),
        'top-right'
    );

    map.addControl(
        new maplibregl.GeolocateControl({
            positionOptions: {
                enableHighAccuracy: true
            },
            trackUserLocation: true,
            showUserHeading: true
        }),
        'top-right'
    );

}