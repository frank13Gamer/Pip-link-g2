"""Convert a small locally licensed OSM PBF to Pip-Link road GeoJSON. Requires osmium."""
import json
import sys
import osmium

features = []
count = 0
for way in osmium.FileProcessor(sys.argv[1]).with_locations():
    if not way.is_way() or 'highway' not in way.tags:
        continue
    count += len(way.nodes)
    if count > 100000:
        raise SystemExit("Choose a smaller area (100,000 road points maximum)")
    features.append(dict(type='Feature', properties=dict(highway=way.tags['highway'],
        name=way.tags.get('name', '')), geometry=dict(type='LineString',
        coordinates=[[node.lon, node.lat] for node in way.nodes])))
result = json.dumps(dict(type='FeatureCollection', features=features), separators=(',', ':'))
if not features or len(result) > 6000000:
    raise SystemExit("No roads or extract exceeds 6 MB")
print(result)
