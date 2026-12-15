"""Build an editable shell from the panel grids, then transfer the Blender result to the viewer."""
import bpy, json, struct, os
import numpy as np
from mathutils import Vector
from pathlib import Path
from scipy.spatial import cKDTree
from numpy import sin, cos, exp
out=Path('atelier')
out.mkdir(exist_ok=True)
patterns=np.load('pattern.npz')
def read(path):
    buf=bytearray(path.read_bytes())
    size=struct.unpack_from('<I',buf,12)[0]
    d=json.loads(buf[20:20+size])
    def acc(i):
        a=d['accessors'][i]
        offset=28+size+d['bufferViews'][a['bufferView']]['byteOffset']
        return np.frombuffer(buf,'<f4' if a['type']!='SCALAR' else '<u4',a['count']*(3 if a['type']=='VEC3' else 1),offset)
    parts=[]
    for node in d['nodes']:
        prim=d['meshes'][node['mesh']]['primitives'][0]
        p,n=[acc(prim['attributes'][k]).reshape(-1,3) for k in ('POSITION','NORMAL')]
        parts.append((node['name'],d['materials'][prim['material']]['name'],p,n,prim))
    return d,buf,parts,acc
doc,base,parts,access=read(Path('models/Larch.glb'))
def xyz(p): return p[:,[0,2,1]]*[1,-1,1]
def gl(p): return p[:,[0,2,1]]*[1,1,-1]
def ramp(a,b,x):
    q=np.clip((x-a)/(b-a),0,1)
    return q*q*(3-2*q)
def bell(v,w): return exp(-(v/w)**2)
exec(Path('crown.py').read_text())
def sculpt(p,trim=None):
    # Millimetres, +z towards chest. Shape transitions shared by adjacent panels.
    x,y,z=(p*1000).T
    u=abs(x);s=np.sign(x);h=390-y
    arm=ramp(178,224,u)*ramp(189,345,h)
    low=ramp(193,475,h)
    body=(1-ramp(165,208,u))*low
    side=ramp(25,136,u)
    # Bias cloth toward the underarm, alternating compact valleys and wide ridges.
    a=h-469-.65*(u-96)+36*s
    b=h-654+.51*(u-131)-16*s
    ribs=(8*bell(a,24)-6*bell(a-24,11)+4*bell(a-48,21))*bell(u-120,57)
    ribs+=(10*bell(b,19)-6*bell(b+15,9))*bell(u-113,59)
    ribs+=4*sin(.073*x+.008*h+.9*sin(.026*h))*bell(h-660,122)
    # Narrow diagonal return folds at the pocket ends and raglan tension lines.
    def fold(d,w):
        return bell(d,w)-.64*bell(d-w*1.22,.61*w)
    ribs+=9*fold(h-603-.48*x+8*sin(x*.024),11)*bell(x-98,61)
    ribs+=7*fold(h-699+.41*x,10)*bell(x+78,72)
    ribs+=7*fold(u-94+.23*(h-558)+6*sin(.023*h),10)*bell(h-610,89)
    ribs-=6*fold(u-58-.16*(h-491)+7*sin(h*.023+s),9)*bell(h-508,132)
    ribs+=6*fold(h-412-.84*(u-146)+8*s,13)*bell(u-136,49)
    # Alpha SV's 100D face is stiffer: soften the fine body ripples.
    ribs*=.86
    depth=z*(1-body*(.13+.22*ramp(380,780,h)))+np.tanh(z/45)*body*side*ribs*(1-.45*bell(u-127,20)*bell(h-485,155))
    depth+=np.tanh(z/30)*5*fold(u-132-.41*(h-260)+7*s,10)*bell(h-272,53)
    width=x+s*body*side*(-8*bell(h-543,134)+.41*ribs)
    height=y-body*(5+side*(4*sin(.046*x)+5*sin(.013*h+.025*x)))
    # Re-angle forearm, narrow biceps and compress the inside of each elbow.
    t=ramp(310,720,h);elbow=bell(h-481,92)
    axis=240+47*t+15*s*elbow
    central=13+115*t-49*s*t
    dx=u-axis;dz=z-central
    f=h-478+.41*dx+.3*dz+14*s+6*sin(.052*dx+.018*dz)
    ridge=(8*bell(f+32,16)-6*bell(f+16,9)+6*bell(f-7,16)-5*bell(f-20,9)+3*bell(f-42,18))
    ridge*=.18+.5*ramp(-55,30,dz)
    ridge+=8*fold(f+.63*dx-21*s,13)*ramp(-25,30,dz)
    ridge+=6*fold(f-.47*dx-64,12)*ramp(10,-36,dx)
    ridge+=5*fold(h-622-.72*dx+22*s,11)*ramp(-20,27,dz)
    ridge+=5*fold(dx-.22*(h-390)+17*s,11)*bell(h-386,65)*ramp(-10,40,dz)
    ridge+=(4*bell(f-101,22)-3*bell(f-116,10))*ramp(-40,32,-dx)
    width+=s*arm*(-.235*dx*bell(h-383,148)+ridge*dx/60-25*t-11*s*elbow)
    depth+=arm*(-.18*dz*bell(h-370,161)+ridge*dz/60+13*t)
    height-=arm*(12*t+4*elbow)
    # Round the crown, bring in the rear and project the peak downwards.
    hood=ramp(190,95,h)
    top=ramp(95,-29,h)
    rear=ramp(3,-104,z)
    width*=1-hood*(.085+.075*top)
    depth+=hood*(rear*(12+19*top)-9*top)
    height-=hood*(top*(8+18*rear+9*(u/110)**2)+.17*np.maximum(z-92,0))
    height-=hood*(3*bell(h-7,61)*bell(x-38,45)+14*top*bell(x,48))
    width+=hood*s*4*fold(h-119-.42*z+12*s,14)*side
    result=np.stack([width,height,depth],axis=1)/1000
    if trim is None:
        for name,indices in panels.items():
            if name.lower().startswith(('hood ','l hood','r hood','peak')):
                result[indices]=raise_crown(np.stack([width,height,depth],axis=1)[indices]/1000)
    elif any(k in trim.lower() for k in ('hood','peak','crown','brim','drawcord','face binding')):
        result=raise_crown(result)
    return result


