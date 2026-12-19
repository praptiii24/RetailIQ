# Geographic coordinates

Run `python scripts/build_geography.py` from the backend directory to regenerate
`city_coordinates.json` from the Olist customer and geolocation CSVs.

The script matches ZIP prefix, accent-normalized city and state, excludes
coordinates outside broad Brazilian bounds, and computes median coordinates
per ZIP and then per city. These are approximate city representatives. The
geographic endpoint aggregates current database orders and item prices by city
and state. Cities without a matching representative are reported separately.
Revenue includes all order statuses and excludes freight, consistent with the
existing analytics endpoints.

The endpoint returns one record per matched database city/state group. The
current Olist data has 4,238 mapped groups and 62 unmatched groups with orders
and items. Each mapped point uses an approximate city representative calculated
from matching ZIP records, and does not represent an individual ZIP or customer.

The frontend uses standard OpenStreetMap raster tiles for interactive viewing.
It leaves caching to the browser and does not prefetch or download regions.
See the [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/).
For high traffic or production use, arrange an appropriate tile service.
