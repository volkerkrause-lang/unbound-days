# Calendar weather place names

`data/weather-cities.json` contains English place names, rounded coordinates and maximum
population from [Natural Earth 1:50m Populated Places v5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_populated_places.geojson),
public domain. The notebook uses this lightweight local index for an approximate location label,
not administrative boundary lookup. No coordinates go to an extra service. The existing
Open-Meteo weather provider and manual city search are unchanged.
