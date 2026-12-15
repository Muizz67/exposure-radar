//! Exposure engine for `POST /api/exposure`, following Imran's contract
//! (docs/architecture.md §3 + §3.1, frontend/src/app/core/api/exposure.types.ts).
//! The reference implementation is frontend/mock-api/engine.mjs; this returns the same numbers.

use crate::geo::{haversine_km, in_polygon};
use crate::portfolio::Policy;
use crate::PolicyType;
use serde::{Deserialize, Serialize};
use serde_json::Number;
use std::collections::HashMap;
use std::time::Instant;

pub const DEFAULT_TOP_N: u32 = 10;
pub const DEFAULT_WARN_LIMIT: u32 = 50;
/// Band edges as a share of the event's reach (radius, or centroid-to-farthest-vertex for polygons).
const SEVERE_MAX: f64 = 0.35;
const HIGH_MAX: f64 = 0.7;

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct LatLon {
    pub lat: f64,
    pub lon: f64,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum Event {
    Circle { center: LatLon, radius_km: f64 },
    Polygon { points: Vec<LatLon> },
}

#[derive(Debug, Clone, Default, Deserialize)]
pub struct Filters {
    pub countries: Option<Vec<String>>,
    pub product_types: Option<Vec<String>>,
    pub cities: Option<Vec<String>>,
    pub min_insured: Option<f64>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ExposureRequest {
    pub event: Event,
    pub filters: Option<Filters>,
    /// Kept as the JSON number it arrived as, so the response echoes it unchanged.
    pub city_threshold: Option<Number>,
    pub top_n: Option<u32>,
    pub warn_limit: Option<u32>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Band {
    Severe,
    High,
    Moderate,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Breakdown {
    pub key: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub country: Option<String>,
    pub count: usize,
    pub insured: u64,
}

/// A row of `top_policies` or `warn_list`.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Entry {
    pub id: String,
    pub customer_name: String,
    pub country: String,
    pub city: String,
    pub product_type: PolicyType,
    pub insured: u64,
    pub distance_km: f64,
    pub band: Band,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct CityAlert {
    pub city: String,
    pub country: String,
    pub insured: u64,
    pub threshold: Number,
}

#[derive(Debug, Clone, Serialize)]
pub struct ExposureResponse {
    pub currency: &'static str,
    pub affected_count: usize,
    pub total_insured: u64,
    pub portfolio_count: usize,
    pub portfolio_insured: u64,
    pub severe_count: usize,
    pub severe_insured: u64,
    pub by_country: Vec<Breakdown>,
    pub by_type: Vec<Breakdown>,
    pub by_city: Vec<Breakdown>,
    pub top_policies: Vec<Entry>,
    pub warn_list: Vec<Entry>,
    pub city_alerts: Vec<CityAlert>,
    pub affected: Vec<(String, Band)>,
    pub elapsed_ms: f64,
}

fn lat_lon_ok(p: &LatLon) -> bool {
    (-90.0..=90.0).contains(&p.lat) && (-180.0..=180.0).contains(&p.lon)
}

/// Rules beyond what the JSON types already enforce. Same rules as the mock's `validateRequest`.
pub fn validate(req: &ExposureRequest) -> Result<(), String> {
    match &req.event {
        Event::Circle { center, radius_km } => {
            if !lat_lon_ok(center) {
                return Err("center must have lat -90..90 and lon -180..180".into());
            }
            if !(1.0..=2000.0).contains(radius_km) {
                return Err("radius_km must be between 1 and 2000".into());
            }
        }
        Event::Polygon { points } => {
            if !(3..=200).contains(&points.len()) {
                return Err("polygon must have 3 to 200 points".into());
            }
            if !points.iter().all(lat_lon_ok) {
                return Err("polygon points must have lat -90..90 and lon -180..180".into());
            }
        }
    }
    let f = req.filters.clone().unwrap_or_default();
    if f.product_types.iter().flatten().any(|t| !matches!(t.as_str(), "home" | "shop" | "car")) {
        return Err("product_types must be home, shop or car".into());
    }
    if f.min_insured.is_some_and(|v| v < 0.0 || v.is_nan()) {
        return Err("min_insured must be 0 or more".into());
    }
    if req.city_threshold.as_ref().is_some_and(|n| !n.as_f64().is_some_and(|v| v >= 0.0)) {
        return Err("city_threshold must be 0 or more".into());
    }
    if req.top_n.is_some_and(|n| !(1..=100).contains(&n)) {
        return Err("top_n must be between 1 and 100".into());
    }
    if req.warn_limit.is_some_and(|n| !(1..=10_000).contains(&n)) {
        return Err("warn_limit must be between 1 and 10000".into());
    }
    Ok(())
}

fn type_key(t: PolicyType) -> &'static str {
    match t {
        PolicyType::Home => "home",
        PolicyType::Shop => "shop",
        PolicyType::Car => "car",
    }
}

struct Row<'a> {
    p: &'a Policy,
    distance_km: f64,
    band: Band,
}

impl Row<'_> {
    fn entry(&self) -> Entry {
        Entry {
            id: self.p.id.clone(),
            customer_name: self.p.customer_name.clone(),
            country: self.p.country.clone(),
            city: self.p.city.clone(),
            product_type: self.p.product_type,
            insured: self.p.insured,
            distance_km: self.distance_km,
            band: self.band,
        }
    }
}

/// Groups in first-seen order, then a stable sort by insured desc: same order as the mock.
fn breakdown<'a>(rows: &[Row<'a>], key: impl Fn(&Row<'a>) -> &'a str, with_country: bool) -> Vec<Breakdown> {
    let mut index: HashMap<&str, usize> = HashMap::new();
    let mut groups: Vec<Breakdown> = Vec::new();
    for r in rows {
        let k = key(r);
        let i = *index.entry(k).or_insert_with(|| {
            groups.push(Breakdown {
                key: k.to_string(),
                country: with_country.then(|| r.p.country.clone()),
                count: 0,
                insured: 0,
            });
            groups.len() - 1
        });
        groups[i].count += 1;
        groups[i].insured += r.p.insured;
    }
    groups.sort_by_key(|g| std::cmp::Reverse(g.insured));
    groups
}

