"""Run after CHECK_LAYERS=1 node check-seams.cjs with Blender Python."""
import bpy,json,numpy as np
from mathutils.bvhtree import BVHTree
from itertools import combinations
from pathlib import Path
poses=json.loads(Path('atelier/layers.json').read_text())
max_drift=0
failures=0
for step,pose in enumerate(poses):
    trees={}
    for name,(points,_) in pose.items():
        p=np.asarray(points).reshape(-1,3)
        f=np.asarray(poses[0][name][1]).reshape(-1,3)
        if name.endswith(('forearm','_cuff')):
            base=np.array(poses[0][name][0]).reshape(-1,3)
            def lengths(a):return np.linalg.norm(a[f]-a[np.roll(f,1,axis=1)],axis=2)
            max_drift=max(max_drift,np.max(np.abs(lengths(p)-lengths(base))))
        # Ignore contact along a shared stitched edge by insetting each face.
        triangles=p[f]
        delta=triangles.mean(axis=1,keepdims=True)-triangles
        triangles+=delta*np.minimum(.075,.000045/(np.linalg.norm(delta,axis=2,keepdims=True)+1e-10))
        trees[name]=BVHTree.FromPolygons(triangles.reshape(-1,3).tolist(),np.arange(f.size).reshape(-1,3).tolist(),all_triangles=True)
    hits={}
    for a,b in combinations(trees,2):
        collisions=trees[a].overlap(trees[b])
        if collisions:hits[a+'/'+b]=len(collisions)
    print(step,sum(hits.values()),hits)
    failures+=sum(hits.values())
print('Peak forearm and cuff edge drift in mm',max_drift*1000)
assert max_drift<1e-6 and not failures
