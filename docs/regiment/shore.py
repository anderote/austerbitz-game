"""Optional source refresh. Python 3, shapely 2. Run from this directory.
Read Natural Earth physical geography only. No modern political boundaries.
Supply a directory of ne_50m_{land,lakes,rivers_lake_centerlines}.geojson.
"""
from pathlib import Path
import json
import sys

from shapely.geometry import box, shape

clip = box(-15.5, 26, 47, 61)
base = Path(sys.argv[1])
result = {}
for name in ['land', 'lakes', 'rivers_lake_centerlines']:
    lines = []
    source = json.loads((base / f'ne_50m_{name}.geojson').read_bytes())
    for feature in source['features']:
        g = shape(feature['geometry'])
        if not clip.intersects(g):
            continue
        g = g.intersection(clip).simplify(.017, preserve_topology=True)
        for part in getattr(g, 'geoms', [g]):
            if part.is_empty:
                continue
            if part.geom_type == 'Polygon':
                if part.area < .011:
                    continue
                pts = part.exterior.coords
            elif part.geom_type == 'LineString':
                if part.length < .6:
                    continue
                pts = part.coords
            else:
                continue
            lines.append([int(round(1000*v)) for xy in pts for v in xy])
    result[name.split('_')[0]] = lines
(Path(__file__).resolve().parent.parent.parent/'src/regiment/shore.json').write_text(json.dumps(result, separators=(',', ':'))+'\n')
