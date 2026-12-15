"""From studio/panels, run after blender_study.py. Requires numpy, scipy, shapely >=2."""
import csv, io, json, struct, zipfile
from pathlib import Path
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import splu
from shapely import Polygon, LineString, Point

def read():
    raw=Path('atelier/Larch.glb').read_bytes()
    n=struct.unpack_from('<I', raw, 12)[0]
    gl=json.loads(raw[20:20+n])
    panels=np.load('pattern.npz')
    for node in gl['nodes']:
        name=node['name']
        if name not in panels: continue
        prim=gl['meshes'][node['mesh']]['primitives'][0]
        a=gl['accessors'][prim['attributes']['POSITION']]
        start=28+n+gl['bufferViews'][a['bufferView']]['byteOffset']
        vertices=np.frombuffer(raw,'<f4',a['count']*3,start).astype(float)*1000
        ind=gl['accessors'][prim['indices']]
        flip=struct.unpack_from('<I',raw,28+n+gl['bufferViews'][ind['bufferView']]['byteOffset'])[0]!=0
        yield name, vertices.reshape(*panels[name].shape[:2],3),panels[name],flip,gl['materials'][prim['material']]['name']

def norm(x):
    return np.linalg.norm(x,axis=-1)

def rim(grid):
    return np.concatenate([grid[0],grid[1:,-1],grid[-1,-2::-1],grid[-2:0:-1,0]])

def unfold(p,seed):
    # Local/global isometric fit. Project each triangle into its tangent plane,
    # then rotate onto the current sheet. Extra edge springs prioritise seam lengths.
    h,w=p.shape[:2]
    grid=np.arange(h*w).reshape(h,w)
    a=grid[:-1,:-1].ravel()
    f=np.vstack([np.array([a,a+1,a+w]).T,np.array([a+w+1,a+w,a+1]).T])
    x,y,z=p.reshape(-1,3)[f].transpose(1,0,2)
    u=y-x
    v=z-x
    l=norm(u)
    b=(np.sum(u*v,axis=1)+1j*norm(np.cross(u,v)))/np.maximum(l,1e-9)
    rest=np.array([l,b-l,-b]).T
    ring=rim(grid)
    target=norm(p.reshape(-1,3)[np.roll(ring,-1)]-p.reshape(-1,3)[ring])
    i=np.r_[f.ravel(),ring]
    j=np.r_[np.roll(f,-1,axis=1).ravel(),np.roll(ring,-1)]
    k=np.r_[np.ones(f.size),np.full(len(ring),5.)]
    diff=coo_matrix((np.r_[-k,k],(np.tile(np.arange(len(i)),2),np.r_[i,j])),shape=(len(i),h*w)).tocsr()
    dt=diff[:,1:].T
    solve=splu((dt@diff[:,1:]).tocsc()).solve
    q=(seed[...,0]+1j*seed[...,1]).ravel()
    for _ in range(90):
        edges=q[j]-q[i]
        rot=np.sum(edges[:f.size].reshape(-1,3)*rest.conj(),axis=1)
        rot/=np.maximum(abs(rot),1e-12)
        tail=edges[f.size:]
        goals=np.r_[(rest*rot[:,None]).ravel(),target*tail/np.maximum(abs(tail),1e-12)]
        rhs=dt@(goals*k)
        q=np.r_[0,solve(np.stack([rhs.real,rhs.imag],1))@[1,1j]]
    q*=np.exp(-1j*np.angle(q[w-1]))
    return np.stack([q.real,q.imag],axis=-1).reshape(h,w,2)

