import { addBoundaryLayer } from './boundaryLayer.js';
import { addRoadsLayer } from './roadsLayer.js';
import { addBuildingsLayer } from './buildingsLayer.js';
import { addLandmarksLayer } from './landmarksLayer.js';
import { addRouteLayer } from './routeLayer.js';

export function addAllLayers(map) {
  addBoundaryLayer(map);
  addRoadsLayer(map);
  addBuildingsLayer(map);
  addLandmarksLayer(map);
  addRouteLayer(map);
}