sc=bpy.context.scene
vertices=[];idx={};panels={};faces=[];uvs=[];slots=[];borders=set()
for name,mat,p,n,prim in parts:
    if mat not in ('face','yoke') or name not in patterns: continue
    grid=patterns[name];h,w=grid.shape[:2]
    ids=[]
    for v in p:
        key=tuple(np.rint(v*1e6).astype(int))+(int(abs(v[0])<1e-6 and v[2]>0 and name.startswith('L front')),)
        if key not in idx:idx[key]=len(vertices);vertices.append(v)
        ids.append(idx[key])
    panels[name]=np.array(ids)
    q=panels[name].reshape(h,w)
    for e in (q[:,0],q[:,-1],q[0],q[-1]):
        borders.update(tuple(sorted(pair)) for pair in zip(e,e[1:]))
    cell=np.arange(w*h).reshape(h,w)[:-1,:-1].flatten()
    loop=cell[:,None]+np.array([0,w,w+1,1])
    if access(prim['indices'])[0]!=0:loop=loop[:,::-1]
    faces.extend(panels[name][loop].tolist())
    uvs.extend(grid.reshape(-1,2)[loop].reshape(-1,2).tolist())
    slots.extend([int(mat=='yoke')]*len(cell))
P=np.array(vertices,dtype=float)
if os.environ.get('ATELIER_EDIT'):
    bpy.ops.wm.open_mainfile(filepath=str(Path(os.environ['ATELIER_EDIT']).resolve()))
    shell=bpy.data.objects['Shell • sculpt controls']
    for mod in shell.modifiers:
        if mod.type in ('SOLIDIFY','SUBSURF'):mod.show_viewport=False
    bpy.context.view_layer.update()
    ev=shell.evaluated_get(bpy.context.evaluated_depsgraph_get())
    assert len(ev.data.vertices)==len(P), 'Keep the original cage topology'
    coords=np.empty(P.size,'f');ev.data.vertices.foreach_get('co',coords)
    Q=gl(coords.reshape(-1,3));export_only=True
    exec(Path('transfer.py').read_text())
    print('Exported edited shape')
    raise SystemExit(0)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
