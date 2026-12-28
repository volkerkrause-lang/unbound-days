# Calendar weather place names

`data/weather-cities.json` contains English place names, rounded coordinates and maximum
population from [Natural Earth 1:50m Populated Places v5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_populated_places.geojson),
public domain. The notebook uses this lightweight local index for an approximate location label,
not administrative boundary lookup. No coordinates go to an extra service. Manual city search is also local. Forecast data are provided by MET Norway, CC BY 4.0; terms accepted by the owner 28 December 2026. Forecasts are adapted to Ringbound’s display. The same-origin proxy rounds coordinates, uses a shared cache, honors Expires and If-Modified-Since, and throttles upstream requests; the free beta has no SLA. Before broad commercial release verify a global traffic budget of less than 20 requests/second or obtain provider agreement.