def seams():
    # (panel, edge, first grid vertex, last grid vertex), oriented for matching.
    for s in 'LR':
        for body,arm in [('front','outer'),('back','rear')]:
            a=s+' '+arm+' '
            b=s+' '+body+' '
            y=b+'yoke'
            c=b+'collar'
            h=b+'hem turn'
            yield 'collar rim',(c,'A'),(c+' inside','A')
            if body=='front':
                yield 'neck',(y,'A',0,32),(c,'B',0,32),(c+' inside','B',0,32)
                yield 'hood base',(y,'A',32,48),(c,'B',32,48),(c+' inside','B',32,48),(s+' hood cheek','A',*( (0,16) if s=='L' else (40,24))),(s+' hood lining','A',*( (0,16) if s=='L' else (64,48)))
            else:
                yield 'hood base',(y,'A',0,24),(c,'B',0,24),(c+' inside','B',0,24),('Hood rear','A',24,0 if s=='L' else 48),(s+' hood lining','A',*((64,40) if s=='L' else (0,24)))
                yield 'hood base',(y,'A',24,48),(c,'B',24,48),(c+' inside','B',24,48),(s+' hood cheek','A',*((40,16) if s=='L' else (0,24))),(s+' hood lining','A',*((40,16) if s=='L' else (24,48)))
            for k,i,j in [('shell',0,41),('flank',41,48)]:
                yield 'chest',(y,'B',i,j),(b+k,'A')
                yield 'hem',(b+k,'B'),(h,'A',i,j)
            yield 'side panel',(b+'shell','D'),(b+'flank','C')
            for k,i,j in [('upper sleeve',0,28),('gusset',28,40)]:
                yield 'armhole',(y,'D',i,j),(a+k,'A')
                yield 'elbow',(a+k,'B'),(a+'forearm','A',i,j)
            yield 'sleeve panel',(a+'upper sleeve','D'),(a+'gusset','C')
            yield 'wrist',(a+'forearm','B'),(a+'cuff','A')
            yield 'wrist edge',(a+'cuff','B'),(a+'cuff return','A')
        for k in ('collar','collar inside','hem turn'):
            yield 'side',(s+' front '+k,'D'),(s+' back '+k,'D')
        for k in ('upper sleeve','forearm','cuff','cuff return'):
            yield 'outside arm',(s+' outer '+k,'C'),(s+' rear '+k,'C')
        for k in ('forearm','cuff','cuff return'):
            yield 'inside arm',(s+' outer '+k,'D'),(s+' rear '+k,'D')
        for k,i,j,arm in [('gusset',42,55,True),('flank',21,82,False)]:
            p,q=[s+' '+a+' '+k for a in (('outer','rear') if arm else ('front','back'))]
            yield 'vent zip',(p,'D',0,i),(q,'D',0,i)
            yield 'vent continuation',(p,'D',i,j),(q,'D',i,j)
        side,other=('C','D') if s=='L' else ('D','C')
        yield 'face',(s+' hood cheek',side),(s+' hood lining',side)
        yield 'hood side',(s+' hood cheek',other),('Hood rear',side)
        yield 'crown side',('Hood crown',side),(s+' hood cheek','B',*((40,0) if s=='L' else (0,40)))
        yield 'inner crown',('Crown lining',side),(s+' hood lining','B',*((40,0) if s=='L' else (24,64)))
        yield 'inner rear',('Crown lining','A',*((0,24) if s=='L' else (24,48))),(s+' hood lining','B',*((40,64) if s=='L' else (0,24)))
    yield 'crown back',('Hood crown','A'),('Hood rear','B')
    yield 'inner hood',('L hood lining','D'),('R hood lining','C')
    yield 'visor',('Hood crown','B'),('Peak','A'),('Crown lining','B')
    for b in ('back','front'):
        for k in ('collar','collar inside','yoke','shell','hem turn'):
            yield ('centre back' if b=='back' else 'centre front'),('L '+b+' '+k,'C'),('R '+b+' '+k,'C')

def edge(grid,e,i=0,j=None):
    a=dict(A=grid[0],B=grid[-1],C=grid[:,0],D=grid[:,-1])[e]
    if j is None: j=len(a)-1
    return a[i:j+1] if i<j else a[j:i+1][::-1]

def length(a):
    return norm(np.diff(a,axis=0)).sum()

def true_edges(q,groups):
    # Adjust lengths in a low frequency displacement field to avoid locally
    # corrugating a seam just to hit a target. Use mean model length for each set.
    h,w=q.shape[:2]
    grid=np.arange(h*w).reshape(h,w)
    v,u=np.mgrid[0:1:complex(h),0:1:complex(w)]
    basis=np.stack([np.exp(-6*((u-x)**2+(v-y)**2)) for x in np.linspace(0,1,5) for y in np.linspace(0,1,5)],axis=-1).reshape(h*w,-1)
    q=q.reshape(-1,2).copy()
    for _ in range(8):
        jac=[];res=[]
        for spec,goal in groups:
            idx=edge(grid,*spec)
            delta=np.diff(q[idx],axis=0)
            t=delta/np.maximum(norm(delta)[:,None],1e-8)
            jac.append((np.diff(basis[idx],axis=0).T@t).ravel())
            res.append(goal-length(q[idx]))
        if max(map(abs,res),default=0)<.005:break
        q+=basis@np.linalg.lstsq(jac,res,rcond=None)[0].reshape(-1,2)
    return q.reshape(h,w,2)

