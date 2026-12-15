//! Writes the fake portfolio to a JSON file.
//! Usage: cargo run --release --bin seed -- [count=5000] [out=data/policies.json] [seed=42]

use std::{env, error::Error, fs, io::BufWriter, io::Write, path::Path};

fn main() -> Result<(), Box<dyn Error>> {
    let mut args = env::args().skip(1);
    let count: usize = args.next().map(|s| s.parse()).transpose()?.unwrap_or(5_000);
    let out = args.next().unwrap_or_else(|| "data/policies.json".into());
    let seed: u64 = args.next().map(|s| s.parse()).transpose()?.unwrap_or(42);

    let policies = exposure_radar::generate(count, seed);

    if let Some(dir) = Path::new(&out).parent() {
        fs::create_dir_all(dir)?;
    }
    let mut file = BufWriter::new(fs::File::create(&out)?);
    serde_json::to_writer(&mut file, &policies)?;
    file.flush()?;

    println!("wrote {count} policies to {out} (seed {seed})");
    Ok(())
}
