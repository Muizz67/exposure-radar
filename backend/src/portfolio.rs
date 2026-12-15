//! The shared portfolio: `data/portfolio.csv`, written by the frontend mock (`npm run mock:dump`)
//! so the mock and the Rust API return identical numbers (docs/architecture.md §3.1).

use crate::PolicyType;
use serde::Serialize;

/// One policy as the API contract describes it (`PolicyDetail` in exposure.types.ts). Money is RM.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Policy {
    pub id: String,
    pub customer_name: String,
    pub country: String,
    pub city: String,
    pub product_type: PolicyType,
    pub lat: f64,
    pub lon: f64,
    pub insured: u64,
}

const HEADER: &str = "id,customer_name,country,city,product_type,lat,lon,insured";

pub fn default_path() -> String {
    concat!(env!("CARGO_MANIFEST_DIR"), "/../data/portfolio.csv").to_string()
}

pub fn load(path: &str) -> Result<Vec<Policy>, String> {
    let text = std::fs::read_to_string(path).map_err(|e| format!("cannot read {path}: {e}"))?;
    parse(&text)
}

/// Parses the mock's CSV. No value contains a comma or quote (see mock-api/server.mjs), so a plain split is enough.
pub fn parse(text: &str) -> Result<Vec<Policy>, String> {
    let mut lines = text.lines();
    if lines.next().map(str::trim) != Some(HEADER) {
        return Err(format!("first line must be: {HEADER}"));
    }
    lines
        .enumerate()
        .filter(|(_, l)| !l.trim().is_empty())
        .map(|(i, line)| parse_row(line).map_err(|e| format!("line {}: {e}", i + 2)))
        .collect()
}

fn parse_row(line: &str) -> Result<Policy, String> {
    let f: Vec<&str> = line.trim_end_matches('\r').split(',').collect();
    let [id, customer_name, country, city, product_type, lat, lon, insured] = f[..] else {
        return Err(format!("expected 8 columns, got {}", f.len()));
    };
    let product_type = match product_type {
        "home" => PolicyType::Home,
        "shop" => PolicyType::Shop,
        "car" => PolicyType::Car,
        other => return Err(format!("unknown product_type {other:?}")),
    };
    let num = |name: &str, v: &str| v.parse::<f64>().map_err(|_| format!("{name} is not a number: {v:?}"));
    let (lat, lon) = (num("lat", lat)?, num("lon", lon)?);
    if !(-90.0..=90.0).contains(&lat) || !(-180.0..=180.0).contains(&lon) {
        return Err(format!("lat/lon out of range: {lat}, {lon}"));
    }
    Ok(Policy {
        id: id.to_string(),
        customer_name: customer_name.to_string(),
        country: country.to_string(),
        city: city.to_string(),
        product_type,
        lat,
        lon,
        insured: insured.parse().map_err(|_| format!("insured is not a whole number: {insured:?}"))?,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn loads_the_shared_csv() {
        let p = load(&default_path()).unwrap();
        assert_eq!(p.len(), 5_000);
        assert_eq!(p[0].id, "POL-00001");
        assert_eq!(p.iter().map(|p| p.insured).sum::<u64>(), 3_469_115_000);
    }

    #[test]
    fn rejects_bad_rows() {
        assert!(parse("wrong,header\n").is_err());
        for bad in [
            "POL-1,A,MY,KL,boat,3.1,101.6,1000",
            "POL-1,A,MY,KL,home,abc,101.6,1000",
            "POL-1,A,MY,KL,home,91,101.6,1000",
            "POL-1,A,MY,KL,home,3.1,101.6,-5",
            "POL-1,A,MY,KL,home,3.1,101.6",
        ] {
            let err = parse(&format!("{HEADER}\n{bad}\n")).unwrap_err();
            assert!(err.starts_with("line 2:"), "{err}");
        }
        let ok = parse(&format!("{HEADER}\r\nPOL-1,A,MY,KL,home,3.1,101.6,1000\r\n")).unwrap();
        assert_eq!(ok[0].insured, 1000);
    }
}
