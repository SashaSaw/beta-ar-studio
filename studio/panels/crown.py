# The standing collar remains a separate piece. Preserve its entire join.
def raise_crown(p):
    x,y,z=p.T*1000
    v=ramp(223,395,y)
    upper=ramp(300,404,y)
    back=ramp(20,-100,z)
    edge=ramp(10,94,z)
    # Give the helmet cavity more vertical clearance, with steeper cheek
    # panels and a gradual fall toward the forward edge of the visor.
    yy=y+v*87+upper*(8*back+7*bell(x,58))-ramp(115,160,z)*5
    xx=x*(1+upper*.069-v*.046)
    zz=z+v*(13*edge-7*back)+upper*6
    # Pull excess away from the jaw and into the crown's cord channels.
    zz+=v*bell(y-299,59)*(15+7*edge)
    xx+=np.sign(x)*bell(y-325,60)*v*3.6*sin(z*.065+y*.041)
    return np.stack([xx,yy,zz],axis=1)/1000
