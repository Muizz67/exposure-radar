use serde::{Deserialize, Serialize};
use std::f64::consts::TAU;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PolicyType {
    Home,
    Shop,
    Car,
}

/// One insurance policy. This is the shape of each entry in `data/policies.json`.
/// All money is in RM (MYR).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Policy {
    pub id: String,
    pub customer_name: String,
    pub customer_phone: String,
    #[serde(rename = "type")]
    pub policy_type: PolicyType,
    /// ISO 3166-1 alpha-2, e.g. "MY".
    pub country: String,
    pub city: String,
    pub lat: f64,
    pub lng: f64,
    /// Property value, RM.
    pub value: u64,
    /// Maximum payout, RM. Always <= value.
    pub sum_insured: u64,
}

struct City {
    name: &'static str,
    country: &'static str,
    lat: f64,
    lng: f64,
    weight: u32,
}

struct Country {
    code: &'static str,
    phone: &'static str,
    first: &'static [&'static str],
    last: &'static [&'static str],
}

const CITIES: &[City] = &[
    City { name: "Kuala Lumpur", country: "MY", lat: 3.1390, lng: 101.6869, weight: 10 },
    City { name: "George Town", country: "MY", lat: 5.4141, lng: 100.3288, weight: 4 },
    City { name: "Johor Bahru", country: "MY", lat: 1.4927, lng: 103.7414, weight: 4 },
    City { name: "Kota Kinabalu", country: "MY", lat: 5.9804, lng: 116.0735, weight: 2 },
    City { name: "Kuching", country: "MY", lat: 1.5533, lng: 110.3592, weight: 2 },
    City { name: "Singapore", country: "SG", lat: 1.3521, lng: 103.8198, weight: 6 },
    City { name: "Jakarta", country: "ID", lat: -6.2088, lng: 106.8456, weight: 6 },
    City { name: "Bangkok", country: "TH", lat: 13.7563, lng: 100.5018, weight: 6 },
    City { name: "Manila", country: "PH", lat: 14.5995, lng: 120.9842, weight: 6 },
    City { name: "Cebu", country: "PH", lat: 10.3157, lng: 123.8854, weight: 3 },
    City { name: "Tacloban", country: "PH", lat: 11.2433, lng: 125.0048, weight: 1 },
    City { name: "Taipei", country: "TW", lat: 25.0330, lng: 121.5654, weight: 4 },
    City { name: "Kaohsiung", country: "TW", lat: 22.6273, lng: 120.3014, weight: 2 },
    City { name: "Hong Kong", country: "HK", lat: 22.3193, lng: 114.1694, weight: 4 },
    City { name: "Shenzhen", country: "CN", lat: 22.5431, lng: 114.0579, weight: 3 },
    City { name: "Guangzhou", country: "CN", lat: 23.1291, lng: 113.2644, weight: 3 },
    City { name: "Ho Chi Minh City", country: "VN", lat: 10.8231, lng: 106.6297, weight: 4 },
    City { name: "Da Nang", country: "VN", lat: 16.0544, lng: 108.2022, weight: 2 },
    City { name: "Hanoi", country: "VN", lat: 21.0278, lng: 105.8342, weight: 3 },
    City { name: "Tokyo", country: "JP", lat: 35.6762, lng: 139.6503, weight: 4 },
    City { name: "Osaka", country: "JP", lat: 34.6937, lng: 135.5023, weight: 3 },
    City { name: "Naha", country: "JP", lat: 26.2124, lng: 127.6809, weight: 1 },
];

const COUNTRIES: &[Country] = &[
    Country { code: "MY", phone: "+60", first: &["Ahmad", "Siti", "Wei Ling", "Raj", "Nurul", "Jason"], last: &["Abdullah", "Tan", "Lim", "Kumar", "Ismail", "Wong"] },
    Country { code: "SG", phone: "+65", first: &["Daniel", "Hui Min", "Arjun", "Mei", "Farah"], last: &["Tan", "Ng", "Lee", "Pillai", "Rahman"] },
    Country { code: "ID", phone: "+62", first: &["Budi", "Dewi", "Agus", "Sri", "Rizky"], last: &["Santoso", "Wijaya", "Pratama", "Hidayat", "Kusuma"] },
    Country { code: "TH", phone: "+66", first: &["Somchai", "Malee", "Anan", "Ploy", "Niran"], last: &["Srisuk", "Wongsa", "Chaiyaporn", "Boonmee", "Thongdee"] },
    Country { code: "PH", phone: "+63", first: &["Maria", "Jose", "Angelica", "Mark", "Kristine"], last: &["Santos", "Reyes", "Cruz", "Bautista", "Garcia"] },
    Country { code: "TW", phone: "+886", first: &["Chia-Hao", "Yu-Ting", "Wei", "Hsin-Yi", "Po-Han"], last: &["Chen", "Lin", "Huang", "Chang", "Wu"] },
    Country { code: "HK", phone: "+852", first: &["Ka Ming", "Wing Yan", "Chun", "Hoi Ying", "Ho Yin"], last: &["Chan", "Leung", "Cheung", "Lau", "Wong"] },
    Country { code: "CN", phone: "+86", first: &["Wei", "Fang", "Jun", "Li Na", "Hao"], last: &["Wang", "Li", "Zhang", "Liu", "Chen"] },
    Country { code: "VN", phone: "+84", first: &["Minh", "Lan", "Tuan", "Thu", "Huy"], last: &["Nguyen", "Tran", "Le", "Pham", "Hoang"] },
    Country { code: "JP", phone: "+81", first: &["Haruto", "Yui", "Sota", "Aoi", "Ren"], last: &["Sato", "Suzuki", "Takahashi", "Tanaka", "Ito"] },
];

