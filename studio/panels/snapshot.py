"""Rebuild the dry, closed reference assembly using editable Blender objects."""
from pathlib import Path
import bpy,json,numpy as np
root=Path('atelier/details')
parts=json.loads((root/'manifest.json').read_text())['parts']
bpy.ops.wm.open_mainfile(filepath=str(Path('atelier/Beta-Atelier.blend').resolve()))
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
shell=bpy.data.objects['Shell • sculpt controls']
# Apply the same elbow allowance as the interactive assembly to the cage.
sleeves={v.index for v in shell.vertex_groups if ' outer ' in v.name or ' rear ' in v.name}
key=shell.shape_key_add(name='Elbow allowance',from_mix=False)
basis=shell.data.shape_keys.key_blocks[0]
cage=np.load('atelier/cage.npy')
for vert in shell.data.vertices:
    if not any(g.group in sleeves for g in vert.groups):continue
    i=vert.index;x,y,z=cage[i]
    if y>=-.012:continue
    ease=np.exp(-((y+(.107 if x<0 else .136))/.066)**2-((abs(x)-.164)/.078)**2)
    spike=np.exp(-((y+.114)/.019)**2-((abs(x)-.161)/.042)**2)
    dx=(-.018*ease-.004*spike if x<0 else .006*ease)*min(1,(-y-.012)/.048)
    key.data[i].co.x=basis.data[i].co.x+dx
key.value=1
for col in list(scene.collection.children):
    if col.name.startswith('Fittings'):
        for obj in list(col.objects):bpy.data.objects.remove(obj,do_unlink=True)
        bpy.data.collections.remove(col)
def collection(name):
    c=bpy.data.collections.new(name);scene.collection.children.link(c);return c
trim=collection('01 • Sliders, teeth, pulls and cords')
lining=collection('02 • Facings and bound edges')
threads=collection('03 • Topstitching and embroidery')
images={};materials={}
def path(i):return root/f'{i}.bin'
def arr(i):return np.fromfile(path(i),'<f4').reshape(-1,3)[:,[0,2,1]]*[1,-1,1]
def finish(obj,part):
    image=part.get('texture')
    col=tuple(part['color'])
    key=(col,image,part['rough'],part['metal'])
    if key not in materials:
        mat=bpy.data.materials.new(part['name']+' • finish')
        mat.diffuse_color=(*col,1);mat.use_nodes=True
        nodes=mat.node_tree.nodes;bs=nodes.get('Principled BSDF')
        bs.inputs['Base Color'].default_value=(*col,1)
        bs.inputs['Roughness'].default_value=part['rough']
        bs.inputs['Metallic'].default_value=part['metal']
        if image is not None:
            if image not in images:
                f=path(image).with_suffix('.png');f.write_bytes(path(image).read_bytes())
                pic=bpy.data.images.load(str(f.resolve()));pic.pack();pic.filepath='//'+f.name;images[image]=pic
            tex=nodes.new('ShaderNodeTexImage');tex.image=images[image]
            mat.node_tree.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
        materials[key]=mat
    obj.data.materials.append(materials[key])
for part in parts:
    name=part['name']
    if 'thread' in part:
        a,b,c,n=[arr(k) for k in part['thread']]
        data=bpy.data.curves.new(name,'CURVE');data.dimensions='3D'
        data.bevel_depth=.000118;data.bevel_resolution=1;data.resolution_u=2
        t=np.linspace(-1,1,9)[None,:,None]
        pts=b[:,None,:]+.5*t*(c-a)[:,None,:]+t*t*((a+c)*.5-b)[:,None,:]+n[:,None,:]*(.000097-.000287*t**10)
        coords=np.concatenate([pts,np.ones((*pts.shape[:2],1))],axis=2).astype('f')
        for points in coords:
            curve=data.splines.new('POLY');curve.points.add(8)
            curve.points.foreach_set('co',points.ravel())
        group=threads
    else:
        v=arr(part['pos'])
        assert np.isfinite(v).all(),name
        f=np.fromfile(path(part['idx']),'<u4') if 'idx' in part else np.arange(len(v))
        if 'instances' in part:
            transforms=np.fromfile(path(part['instances']),'<f4').reshape(-1,4,4)
            xyz=v[:,[0,2,1]]*[1,1,-1]
            points=xyz@transforms[:,:3,:3]+transforms[:,3:4,:3]
            f=(f[None,:]+np.arange(len(transforms))[:,None]*len(v)).reshape(-1)
            v=points.reshape(-1,3)[:,[0,2,1]]*[1,-1,1]
        data=bpy.data.meshes.new(name)
        data.vertices.add(len(v));data.vertices.foreach_set('co',v.astype('f').ravel())
        data.loops.add(len(f));data.loops.foreach_set('vertex_index',f.astype('i'))
        data.polygons.add(len(f)//3);data.polygons.foreach_set('loop_start',np.arange(0,len(f),3,dtype='i'))
        data.polygons.foreach_set('use_smooth',np.ones(len(f)//3,bool))
        data.update()
        if 'uv' in part:
            uv=np.fromfile(path(part['uv']),'<f4').reshape(-1,2)[f]
            if not part['flip']:uv[:,1]=1-uv[:,1]
            data.uv_layers.new().data.foreach_set('uv',uv.ravel())
        group=lining if any(k in name.lower() for k in ('lining','woven','inside','turn','guard','bag')) else trim
        if 'embroider' in name.lower():group=threads
    obj=bpy.data.objects.new(name,data);group.objects.link(obj);finish(obj,part)
for mat,color in zip(shell.data.materials,[(.94,.48,.033,1),(.84,.26,.009,1)]):
    mat.diffuse_color=color;mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=color
    nodes=mat.node_tree.nodes;links=mat.node_tree.links
    bs=nodes.get('Principled BSDF')
    noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1850
    bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.25
    bump.inputs['Distance'].default_value=.000085
    links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],bs.inputs['Normal'])
interior=bpy.data.materials.new('Brushed inner facing')
interior.diffuse_color=(.03,.033,.038,1)
shell.data.materials.append(interior)
shell.modifiers.get('Shell thickness').material_offset=2
scene.camera.data.ortho_scale=1.23
scene.render.resolution_x=1000;scene.render.resolution_y=800
scene.render.filepath='//Alpine.jpg'
bpy.ops.wm.save_as_mainfile(filepath=str(Path('atelier/Beta-Alpine.blend').resolve()),compress=True)
scene.render.filepath=str(Path('atelier/Alpine.jpg').resolve())
bpy.ops.render.render(write_still=True)