INK='#162e3a'
TEAL='#007671'
RUST='#ae4014'
def text(x,y,s,size=3.2,c=INK,anchor='start'):
    return f'<text x="{x:.2f}" y="{y:.2f}" font-size="{size}" fill="{c}" text-anchor="{anchor}">{s}</text>'

def line(points,color=INK,weight=.3,dash='',closed=False):
    d=' L'.join('%.3f %.3f'%tuple(p) for p in points)
    return f'<path d="M{d}{"Z" if closed else ""}" stroke="{color}" stroke-width="{weight}" fill="none" stroke-dasharray="{dash or "none"}"/>'

def svg(w,h,body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}mm" height="{h}mm" viewBox="0 0 {w} {h}" font-family="Helvetica,Arial,sans-serif">{body}</svg>'

def notches(poly,points,code):
    # Single and twin balance marks measured along the trued sewing line.
    s=LineString(points)
    out=''
    def at(d):return np.array(s.interpolate(d).coords[0])
    for d in [0,s.length]:
        x,y=at(d)
        out+=f'<circle cx="{x:.3f}" cy="{y:.3f}" r=".75" fill="{RUST}"/>'
    for f in ([.5] if s.length<25 else [.33,.67,.67+2.5/s.length,.5]):
        d=s.length*f
        t=at(d+.1)-at(d-.1)
        v=np.array([t[1],-t[0]])/norm(t)
        p=at(d)
        if poly.covers(Point(p+.1*v)):v=-v
        if f==.5:
            x,y=p+v*5.4
            out+=text(x,y+1,code,2.65,TEAL,'middle')
        else:out+=line([p,p+v*4],TEAL,.48)
    return out

def tracks(n,q):
    if 'front' in n and n.endswith(('yoke','shell','front collar')):
        yield 'main',q[:,0]
    if n.endswith('front shell'):
        u=np.linspace(13.5,20.5,39)
        r=np.arange(10,49)
        j=u.astype(int)
        yield n[0]+' pocket',q[r,j]+(q[r,j+1]-q[r,j])*(u-j)[:,None]
    if n=='R outer upper sleeve':
        u=np.linspace(11,14,26)
        r=np.arange(18,44)
        j=u.astype(int)
        yield 'R bicep',q[r,j]+(q[r,j+1]-q[r,j])*(u-j)[:,None]
    if n.endswith(('outer gusset','front flank')):
        yield n[0]+' vent',q[:43 if n.endswith('gusset') else 22,-1]
    if n=='Internal chest pocket':
        yield 'internal zip',q[5:-4,4]
    if n.endswith('hood cheek'):
        yield n[0]+' cord channel',q[:,3 if n.startswith('L') else -4]

def witness(n,grid):
    # Projection of concealed pocket corners onto the host panel grid.
    if n.endswith('front shell'):
        for i in [8,52]:
            for j in [11,24]: yield grid[i,j],1
        if n[0]=='R':
            for j in [2,20]: yield grid[33,j],2
    if n=='R front yoke':
        for j in [2,20]: yield grid[24,j],2
    if n.endswith('pocket bag') or n=='Internal chest pocket':
        for i in [0,-1]:
            for j in [0,-1]: yield grid[i,j],1 if n.endswith('bag') else 2