/// Policies are scattered within this distance of their city centre.
// shortcut: coastal cities put some points in the sea; filter against a land mask if the map makes it obvious.
const JITTER_KM: f64 = 15.0;
const KM_PER_DEG_LAT: f64 = 111.32;

/// Small deterministic PRNG (SplitMix64): same seed gives the same portfolio on every machine.
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }
    /// Uniform in [0, 1).
    fn f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / (1u64 << 53) as f64
    }
    fn below(&mut self, n: usize) -> usize {
        (self.f64() * n as f64) as usize
    }
    fn pick<'a>(&mut self, xs: &'a [&'a str]) -> &'a str {
        xs[self.below(xs.len())]
    }
}

fn round5(x: f64) -> f64 {
    (x * 1e5).round() / 1e5
}

/// Generate `count` fake policies. The same `seed` always gives the same output.
pub fn generate(count: usize, seed: u64) -> Vec<Policy> {
    let mut rng = Rng(seed);
    let total_weight: u32 = CITIES.iter().map(|c| c.weight).sum();

    (1..=count)
        .map(|i| {
            let mut w = rng.below(total_weight as usize) as u32;
            let city = CITIES
                .iter()
                .find(|c| w < c.weight || { w -= c.weight; false })
                .expect("weights cover the range");
            let country = COUNTRIES
                .iter()
                .find(|c| c.code == city.country)
                .expect("every city has a country");

            // sqrt keeps points evenly spread over the disc instead of bunched at the centre
            let d = JITTER_KM * rng.f64().sqrt();
            let a = rng.f64() * TAU;
            let lat = city.lat + d * a.cos() / KM_PER_DEG_LAT;
            let lng = city.lng + d * a.sin() / (KM_PER_DEG_LAT * city.lat.to_radians().cos());

            let (policy_type, min, max) = match rng.f64() {
                x if x < 0.60 => (PolicyType::Home, 300_000.0, 2_500_000.0),
                x if x < 0.85 => (PolicyType::Car, 40_000.0, 350_000.0),
                _ => (PolicyType::Shop, 600_000.0, 8_000_000.0),
            };
            // squared draw skews toward cheaper policies, leaving a few big ones for the top-10 list
            let value = (min + (max - min) * rng.f64().powi(2)).round();
            let sum_insured = (value * (0.7 + 0.3 * rng.f64())).round();

            Policy {
                id: format!("POL-{i:06}"),
                customer_name: format!("{} {}", rng.pick(country.first), rng.pick(country.last)),
                // 555 block marks the numbers as fake
                customer_phone: format!("{} 555 {:04}", country.phone, rng.below(10_000)),
                policy_type,
                country: city.country.to_string(),
                city: city.name.to_string(),
                lat: round5(lat),
                lng: round5(lng),
                value: value as u64,
                sum_insured: sum_insured as u64,
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn distance_km(lat1: f64, lng1: f64, lat2: f64, lng2: f64) -> f64 {
        let (p1, p2) = (lat1.to_radians(), lat2.to_radians());
        let dp = p2 - p1;
        let dl = (lng2 - lng1).to_radians();
        let h = (dp / 2.0).sin().powi(2) + p1.cos() * p2.cos() * (dl / 2.0).sin().powi(2);
        2.0 * 6371.0 * h.sqrt().asin()
    }

    #[test]
    fn same_seed_same_portfolio() {
        let a = serde_json::to_string(&generate(500, 42)).unwrap();
        let b = serde_json::to_string(&generate(500, 42)).unwrap();
        let c = serde_json::to_string(&generate(500, 7)).unwrap();
        assert_eq!(a, b);
        assert_ne!(a, c);
    }

    #[test]
    fn policies_are_valid() {
        let policies = generate(5_000, 42);
        assert_eq!(policies.len(), 5_000);
        assert_eq!(policies[0].id, "POL-000001");
        for p in &policies {
            assert!(p.sum_insured > 0 && p.sum_insured <= p.value, "{p:?}");
            let city = CITIES.iter().find(|c| c.name == p.city).unwrap();
            assert_eq!(city.country, p.country);
            let d = distance_km(city.lat, city.lng, p.lat, p.lng);
            assert!(d <= JITTER_KM + 0.5, "{} is {d:.1} km from {}", p.id, p.city);
        }
        // every type and every city shows up
        for t in [PolicyType::Home, PolicyType::Shop, PolicyType::Car] {
            assert!(policies.iter().any(|p| p.policy_type == t));
        }
        for c in CITIES {
            assert!(policies.iter().any(|p| p.city == c.name), "{} missing", c.name);
        }
    }

    #[test]
    fn json_uses_agreed_field_names() {
        let json = serde_json::to_string(&generate(1, 42)[0]).unwrap();
        assert!(json.contains(r#""type":""#));
        assert!(json.contains(r#""sumInsured":"#));
        assert!(json.contains(r#""customerName":"#));
    }
}
