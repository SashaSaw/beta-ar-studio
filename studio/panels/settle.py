# Relax the joined quad cage under gravity before transferring details.
def settle(shell,sc,P,gl):
    group=shell.vertex_groups.new(name='Support • collar shoulder zipper')
    mask=(P[:,1]>.165)|((abs(P[:,0])<.009)&(P[:,2]>0))
    group.add(np.where(mask)[0].tolist(),1,'REPLACE')
    cloth=shell.modifiers.new('Gravity test','CLOTH')
    settings=cloth.settings
    settings.vertex_group_mass=group.name
    settings.quality=5
    settings.mass=.16
    settings.tension_stiffness=36
    settings.compression_stiffness=31
    settings.shear_stiffness=14
    settings.bending_stiffness=.54
    settings.air_damping=4
    settings.effector_weights.gravity=.38
    cloth.collision_settings.use_collision=False
    for frame in range(1,9):
        sc.frame_set(frame)
        ev=shell.evaluated_get(bpy.context.evaluated_depsgraph_get())
        a=np.empty(P.size,'f');ev.data.vertices.foreach_get('co',a)
        print('settling',frame,gl(a.reshape(-1,3)).min(0),flush=True)
    shell.modifiers.remove(cloth);sc.frame_set(1)
    return gl(a.reshape(-1,3))
