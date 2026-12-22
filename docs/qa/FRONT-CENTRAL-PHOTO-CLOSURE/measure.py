import numpy as np,json,pathlib
# coordinates in doubled crops; original raw transforms listed. pick visible dark frame opening boundaries, not structural rough opening.
photos={
'front-left':{'crop0':[800,560],'scale':2,'apertures':[
 [[236,265],[362,264],[378,438],[240,440]],
 [[425,257],[531,255],[552,432],[438,434]],
 [[589,255],[718,253],[754,430],[612,430]]]},
'front-right':{'crop0':[90,430],'scale':2,'apertures':[
 [[243,378],[392,377],[344,584],[194,586]],
 [[460,371],[584,370],[546,580],[417,581]],
 [[659,372],[808,370],[776,578],[618,579]]]}
}
pitch=1.884
def measure(points):
    # Four anchors are centers of outer top/bottom edges. Map to two known neighboring axes x±pitch; y=0/1 normalized visible flank height.
    src=np.array([(points[0][0]+points[0][1])/2,(points[2][0]+points[2][1])/2,(points[2][2]+points[2][3])/2,(points[0][2]+points[0][3])/2]); dst=np.array([[-pitch,0],[pitch,0],[pitch,1],[-pitch,1]])
    L=[]; RHS=[]
    for (x,y),(u,v) in zip(src,dst):
        L.extend([[x,y,1,0,0,0,-x*u,-y*u],[0,0,0,x,y,1,-x*v,-y*v]]);RHS.extend([u,v])
    H=np.r_[np.linalg.solve(L,RHS),1].reshape(3,3)
    pp=np.concatenate([points,np.ones((3,4,1))],axis=2)@H.T; xy=pp[:,:,:2]/pp[:,:,2:3]
    widths=(xy[:,1,0]-xy[:,0,0]+xy[:,2,0]-xy[:,3,0])/2
    centers=xy[:,:,0].mean(axis=1)
    heads=xy[:,:2,1].mean(axis=1);sills=xy[:,2:,1].mean(axis=1)
    return np.r_[widths,centers,heads[1],sills[1]]
rng=np.random.default_rng(203)
result={}
for name,p in photos.items():
    points=np.array(p['apertures'],dtype=float)
    direct=measure(points); scatter=np.array([measure(points+rng.uniform(-2,2,points.shape)) for _ in range(500)])
    result[name]={**p,'rawCoordinates':(points/2+np.array(p['crop0'])).tolist(),'measurementOrder':['widthLeftM','widthCentreM','widthRightM','centreLeftM','centreCentreM','centreRightM','centreHeadFraction','centreSillFraction'],'values':direct.tolist(),'perturb2pxP05':np.percentile(scatter,5,axis=0).tolist(),'perturb2pxP95':np.percentile(scatter,95,axis=0).tolist()}
print(json.dumps(result,indent=2)); pathlib.Path(__file__).with_name('front-photo-rectification.json').write_text(json.dumps(result,indent=2))
