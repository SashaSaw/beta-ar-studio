# Run from blender_study after evaluating the shape keys and smoothing.
tree=cKDTree(P)
extra=Q-sculpt(P)
def project(name,p):
    if name in panels:return Q[panels[name]]
    dist,ix=tree.query(p,k=8)
    weights=1/(dist**2+.000002)
    return sculpt(p,name)+(extra[ix]*weights[:,:,None]).sum(1)/weights.sum(1)[:,None]
mapped=[project(n,p.astype(float)) for n,_,p,_,_ in parts]
# Derive the lining directly from the finished shell so the sewn edges have
# the same shape in the model. The liner is recessed toward the cavity.
lookup=dict(zip([p[0] for p in parts],mapped))
outer=np.concatenate([lookup[n].reshape(59,-1,3)[:,:-1 if i<2 else None]
                      for i,n in enumerate(['L hood cheek','Hood rear','R hood cheek'])],axis=1)
def inward(q):
    center=np.array([0,.326,.0])
    v=q-center
    return q-.0023*v/np.maximum(np.linalg.norm(v,axis=2,keepdims=True),1e-8)
for i,(name,*_) in enumerate(parts):
    if name in ['L hood lining','R hood lining']:
        mapped[i]=inward(outer[:,:65] if name[0]=='L' else outer[:,64:]).reshape(-1,3)
    if name=='Crown lining':
        mapped[i]=inward(lookup['Hood crown'].reshape(41,49,3)).reshape(-1,3)
def unit(a):return a/np.maximum(1e-12,np.linalg.norm(a,axis=1)[:,None])
ns=[];combined=np.zeros_like(Q)
for new,(name,mat,p,n,prim) in zip(mapped,parts):
    f=access(prim['indices']).reshape(-1,3)
    a,b,c=new[f].transpose(1,0,2)
    norm=np.zeros_like(new)
    for j in f.T:np.add.at(norm,j,np.cross(b-a,c-a))
    norm=unit(norm)
    if name in panels:np.add.at(combined,panels[name],norm)
    ns.append(norm)
for file in Path('models').glob('*.glb'):
    data,raw,entries,_=read(file)
    start=28+struct.unpack_from('<I',raw,12)[0]
    for j,(name,mat,p,n,prim) in enumerate(entries):
        assert name==parts[j][0] and np.allclose(p,parts[j][2])
        p[:]=mapped[j]
        n[:]=unit(combined[panels[name]]) if name in panels else ns[j]
        for attr,arr in [('POSITION',p),('NORMAL',n)]:
            a=data['accessors'][prim['attributes'][attr]]
            a.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
    header=json.dumps(data).encode();header+=b' '*((-len(header))%4)
    body=raw[start-8:]
    (out/file.name).write_bytes(struct.pack('<4sIII4s',b'glTF',2,20+len(header)+len(body),len(header),b'JSON')+header+body)
# Keep hardware in its own optional reference collection for inspecting fit.
# Static reference collection for the Blender project.
if not globals().get('export_only'):
    trim=bpy.data.collections.new('Fittings and lining • relaxed pose')
    sc.collection.children.link(trim)
    mats={}
    for new,(name,mat,p,n,prim) in zip(mapped,parts):
        if name in panels or mat in ('label','logo'):continue
        m=bpy.data.meshes.new(name)
        m.from_pydata(xyz(new).tolist(),[],access(prim['indices']).reshape(-1,3).tolist())
        m.update()
        ob=bpy.data.objects.new(name,m);trim.objects.link(ob)
        if mat not in mats:mats[mat]=material(mat,(.065,.072,.077) if mat!='binding' else (.28,.29,.30))
        m.materials.append(mats[mat])
    trim.hide_render=True;trim.hide_viewport=True
