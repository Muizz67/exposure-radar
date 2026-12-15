//! Exposure Radar API: the routes in docs/architecture.md §3, same behaviour as frontend/mock-api/app.mjs.
//! Usage: cargo run --release [-- path/to/portfolio.csv]   (PORT env var, default 8080)

use axum::{
    Json, Router,
    body::Bytes,
    extract::{Path, State},
    http::{StatusCode, header},
    response::{IntoResponse, Response},
    routing::{get, post},
};
use exposure_radar::{
    engine::{self, ExposureRequest},
    portfolio::{self, Policy},
};
use serde_json::{Value, json};
use std::{collections::HashMap, sync::Arc};

/// The shared meta body, written by the mock (`npm run mock:dump`), so filters and flood zones match the frontend.
const META: &str = include_str!("../../frontend/public/fixtures/meta.json");

struct App {
    policies: Vec<Policy>,
    by_id: HashMap<String, usize>,
    default_city_threshold: u64,
}

type AppState = State<Arc<App>>;

fn error(status: StatusCode, message: impl Into<String>) -> Response {
    (status, Json(json!({ "error": message.into() }))).into_response()
}

async fn health(State(app): AppState) -> Json<Value> {
    Json(json!({ "status": "ok", "policies": app.policies.len() }))
}

async fn meta() -> impl IntoResponse {
    ([(header::CONTENT_TYPE, "application/json")], META)
}

async fn points(State(app): AppState) -> Response {
    let rows: Vec<_> = app.policies.iter().map(|p| (&p.id, p.lat, p.lon, p.insured, p.product_type)).collect();
    Json(rows).into_response()
}

async fn policy(State(app): AppState, Path(id): Path<String>) -> Response {
    match app.by_id.get(&id) {
        Some(&i) => Json(&app.policies[i]).into_response(),
        None => error(StatusCode::NOT_FOUND, "not found"),
    }
}

async fn exposure(State(app): AppState, body: Bytes) -> Response {
    let Ok(value) = serde_json::from_slice::<Value>(&body) else {
        return error(StatusCode::BAD_REQUEST, "request body must be valid JSON");
    };
    let req: ExposureRequest = match serde_json::from_value(value) {
        Ok(r) => r,
        Err(e) => return error(StatusCode::BAD_REQUEST, e.to_string()),
    };
    match engine::compute(&app.policies, &req, app.default_city_threshold) {
        Ok(r) => Json(r).into_response(),
        Err(e) => error(StatusCode::BAD_REQUEST, e),
    }
}

#[tokio::main]
async fn main() {
    let path = std::env::args().nth(1).unwrap_or_else(portfolio::default_path);
    let policies = portfolio::load(&path).unwrap_or_else(|e| {
        eprintln!("{e}");
        std::process::exit(1)
    });
    let meta_json: Value = serde_json::from_str(META).expect("meta.json is valid JSON");
    let default_city_threshold = meta_json["default_city_threshold"].as_u64().expect("meta.json has default_city_threshold");
    let by_id = policies.iter().enumerate().map(|(i, p)| (p.id.clone(), i)).collect();
    let count = policies.len();
    let state = Arc::new(App { policies, by_id, default_city_threshold });

    let app = Router::new()
        .route("/api/health", get(health))
        .route("/api/meta", get(meta))
        .route("/api/policies/points", get(points))
        .route("/api/policies/{id}", get(policy))
        .route("/api/exposure", post(exposure))
        .fallback(|| async { error(StatusCode::NOT_FOUND, "not found") })
        .with_state(state);

    let port: u16 = std::env::var("PORT").ok().and_then(|p| p.parse().ok()).unwrap_or(8080);
    // local only: loopback, not reachable from other machines on the network
    let listener = tokio::net::TcpListener::bind(("127.0.0.1", port)).await.unwrap_or_else(|e| {
        eprintln!("cannot listen on 127.0.0.1:{port}: {e} (is the mock API already running?)");
        std::process::exit(1)
    });
    println!("Exposure API on http://localhost:{port} ({count} policies from {path})");
    axum::serve(listener, app).await.expect("server error");
}