def build(book):
    data={name:(p,seed,flip,material) for name,p,seed,flip,material in read()}
    assert len(data)==56
    ids={name:f'{i:02}' for i,name in enumerate(data,1)}
    groups={k:[] for k in data}
    labels={k:[] for k in data}
    joins=list(seams())
    for j,(label,*pairs) in enumerate(joins,1):
        lengths=[length(edge(data[n][0],*spec)) for n,*spec in pairs]
        for n,*spec in pairs:
            groups[n].append((spec,np.mean(lengths)))
            labels[n].append(f'{j:03}')
    rows=[['id','name','zone','including allowance width mm','height mm','area including allowance cm2','95th percentile absolute grid length change %']]
    hw=[['placement','piece','name','flat path mm']]
    flat={}
    tiles=[]
    for n,(p,seed,flip,m) in data.items():
        q=true_edges(unfold(p,seed),groups[n])
        if flip:q[:,:,0]*=-1
        poly=Polygon(rim(q))
        assert poly.is_valid,n
        cut=poly.buffer(10,quad_segs=12)
        assert cut.geom_type=='Polygon' and not cut.interiors,n
        x,y,u,v=cut.bounds
        w=max(190,int(np.ceil(u-x))+26)
        h=int(np.ceil(v-y))+48
        delta=np.array([(w-u-x)/2,27-y])
        q+=delta
        flat[n]=q
        area=cut.area/100
        errs=np.concatenate([abs(norm(np.diff(q,axis=a))/np.maximum(norm(np.diff(p,axis=a)),1e-9)-1).ravel() for a in [0,1]])
        rows.append([ids[n],n,m,round(u-x,1),round(v-y,1),round(area,1),round(np.percentile(errs,95)*100,1)])
        body=text(10,9,'ALPHA SV    /    0.18     +     TOILE    /    '+m.upper(),3,TEAL)
        body+=text(10,18,ids[n]+'   '+n,5.5)
        body+=line([[w-110,10],[w-110,14],[w-10,14],[w-10,10]])
        body+=text(w-60,12,'100 mm',3,INK,'middle')
        body+=line(np.array(cut.exterior.coords)+delta,closed=True)
        body+=line(rim(q),INK,.25,'2 1',True)
        for title,points in tracks(n,q):
            body+=line(points,RUST,.72,'3 1')
            hw.append([title,ids[n],n,round(length(points),2)])
        border=Polygon(rim(q))
        for point,kind in witness(n,q):
            for i in [-1,1]:
                d=np.array([1.5,1.5*i])
                body+=line([point-d,point+d],RUST,.4)
            if kind==2:
                body+=f'<circle cx="{point[0]:.3f}" cy="{point[1]:.3f}" r="3" fill="none" stroke="{RUST}" stroke-width=".35"/>'
        centre=border.representative_point()
        if centre.distance(border.exterior)>4:
            body+=text(centre.x,centre.y+1.5,ids[n],4,INK,'middle')
        for (spec,_),code in zip(groups[n],labels[n]):
            body+=notches(border,edge(q,*spec),code)
        body+=text(10,h-9,'1 : 1    /    10 mm trial allowance    /    Use scrap cloth only    /    '+f'{u-x:.1f} × {v-y:.1f} mm overall',3.2)
        tiles.append((w,h,body))
        book.writestr('Pieces/'+ids[n]+' '+n+'.svg',svg(w,h,body))
    table=[['join','location','id','piece','edge','from vertex','to vertex','model mm','flat mm','max difference in group mm']]
    maximum=0
    for j,(label,*pairs) in enumerate(joins,1):
        lengths=[length(edge(flat[n],*spec)) for n,*spec in pairs]
        err=np.ptp(lengths)
        maximum=max(maximum,err)
        for (n,*spec),l in zip(pairs,lengths):
            start,end=spec[1:] or [0,len(edge(flat[n],*spec))-1]
            table.append([f'{j:03}',label,ids[n],n,spec[0],start,end,round(length(edge(data[n][0],*spec)),2),round(l,2),round(err,3)])
    assert len(ids)==len(tiles) and len(joins)==111
    assert maximum<.1,maximum
    print(len(joins),'join groups, max length spread before plotting',round(maximum,4),'mm')
    for name,lines in [('Joins',table),('Pieces',rows),('Placement',hw)]:
        f=io.StringIO()
        csv.writer(f).writerows(lines)
        book.writestr(name+'.csv',f.getvalue())
    sheet=text(20,23,'ALPHA SV     /     0.18      +      TEST SHELL     /     56 PIECES',10)
    sheet+=text(20,39,'Study only. Read the construction notes first. Verify the 100 mm bars at actual size. Solid = trial cut, dashed = seam, red = placements, teal = joins.',5)
    x,y,row=10,50,0
    for w,h,body in tiles:
        if x+w>1490:
            x=10;y+=row;row=0
        sheet+=f'<g transform="translate({x} {y})">{body}</g>'
        x+=w;row=max(row,h)
    book.writestr('Overview.svg',svg(1500,y+row+10,sheet))
    totals={}
    for name,id_,piece,l in hw[1:]:
        if name=='main' and piece.startswith('L'):continue
        totals[name]=totals.get(name,0)+l
    print(totals)
    book.writestr('Read first.txt',notes+'\n'.join(f'  {k:19} {v:.0f} mm' for k,v in totals.items())+'\n')

