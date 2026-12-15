pub const EARTH_RADIUS_KM: f64 = 6371.0;

/// Great-circle distance between two points in km (haversine).
/// Same operation order as mock-api/engine.mjs `distanceKm`, so results match the mock.
pub fn haversine_km(lat1: f64, lon1: f64, lat2: f64, lon2: f64) -> f64 {
    let rad = std::f64::consts::PI / 180.0;
    let x = (((lat2 - lat1) * rad) / 2.0).sin().powi(2)
        + (lat1 * rad).cos() * (lat2 * rad).cos() * (((lon2 - lon1) * rad) / 2.0).sin().powi(2);
    2.0 * EARTH_RADIUS_KM * x.sqrt().asin()
}

/// Ray casting: a point is inside if a ray from it crosses an odd number of edges.
/// `points` are (lat, lon). Same test as mock-api/engine.mjs `inPolygon`.
pub fn in_polygon(lat: f64, lon: f64, points: &[(f64, f64)]) -> bool {
    let mut inside = false;
    let mut j = points.len() - 1;
    for i in 0..points.len() {
        let (a, b) = (points[i], points[j]);
        if (a.0 > lat) != (b.0 > lat) && lon < (b.1 - a.1) * (lat - a.0) / (b.0 - a.0) + a.1 {
            inside = !inside;
        }
        j = i;
    }
    inside
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn known_distances() {
        assert_eq!(haversine_km(3.139, 101.6869, 3.139, 101.6869), 0.0);
        // one degree of latitude = 2πR / 360
        let one_deg = 2.0 * std::f64::consts::PI * EARTH_RADIUS_KM / 360.0;
        assert!((haversine_km(0.0, 100.0, 1.0, 100.0) - one_deg).abs() < 1e-9);
        // Kuala Lumpur to Singapore is about 309 km
        let d = haversine_km(3.1390, 101.6869, 1.3521, 103.8198);
        assert!((300.0..320.0).contains(&d), "{d}");
    }

    #[test]
    fn polygon_inside_outside() {
        let square = [(0.0, 0.0), (0.0, 2.0), (2.0, 2.0), (2.0, 0.0)];
        assert!(in_polygon(1.0, 1.0, &square));
        assert!(!in_polygon(3.0, 1.0, &square));
        assert!(!in_polygon(1.0, -0.5, &square));
    }
}
