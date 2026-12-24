import { calculateDistance } from '../utils/coordinates.js';

function coordKey(coord) {
  return `${coord[0].toFixed(6)},${coord[1].toFixed(6)}`;
}

// Builds a weighted road graph from the fetched OSM road LineStrings
export function buildRoadGraph(roadsCollection) {
  const adjacency = new Map();
  const nodes = new Map();

  function addNode(coord) {
    const key = coordKey(coord);
    if (!nodes.has(key)) {
      nodes.set(key, coord);
      adjacency.set(key, []);
    }
    return key;
  }

  for (const feature of roadsCollection.features || []) {
    const coords = feature.geometry?.coordinates || [];
    for (let i = 0; i < coords.length - 1; i++) {
      const a = coords[i];
      const b = coords[i + 1];
      const keyA = addNode(a);
      const keyB = addNode(b);

      const dist = calculateDistance(
        { latitude: a[1], longitude: a[0] },
        { latitude: b[1], longitude: b[0] }
      );

      adjacency.get(keyA).push({ to: keyB, weight: dist });
      adjacency.get(keyB).push({ to: keyA, weight: dist });
    }
  }

  return { nodes, adjacency };
}

function findNearestNodeKey(targetLngLat, nodes) {
  let bestKey = null;
  let bestDist = Infinity;

  for (const [key, coord] of nodes.entries()) {
    const d = calculateDistance(
      { latitude: targetLngLat[1], longitude: targetLngLat[0] },
      { latitude: coord[1], longitude: coord[0] }
    );
    if (d < bestDist) {
      bestDist = d;
      bestKey = key;
    }
  }

  return bestKey;
}

// Finds shortest path along campus roads using Dijkstra's algorithm
export function computeRoute(startLngLat, endLngLat, graph) {
  if (!graph || graph.nodes.size === 0) {
    return {
      coordinates: [startLngLat, endLngLat],
      distanceMeters: calculateDistance(
        { latitude: startLngLat[1], longitude: startLngLat[0] },
        { latitude: endLngLat[1], longitude: endLngLat[0] }
      ),
      isDirectFallback: true
    };
  }

  const startKey = findNearestNodeKey(startLngLat, graph.nodes);
  const endKey = findNearestNodeKey(endLngLat, graph.nodes);

  if (!startKey || !endKey) {
    return {
      coordinates: [startLngLat, endLngLat],
      distanceMeters: calculateDistance(
        { latitude: startLngLat[1], longitude: startLngLat[0] },
        { latitude: endLngLat[1], longitude: endLngLat[0] }
      ),
      isDirectFallback: true
    };
  }

  const distances = new Map();
  const previous = new Map();
  const unvisited = new Set(graph.nodes.keys());

  for (const key of unvisited) {
    distances.set(key, Infinity);
  }
  distances.set(startKey, 0);

  while (unvisited.size > 0) {
    let currentKey = null;
    let smallestDist = Infinity;

    for (const key of unvisited) {
      const d = distances.get(key);
      if (d < smallestDist) {
        smallestDist = d;
        currentKey = key;
      }
    }

    if (currentKey === null || smallestDist === Infinity) break;
    if (currentKey === endKey) break;

    unvisited.delete(currentKey);

    const neighbors = graph.adjacency.get(currentKey) || [];
    for (const { to, weight } of neighbors) {
      if (!unvisited.has(to)) continue;
      const alt = smallestDist + weight;
      if (alt < distances.get(to)) {
        distances.set(to, alt);
        previous.set(to, currentKey);
      }
    }
  }

  if (distances.get(endKey) === Infinity) {
    return {
      coordinates: [startLngLat, endLngLat],
      distanceMeters: calculateDistance(
        { latitude: startLngLat[1], longitude: startLngLat[0] },
        { latitude: endLngLat[1], longitude: endLngLat[0] }
      ),
      isDirectFallback: true
    };
  }

  const path = [];
  let step = endKey;
  while (step !== undefined) {
    path.unshift(graph.nodes.get(step));
    step = previous.get(step);
  }

  // Connect exact start & destination points to the road path
  const fullCoords = [startLngLat, ...path, endLngLat];

  let totalDistance = 0;
  for (let i = 0; i < fullCoords.length - 1; i++) {
    totalDistance += calculateDistance(
      { latitude: fullCoords[i][1], longitude: fullCoords[i][0] },
      { latitude: fullCoords[i + 1][1], longitude: fullCoords[i + 1][0] }
    );
  }

  return {
    coordinates: fullCoords,
    distanceMeters: totalDistance,
    isDirectFallback: false
  };
}
