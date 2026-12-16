import numpy as np, json
R=json.load(open('/tmp/claude-0/ltest.json'))
bad=0
for r in R:
    M=np.array(r['M']); sc=max(1,abs(M).max())
    w=np.linalg.eigvals(M); w=sorted(w,key=lambda z:(-abs(z),-z.real,-z.imag))
    mine=np.array(r['ev'])+1j*np.array(r['ei'])
    sv=np.linalg.svd(M,compute_uv=False)
    U=np.array(r['U']);V=np.array(r['V']);s=np.array(r['s'])
    errs=[('eig',np.max(abs(mine-np.array(w)))/sc,1e-5),('sv',np.max(abs(s-sv))/sc,1e-11),
     ('rec',np.max(abs(U@np.diag(s)@V.T-M))/sc,1e-11),('orthU',np.max(abs(U.T@U-np.eye(3))),1e-10),('orthV',np.max(abs(V.T@V-np.eye(3))),1e-10)]
    E=np.array(r['evec'],dtype=float)
    for k in range(3):
        c=E[:,k]
        if np.isnan(c).any():continue
        if abs(r['ei'][k])>0: errs.append(('cplx-nonnan',1,0)); continue
        errs.append(('eigvec',np.max(abs(M@c-r['ev'][k]*c))/sc,1e-6))
    for n,e,t in errs:
        if e>t: bad+=1; print(n,e,np.round(M,3).tolist())
print('bad',bad,'of',len(R))
for r in R[-10:]: print(np.round(r['ev'],4),np.round(r['ei'],4),np.round(r['s'],4),'nan cols',[k for k in range(3) if np.isnan(np.array(r['evec'],dtype=float)[:,k]).any()])
