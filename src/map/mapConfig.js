export const unicalCenter = [8.340589, 4.952711];

// [west, south, east, north]
export const unicalBounds = [
  [8.333333, 4.933333], // Southwest
  [8.366667, 4.958333]  // Northeast
];

export const mapConfig = {
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: unicalCenter,
  zoom: 15,
  minZoom: 12,
  maxZoom: 20,
  pitch: 0,
  dragRotate: false,
  pitchWithRotate: false,
  maxBounds: [
    [8.32, 4.92],
    [8.38, 4.97]
  ],
  attributionControl: true
};