mesh=bpy.data.meshes.new('Joined shell • quad pattern')
mesh.from_pydata(xyz(P).tolist(),[],faces);mesh.update()
shell=bpy.data.objects.new('Shell • sculpt controls',mesh);sc.collection.objects.link(shell)
bpy.context.view_layer.objects.active=shell;shell.select_set(True)
for name,ids in panels.items():shell.vertex_groups.new(name=name).add(ids.tolist(),1,'REPLACE')
for edge in mesh.edges:edge.use_seam=edge.key in borders
uv=mesh.uv_layers.new(name='Panel metres')
uv.data.foreach_set('uv',np.asarray(uvs,'f').ravel())
def material(name,value):
    m=bpy.data.materials.new(name);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*value,1);bs.inputs['Roughness'].default_value=.64
    m.diffuse_color=(*value,1)
    return m
for label,tint in [('Body',(.38,.39,.38)),('Reinforcement',(.29,.31,.32))]:mesh.materials.append(material(label,tint))
mesh.polygons.foreach_set('material_index',np.asarray(slots,'i'))
mesh.polygons.foreach_set('use_smooth',np.ones(len(faces),bool))
shell.shape_key_add(name='Original panels')
key=shell.shape_key_add(name='Relaxed cut')
key.data.foreach_set('co',xyz(sculpt(P)).astype('f').ravel());key.value=1
smooth=shell.modifiers.new('Ease panel joins','SMOOTH');smooth.factor=.35;smooth.iterations=2
weights=shell.vertex_groups.new(name='Ease away from zipper')
weights.add(np.where((abs(P[:,0])>.008)|(P[:,2]<0))[0].tolist(),1,'REPLACE')
smooth.vertex_group=weights.name
bpy.context.view_layer.update()
ev=shell.evaluated_get(bpy.context.evaluated_depsgraph_get())
coords=np.empty(P.size,'f');ev.data.vertices.foreach_get('co',coords)
Q=gl(coords.reshape(-1,3))
assert np.isfinite(Q).all()
print('Blender cage',len(P),'points',len(faces),'quads',len(panels),'panels',flush=True)
exec(Path('settle.py').read_text())
relaxed=settle(shell,sc,P,gl)
delta=relaxed-Q
assert np.max(abs(delta))<.15
detail=shell.shape_key_add(name='Gravity • frame 8',from_mix=False)
detail.relative_key=key
detail.data.foreach_set('co',xyz(sculpt(P)+delta).astype('f').ravel())
detail.value=.78
bpy.context.view_layer.update()
ev=shell.evaluated_get(bpy.context.evaluated_depsgraph_get())
ev.data.vertices.foreach_get('co',coords)
Q=gl(coords.reshape(-1,3))
np.save(out/'cage.npy',Q)
exec(Path('transfer.py').read_text())
sub=shell.modifiers.new('Surface polish','SUBSURF');sub.levels=1;sub.render_levels=1
solid=shell.modifiers.new('Shell thickness','SOLIDIFY');solid.thickness=.00055;solid.offset=-1
def point(obj,location):
    obj.rotation_euler=(Vector(location)-obj.location).to_track_quat('-Z','Y').to_euler()
def light(name,pos,power,size):
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size
    o=bpy.data.objects.new(name,data);sc.collection.objects.link(o);o.location=pos;point(o,(0,0,0))
light('Key',(-1.2,-1.3,1.3),78,1.05)
light('Edge',(1.1,.7,.95),95,.86)
light('Fill',(.9,-1.7,.2),19,1.2)
sc.world=bpy.data.worlds.new('Neutral');sc.world.color=(.18,.18,.18)
cam=bpy.data.objects.new('Silhouette',bpy.data.cameras.new('Comparison'))
sc.collection.objects.link(cam);sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=1.64
cam.location=(.25,-4,.32);point(cam,(0,0,0))
sc.render.engine='CYCLES';sc.cycles.samples=6;sc.cycles.use_denoising=True
sc.render.resolution_percentage=100;sc.render.resolution_x=1440;sc.render.resolution_y=880
sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=95
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str((out/'Beta-Atelier.blend').resolve()),compress=True)
other=shell.copy();other.data=mesh.copy();sc.collection.objects.link(other)
other.data.shape_keys.key_blocks[2].value=0;other.data.shape_keys.key_blocks[1].value=0;other.modifiers[0].show_render=False
other.location.x=-.4;shell.location.x=.4
sc.render.filepath=str((out/'Comparison.jpg').resolve())
bpy.ops.render.render(write_still=True)