/// Runs one validated request over the portfolio.
pub fn compute(policies: &[Policy], req: &ExposureRequest, default_city_threshold: u64) -> Result<ExposureResponse, String> {
    validate(req)?;
    let start = Instant::now();
    let f = req.filters.clone().unwrap_or_default();
    let allows = |list: &Option<Vec<String>>, v: &str| list.as_ref().is_none_or(|l| l.is_empty() || l.iter().any(|x| x == v));
    let min_insured = f.min_insured.unwrap_or(0.0);

    // centre, reach, and the "inside?" test for either event kind
    let (center, reach, polygon) = match &req.event {
        Event::Circle { center, radius_km } => (*center, *radius_km, None),
        Event::Polygon { points } => {
            let n = points.len() as f64;
            let c = LatLon {
                lat: points.iter().map(|p| p.lat).sum::<f64>() / n,
                lon: points.iter().map(|p| p.lon).sum::<f64>() / n,
            };
            let reach = points.iter().map(|p| haversine_km(c.lat, c.lon, p.lat, p.lon)).fold(f64::MIN, f64::max);
            (c, reach, Some(points.iter().map(|p| (p.lat, p.lon)).collect::<Vec<_>>()))
        }
    };

    // shortcut: full scan, no bounding-box prefilter (~1 ms at 5k); add one if 100k+ portfolios get slow.
    let rows: Vec<Row> = policies
        .iter()
        .filter(|p| {
            allows(&f.product_types, type_key(p.product_type))
                && allows(&f.countries, &p.country)
                && allows(&f.cities, &p.city)
                && p.insured as f64 >= min_insured
        })
        .filter_map(|p| {
            let d = haversine_km(center.lat, center.lon, p.lat, p.lon);
            let inside = match &polygon {
                None => d <= reach,
                Some(pts) => in_polygon(p.lat, p.lon, pts),
            };
            let k = d / reach;
            let band = if k <= SEVERE_MAX { Band::Severe } else if k <= HIGH_MAX { Band::High } else { Band::Moderate };
            inside.then_some(Row { p, distance_km: d, band })
        })
        .collect();

    let threshold = req.city_threshold.clone().unwrap_or_else(|| default_city_threshold.into());
    let limit = threshold.as_f64().unwrap_or(f64::INFINITY);
    let by_city = breakdown(&rows, |r| r.p.city.as_str(), true);
    let city_alerts = by_city
        .iter()
        .filter(|c| c.insured as f64 > limit)
        .map(|c| CityAlert {
            city: c.key.clone(),
            country: c.country.clone().unwrap_or_default(),
            insured: c.insured,
            threshold: threshold.clone(),
        })
        .collect();

    let mut top: Vec<&Row> = rows.iter().collect();
    top.sort_by(|a, b| b.p.insured.cmp(&a.p.insured).then_with(|| a.p.id.cmp(&b.p.id)));
    let mut warn: Vec<&Row> = rows.iter().collect();
    warn.sort_by(|a, b| {
        a.band
            .cmp(&b.band)
            .then_with(|| a.distance_km.total_cmp(&b.distance_km))
            .then_with(|| b.p.insured.cmp(&a.p.insured))
            .then_with(|| a.p.id.cmp(&b.p.id))
    });

    let severe: Vec<&Row> = rows.iter().filter(|r| r.band == Band::Severe).collect();
    let mut res = ExposureResponse {
        currency: "MYR",
        affected_count: rows.len(),
        total_insured: rows.iter().map(|r| r.p.insured).sum(),
        portfolio_count: policies.len(),
        portfolio_insured: policies.iter().map(|p| p.insured).sum(),
        severe_count: severe.len(),
        severe_insured: severe.iter().map(|r| r.p.insured).sum(),
        by_country: breakdown(&rows, |r| r.p.country.as_str(), false),
        by_type: breakdown(&rows, |r| type_key(r.p.product_type), false),
        by_city,
        top_policies: top.iter().take(req.top_n.unwrap_or(DEFAULT_TOP_N) as usize).map(|r| r.entry()).collect(),
        warn_list: warn.iter().take(req.warn_limit.unwrap_or(DEFAULT_WARN_LIMIT) as usize).map(|r| r.entry()).collect(),
        city_alerts,
        affected: rows.iter().map(|r| (r.p.id.clone(), r.band)).collect(),
        elapsed_ms: 0.0,
    };
    res.elapsed_ms = start.elapsed().as_secs_f64() * 1000.0;
    Ok(res)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::portfolio;
    use serde_json::{json, Value};

    const DEFAULT_THRESHOLD: u64 = 150_000_000;
    const FIXTURES: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../frontend");

    fn policies() -> Vec<Policy> {
        portfolio::load(&portfolio::default_path()).unwrap()
    }

    fn req(v: Value) -> ExposureRequest {
        serde_json::from_value(v).unwrap()
    }

    fn george_town() -> Value {
        json!({"event": {"kind": "circle", "center": {"lat": 5.42, "lon": 100.3}, "radius_km": 100}, "city_threshold": 150_000_000})
    }

    fn run(v: Value) -> ExposureResponse {
        compute(&policies(), &req(v), DEFAULT_THRESHOLD).unwrap()
    }

    /// Same JSON, allowing last-digit float differences between V8 and Rust's maths library.
    fn assert_same(a: &Value, b: &Value, path: &str) {
        match (a, b) {
            (Value::Number(x), Value::Number(y)) if x.is_f64() || y.is_f64() => {
                let (x, y) = (x.as_f64().unwrap(), y.as_f64().unwrap());
                assert!((x - y).abs() <= 1e-9 * x.abs().max(1.0), "{path}: {x} vs {y}");
            }
            (Value::Array(x), Value::Array(y)) => {
                assert_eq!(x.len(), y.len(), "{path}: length");
                for (i, (x, y)) in x.iter().zip(y).enumerate() {
                    assert_same(x, y, &format!("{path}[{i}]"));
                }
            }
            (Value::Object(x), Value::Object(y)) => {
                let mut kx: Vec<_> = x.keys().collect();
                let mut ky: Vec<_> = y.keys().collect();
                kx.sort();
                ky.sort();
                assert_eq!(kx, ky, "{path}: keys");
                for k in x.keys() {
                    assert_same(&x[k], &y[k], &format!("{path}.{k}"));
                }
            }
            _ => assert_eq!(a, b, "{path}"),
        }
    }

    #[test]
    fn matches_the_mock_fixture_exactly() {
        let path = format!("{FIXTURES}/mock-api/georgetown.json");
        let request: Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
        let mut ours = serde_json::to_value(run(request)).unwrap();
        let path = format!("{FIXTURES}/public/fixtures/exposure-georgetown.json");
        let mut theirs: Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
        ours.as_object_mut().unwrap().remove("elapsed_ms");
        theirs.as_object_mut().unwrap().remove("elapsed_ms");
        assert_same(&ours, &theirs, "$");
    }

    // The tests below mirror frontend/mock-api/engine.test.mjs.

    #[test]
    fn george_town_matches_the_design() {
        let r = run(george_town());
        assert_eq!(r.currency, "MYR");
        assert_eq!((r.portfolio_count, r.affected_count, r.total_insured), (5_000, 1_104, 750_086_000));
        assert_eq!((r.severe_count, r.severe_insured), (724, 510_880_000));
        assert_eq!(r.by_city.len(), 5);
        assert_eq!((r.by_city[0].key.as_str(), r.by_city[0].count), ("George Town", 425));
        assert_eq!(r.city_alerts.iter().map(|c| c.city.as_str()).collect::<Vec<_>>(), ["George Town"]);
        assert_eq!(r.affected.len(), 1_104);
    }

    #[test]
    fn breakdowns_add_up() {
        let r = run(george_town());
        for list in [&r.by_city, &r.by_country, &r.by_type] {
            assert_eq!(list.iter().map(|b| b.insured).sum::<u64>(), r.total_insured);
            assert_eq!(list.iter().map(|b| b.count).sum::<usize>(), r.affected_count);
        }
    }

    #[test]
    fn warn_list_capped_and_ordered() {
        assert_eq!(run(george_town()).warn_list.len(), 50);
        let mut all = george_town();
        all["warn_limit"] = json!(10_000);
        let w = run(all).warn_list;
        assert_eq!(w.len(), 1_104);
        assert!(w.windows(2).all(|p| p[0].band < p[1].band || (p[0].band == p[1].band && p[0].distance_km <= p[1].distance_km)));
    }

    #[test]
    fn top_policies_largest_first() {
        let t = run(george_town()).top_policies;
        assert_eq!(t.len(), 10);
        assert!(t.windows(2).all(|p| p[0].insured >= p[1].insured));
    }

    #[test]
    fn empty_event_is_zeros_not_an_error() {
        let r = run(json!({"event": {"kind": "circle", "center": {"lat": -30, "lon": 140}, "radius_km": 10}}));
        assert_eq!((r.affected_count, r.total_insured), (0, 0));
        assert!(r.top_policies.is_empty() && r.city_alerts.is_empty() && r.warn_list.is_empty());
    }

    #[test]
    fn filters_shop_and_min_insured() {
        let mut v = george_town();
        v["filters"] = json!({"product_types": ["shop"], "min_insured": 1_000_000});
        let r = run(v);
        assert!(r.affected_count > 0);
        assert!(r.top_policies.iter().all(|p| p.product_type == PolicyType::Shop && p.insured >= 1_000_000));
    }

    #[test]
    fn klang_flood_polygon() {
        let klang = [[3.32, 101.38], [3.30, 101.62], [3.24, 101.82], [3.06, 101.80], [2.96, 101.62], [2.97, 101.36]];
        let points: Vec<Value> = klang.iter().map(|[lat, lon]| json!({"lat": lat, "lon": lon})).collect();
        let r = run(json!({"event": {"kind": "polygon", "points": points}}));
        assert_eq!((r.affected_count, r.total_insured), (1_264, 888_716_000));
    }

    #[test]
    fn default_threshold_and_echo() {
        let mut v = george_town();
        v.as_object_mut().unwrap().remove("city_threshold");
        assert_eq!(run(v).city_alerts[0].threshold, Number::from(DEFAULT_THRESHOLD));
        let mut high = george_town();
        high["city_threshold"] = json!(1e12);
        assert!(run(high).city_alerts.is_empty());
    }

    #[test]
    fn rejects_bad_requests() {
        let circle = |patch: Value| {
            let mut v = george_town();
            for (k, x) in patch.as_object().unwrap() {
                v["event"][k] = x.clone();
            }
            v
        };
        let with = |k: &str, x: Value| {
            let mut v = george_town();
            v[k] = x;
            v
        };
        let bad = [
            json!(null),
            json!({}),
            json!({"event": {"kind": "square"}}),
            circle(json!({"radius_km": 0})),
            circle(json!({"radius_km": 2001})),
            circle(json!({"radius_km": "100"})),
            circle(json!({"center": {"lat": 91, "lon": 0}})),
            circle(json!({"center": {"lat": 0, "lon": 181}})),
            circle(json!({"center": null})),
            json!({"event": {"kind": "polygon", "points": [{"lat": 1, "lon": 1}, {"lat": 2, "lon": 2}]}}),
            with("filters", json!({"product_types": ["boat"]})),
            with("filters", json!({"countries": "MY"})),
            with("filters", json!({"min_insured": -1})),
            with("top_n", json!(0)),
            with("top_n", json!(101)),
            with("warn_limit", json!(10_001)),
            with("city_threshold", json!(-1)),
        ];
        let p = policies();
        for b in bad {
            let rejected = match serde_json::from_value::<ExposureRequest>(b.clone()) {
                Err(_) => true,
                Ok(r) => compute(&p, &r, DEFAULT_THRESHOLD).is_err(),
            };
            assert!(rejected, "accepted {b}");
        }
    }
}
