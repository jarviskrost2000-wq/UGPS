//stuff
export function toFeatureCollection(features = []) {

    return {
        type: 'FeatureCollection',
        features
    };

}

export function isFeatureCollection(data) {

    return (
        data &&
        data.type === 'FeatureCollection' &&
        Array.isArray(data.features)
    );

}

