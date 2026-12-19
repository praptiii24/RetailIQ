"""Build city coordinates from Olist CSVs using matching ZIP, city and state.

Coordinates are medians of observed ZIP points, then medians of matched ZIP
representatives per city. Unmatched cities are deliberately omitted.
"""
import csv
import json
import statistics
import unicodedata
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw"


def normalize(value):
    return "".join(c for c in unicodedata.normalize("NFKD", (value or "").strip().lower())
                   if not unicodedata.combining(c))


def main():
    wanted = set()
    with (RAW / "olist_customers_dataset.csv").open(encoding="utf-8", newline="") as file:
        for row in csv.DictReader(file):
            wanted.add((row["customer_zip_code_prefix"].zfill(5),
                        normalize(row["customer_city"]), row["customer_state"].strip().upper()))

    points = defaultdict(list)
    with (RAW / "olist_geolocation_dataset.csv").open(encoding="utf-8", newline="") as file:
        for row in csv.DictReader(file):
            key = (row["geolocation_zip_code_prefix"].zfill(5),
                   normalize(row["geolocation_city"]), row["geolocation_state"].strip().upper())
            if key not in wanted:
                continue
            try:
                lat, lng = float(row["geolocation_lat"]), float(row["geolocation_lng"])
            except ValueError:
                continue
            # Broad Brazilian bounds remove obvious invalid geocoding outliers.
            if -34 <= lat <= 6 and -74 <= lng <= -32:
                points[key].append((lat, lng))

    cities = defaultdict(list)
    for (_, city, state), values in points.items():
        cities[(city, state)].append((statistics.median(p[0] for p in values),
                                      statistics.median(p[1] for p in values)))
    result = {
        f"{city}|{state}": [round(statistics.median(p[0] for p in values), 6),
                            round(statistics.median(p[1] for p in values), 6)]
        for (city, state), values in sorted(cities.items())
    }
    (ROOT / "backend" / "city_coordinates.json").write_text(
        json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Built {len(result)} city coordinates from {len(points)} matched ZIPs.")


if __name__ == "__main__":
    main()
