"""Build the bundled gazetteer and terrain. Run from repo root with an input directory.

Requires numpy, pyshp and shapely. Inputs:
https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO1/data/ice_surface/grid_registered/binary/etopo1_ice_g_i2.zip (extract .bin)
https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_{land,lakes,rivers_lake_centerlines,rivers_europe}.zip
https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_populated_places_simple.zip
Campaign stops come from the game. Intervening tracks are illustrative, not archival itineraries.
"""
import base64
import heapq
import json
import math
import sys
import zlib
from pathlib import Path

import numpy as np
import shapefile
from shapely.geometry import box, shape, LineString

root = Path('src/regiment')
data = Path(sys.argv[1])
chapters = sum((json.loads((root / (k+'.json')).read_text()) for k in ['dispatches','countries']), [])
elev = np.memmap(data / 'etopo1_ice_g_i2.bin', mode='r', shape=(10801,21601), dtype='<i2')
# One byte per sample, log-like curve with more definition on the low plains.
out = {}
def packed(b):
    return base64.b64encode(zlib.compress(b, 9)).decode('ascii')

def terrain(l,b,r,t,step):
    y,x=round((90-t)*60),round((180+l)*60)
    grid = elev[y:round((90-b)*60)+1:step,x:round((180+r)*60)+1:step]
    v=np.clip(np.sqrt(np.maximum(grid,0).astype(float))*4,0,255).astype('u1')
    out.setdefault('tiles',[]).append([x/60-180,90-y/60,60//step,v.shape[1],v.shape[0],packed(v.tobytes())])

terrain(-32,19,61,68,6)
for bounds in [(-13,35,6,45),(-11,52,-4,56),(-2,42,23,56),(12,34,23,43),(25,27,40,35),(24,52,42,58)]:
    terrain(*bounds,1)
region = box(-18,24,50,63)
def features(filename):
    reader = shapefile.Reader(str(data/(filename+'.zip')))
    for part in reader.iterShapeRecords():
        if part.shape.shapeType==1 or region.intersects(box(*part.shape.bbox)):
            yield shape(part.shape.__geo_interface__),part.record
def pieces(g):
    if hasattr(g,'geoms'):
        for a in g.geoms:
            yield from pieces(a)
    elif not g.is_empty:
        yield g
def row(g):
    return [round(a*1000) for xy in g.coords for a in xy[:2]]
def name(r):
    return r.name_en or r.name or ''
geo={'terrain': [],'lakes': [], 'rivers': [], 'towns': []}
for g,r in features('ne_10m_land'):
    for v in pieces(g.intersection(region)):
        if v.area>.001:
            geo['terrain'].append(row(v.simplify(.004).exterior))
for g,r in features('ne_10m_lakes'):
    if r.featurecla!='Lake' or (r.year and int(r.year)>1815): continue
    for v in pieces(g.intersection(region)):
        if v.area>.0007:
            geo['lakes'].append(row(v.simplify(.003).exterior))
for f in ['ne_10m_rivers_europe','ne_10m_rivers_lake_centerlines']:
    for g,r in features(f):
        if 'Canal' in r.featurecla or 'Lake' in r.featurecla: continue
        for v in pieces(g.intersection(region)):
            if v.length>.045:
                geo['rivers'].append([min(12,r.scalerank), name(r), row(v.simplify(.003))])
aliases={'Kaliningrad':'Königsberg','Wrocław':'Breslau','Gdańsk':'Danzig','Poznań':'Posen','Bratislava':'Pressburg','Ljubljana':'Laibach','Toruń':'Thorn','Zaragoza':'Saragossa'}
for g,r in features('ne_10m_populated_places_simple'):
    if not region.contains(g) or r.name in {'Port Said','Ismailia','Tel Aviv-Yafo','Tel Aviv','Suez Canal','Port Blair','Gdynia','Dnipropetrovsk','Düsseldorf city','Leverkusen','Ludwigshafen','Bielsko-Biała','Wolfsburg','Bonn-Duisdorf','Milton Keynes'}: continue
    geo['towns'].append([round(g.x*1000),round(g.y*1000),aliases.get(r.name,r.name),r.scalerank])
geo['towns'].sort(key=lambda r:r[3])
out['ink']=packed(json.dumps(geo,separators=(',',':')).encode())

# Route across the relief grid, with an extra cost for climbing, open sea
# and sharp changes of bearing. Keep endpoints on their surveyed coordinates.
def route(a,b,sail):
    def loc(p):
        return round((p['x']+180)*60),round((90-p['y'])*60)
    sx,sy=loc(a)
    ex,ey=loc(b)
    scale=math.cos(math.radians(a['y']))
    def distance(x,y):
        return math.hypot((x-ex)*scale,y-ey)
    queue=[(0,0,sx,sy)]
    links={}
    cost={(sx,sy):0}
    while queue:
        _,base,x,y=heapq.heappop(queue)
        if (x,y)==(ex,ey): break
        if cost[x,y]<base: continue
        z=int(elev[y,x])
        px,py=links.get((x,y),(x,y))
        for dx,dy in [(1,0),(0,1),(-1,0),(0,-1),(-1,1),(-1,-1),(1,-1),(1,1)]:
            u,v=x+dx,y+dy
            if not (min(sx,ex)-60<=u<=max(sx,ex)+60 and min(sy,ey)-60<=v<=max(sy,ey)+60):continue
            h=int(elev[v,u])
            terrain_cost=(0 if h<1 else 3) if sail else (40 if h<-1 else .003*abs(max(0,h)-max(0,z))+.00031*max(h,0))
            value=base+math.hypot(scale*dx,dy)*(1+terrain_cost)+.07*((x-px,y-py)!=(dx,dy))
            if value>=cost.get((u,v),1e10):continue
            links[u,v]=(x,y)
            cost[u,v]=value
            heapq.heappush(queue,(value+distance(u,v),value,u,v))
    points=[(b['x'],b['y'])]
    while (ex,ey) in links:
        ex,ey=links[ex,ey]
        if (ex,ey)!=(sx,sy):points.append((ex/60-180,90-ey/60))
    points.append((a['x'],a['y']))
    return row(LineString(points[::-1]).simplify(.011))
out['roads']={}
for c in chapters:
    out['roads'][c['key']]=[route(a,b,c['key']=='ionian' and i<3) for i,(a,b) in enumerate(zip(c['fields'],c['fields'][1:]))]
(root/'atlas-terrain.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
