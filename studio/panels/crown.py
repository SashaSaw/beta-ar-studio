# The standing collar remains a separate piece. Preserve its entire join.
def raise_crown(p):
    x,y,z=p.T*1000
    v=ramp(223,395,y)
    upper=ramp(300,404,y)
    back=ramp(20,-100,z)
    edge=ramp(10,94,z)
    # Alpha SV StormHood: additional helmet clearance, a wider brow and a
    # deeper rear cavity while the neckline stays pinned at the collar.
    yy=y+v*99+upper*(9*back+8*bell(x,64))-ramp(120,166,z)*5
    xx=x*(1+upper*.084-v*.054)
    zz=z+v*(15*edge-8*back)+upper*7
    # Pull excess away from the jaw and into the crown's cord channels.
    zz+=v*bell(y-299,59)*(17+8*edge)
    xx+=np.sign(x)*bell(y-325,60)*v*3.8*sin(z*.065+y*.041)
    return np.stack([xx,yy,zz],axis=1)/1000
