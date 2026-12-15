exec(open('build.py').read().split('def surface(')[0])
for n,P,F,uv,m,V in parts:
 if V is None or m not in ('yoke','face'):continue
 q=P.reshape(*patterns[n].shape[:2],3);E=[]
 for line in [q[0],q[-1],q[:,0],q[:,-1]]:
  E.append(sum(edges[tuple(sorted((tuple(A.round(3)),tuple(B.round(3)))))] ==1 for A,B in zip(line,line[1:])))
 if any(E):print(n,E)
assert sum(v==1 for v in edges.values())==732
for side in [-1,1]:
 for back in [False,True]:
  assert np.max(abs(arms[side,back]-sleeves[side,back][0]))<1e-5
assert np.allclose(cap[:,0],l) and np.allclose(cap[:,-1],r)
print('Shoulders and crown matched')