notes="""ALPHA SV  /  0.18     •     PATTERN PROOF


This is a reconstruction of one ungraded model pose. Use for a paper mock-up and a
cheap test garment only. It is not a factory draft or a verified size. No garment was
measured. Do not infer fit, mobility, waterproof performance or protective properties.

PRINT
Open one SVG per piece in a vector editor. Print at 100%, without fit to page.
Tile the larger sheets with overlap if you need to. The top bar must measure 100 mm.
Pieces.csv lists the trial cut dimensions including allowance. Overview.svg is a
large-format index. L and R are the viewer's left and right when facing the jacket.
The outlines are oriented to the model surfaces. Check the intended face of each
piece with paper first, especially the returns. Cut one of each for the trial.
No grain direction was recovered. Establish grain and balance on the mock-up.
Do not infer grain from page orientation or rotate to save fabric before fitting.

MARK
Solid black is a provisional 10 mm cut allowance, including zip edges, turns and hems.
The dashed line is the model boundary and trial stitching line. Red dots divide
seam sections. Transfer the three-digit teal join numbers and tick marks to the
wrong side before removing the template. Match like numbers, single to single, twin
to twin. These are chalk notches, at 33% and 67% of the seam, with the second
twin mark 2.5 mm farther along. Sections under 25 mm only have a number.
Open Joins.csv for each group. A and B are first and last grid rows. C and D
are first and last columns. Vertex numbers are zero-based in the model grid and
can run backwards to show the direction of a join. A number shared by several
layers locates their common seam, even if basted at different stages.
Red dashed lines are placement guides for zips or the cheek drawcord channel.
Crosses mark the harness chest pocket bag corners and circled crosses the internal zip pocket.
Their positions are projected through the source grid. Pin and adjust before cutting
any slit. Use scrap strips to develop the facings and test zipper tape widths.

BASTE AND FIT
1   Compare the chest, back length, wrist, bicep and hood opening with a jacket
    that fits you. Walk the paper seams along the dashed lines. Mark the centre front
    zip, bag locations and storm guard. Match collar to collar, yoke to yoke and
    shell to shell across the zip. The collar facing shares this location.
    Turn the hem allowance away from the stop.
2   Join the shell to the flanks, attach the yokes and close the centre back.
    Mock up pocket openings with strips of tape. Check bag clearance inside before
    attaching 53 and 54. Try 55 on the inside of the viewer-right front.
3   Join the upper sleeves to the gussets, then the forearms and cuffs. Set into
    the open armholes. Leave the two numbered vent sections on each side unsewn.
    Run one continuous test zip per side from the gusset across the armhole to
    the flank. Close the remaining side and underarm seams. Raise both arms.
    If the body lifts or the tape buckles, alter the gusset and walk both edges.
4   Join the hood cheeks to 46, sew in crown 48 and baste peak 49 to its front.
    Assemble lining 50–52 separately. Check both layers around the face and fit
    the hood into the collar seam at the hood-base marks. Test the drawcord path
    and head rotation before closing the lining. Test a separate peak stiffener.
5   Check balance and movement. Fit a second mock-up before choosing materials.
    Re-draft the allowances for actual zipper tape, binding, turn of cloth and hems.
    Add any necessary darts, grainlines, reinforcement, facings, hardware tabs,
    cord exits and channels. These are not fully resolved in the mesh.

WHAT WAS CHECKED
The 56 model panels come from atelier/Larch.glb before interactive movement.
The 111 join groups were trued to their mean 3D arc lengths by adjusting flat
outlines. Their computed lengths agree by construction. This does not verify fit.
Pieces.csv reports the 95th percentile absolute length change of the grid edges
during flattening. Curved surfaces cannot flatten exactly. Check the hood rear,
lining and sleeves first. Large changes may require darts or extra seams. The
two sides are independently posed and may need to be balanced on the wearer.

TRIAL HARDWARE
One separating front zip, two harness chest pocket zips, one left bicep zip, two vent zips, one internal security zip. Two internal dump pockets and the Cohaesive hem adjusters are unpatterned additions in the viewer.
Allow for stops, zipper garages and attachment points before ordering. Mock up
the cheek channels with elastic and two locks. Add travel and tails separately.
The lengths below follow the plotted paths in mm. They exclude any extra tape,
tails and fittings. The main zip uses the viewer-right edge once. Vent totals
include both sleeve and torso sections. Placement.csv gives the individual runs.

"""
if __name__=='__main__':
    with zipfile.ZipFile('atelier/Beta-Crest-pattern.zip','w',compression=zipfile.ZIP_DEFLATED) as book:
        build(book)
