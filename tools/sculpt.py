"""Build a continuous domestic shorthair surface and rig. No external model files.
Coordinates use metres in game space (up +Y, nose -Z).
Dependencies: numpy scipy scikit-image fast-simplification.
"""
import os,sys,struct
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
sys.path.insert(0,str(Path(os.environ.get('TEMP','.'))/'catmodeltools'))
try: import fast_simplification as reduce
except ImportError: reduce=None
dest=Path(__file__).resolve().parents[1]/'web'/'feline.bin'
def blend(a,b,k=.04):
    return np.minimum(a,b) - np.maximum(k-np.abs(a-b),0)**2 * (.25/k)
def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)
def ell(x,y,z,center,size,rot=0):
    X,Y,Z=x-center[0],y-center[1],z-center[2]
    if rot: Y,Z=np.cos(rot)*Y+np.sin(rot)*Z,-np.sin(rot)*Y+np.cos(rot)*Z
    u,v,w=size
    return (np.sqrt((X/u)**2+(Y/v)**2+(Z/w)**2)-1)*min(size)
def span(x,y,z,a,b,r,s):
    vec=np.subtract(b,a)
    X,Y,Z=x-a[0],y-a[1],z-a[2]
    t=np.clip((X*vec[0]+Y*vec[1]+Z*vec[2])/np.dot(vec,vec),0,1)
    return np.sqrt((X-vec[0]*t)**2+(Y-vec[1]*t)**2+(Z-vec[2]*t)**2)-(r+(s-r)*t)
def paw(x,y,z,X,Z):
    f=ell(x,y,z,(X,.061,Z),(.066,.057,.088))
    for i in (-1.5,-.5,.5,1.5):
        f=blend(f,ell(x,y,z,(X+i*.034,.041,Z-.064+abs(i)*.011),(.024,.036,.050-.004*abs(i))),.005)
    return np.maximum(f,.009-y)
def shape(x,y,z,weights=False):
    u=np.abs(x)
    # Rib cage, abdominal tuck, pelvis, shoulder girdle, neck and bib.
    rib=ell(x,y,z,(0,.550,-.167),(.185,.223,.367),-.023)
    loin=ell(x,y,z,(0,.568,.124),(.160,.192,.368),.045)
    h=ell(x,y,z,(0,.584,.349),(.173,.198,.22),.16)
    core=blend(blend(rib,loin,.10),h,.073)
    neck=span(x,y,z,(0,.60,-.337),(0,.795,-.570),.161,.132)
    bib=ell(x,y,z,(0,.57,-.385),(.145,.189,.131),-.46)
    core=blend(blend(core,neck,.068),bib,.062)
    # The scapula slides over the ribs. The elbow points back and the carpus forward.
    front=ell(u,y,z,(.103,.521,-.319),(.091,.213,.124),-.31)
    front=blend(front,span(u,y,z,(.116,.52,-.334),(.124,.341,-.262),.088,.068),.026)
    front=blend(front,span(u,y,z,(.125,.352,-.279),(.119,.121,-.385),.061,.045),.027)
    front=blend(front,span(u,y,z,(.119,.14,-.378),(.121,.073,-.39),.046,.055),.018)
    front=blend(front,paw(u,y,z,.121,-.418),.016)
    # Bulky flexed rear thigh, pronounced heel, slender metatarsus.
    hind=ell(u,y,z,(.108,.512,.319),(.103,.229,.156),.32)
    hind=blend(hind,span(u,y,z,(.14,.50,.306),(.144,.376,.22),.098,.078),.029)
    hind=blend(hind,span(u,y,z,(.14,.371,.236),(.14,.226,.493),.078,.049),.032)
    hind=blend(hind,ell(u,y,z,(.134,.377,.393),(.071,.164,.09),-.535),.028)
    hind=blend(hind,span(u,y,z,(.14,.227,.498),(.132,.085,.453),.042,.047),.018)
    hind=blend(hind,paw(u,y,z,.132,.423),.021)
    if not weights:return blend(blend(core,front,.043),hind,.051)
    limb=np.minimum(front,hind)
    B=smooth(.055,-.055,limb-core)*smooth(.789,.473,y)
    B=np.maximum(B,smooth(.41,.25,y))
    B*=smooth(.018,.103,u)+(1-smooth(.018,.103,u))*smooth(.48,.29,y)
    N=smooth(-.295,-.587,z-.32*(y-.60))*smooth(.436,.73,y)
    R=smooth(-.075,.311,z)
    F=smooth(.067,-.287,z)
    spine=np.array([F,1-F-R,R,N]).T
    spine[:,:3]*=(1-N)[:,None]
    spine*=(1-B)[:,None]
    idx=np.zeros((len(x),20))
    idx[:,:4]=spine
    for side in (-1,1):
        for rear in (0,1):
            k=4+(side==1)*8+rear*4
            W=B*(x*side>=0)*((hind<front)==rear)
            if rear:
                a=smooth(.45,.304,y-(z-.235)*.24)
                b=smooth(.309,.158,y-(z-.51)*.138)*smooth(.314,.448,z)
                c=smooth(.146,.055,y)
            else:
                a=smooth(.43,.267,y)
                b=smooth(.175,.087,y)
                c=smooth(.109,.058,y)
            idx[:,k:k+4]=(np.array([1-a,a*(1-b),a*b*(1-c),a*b*c])*W).T
    return idx
def skull(x,y,z):
    u=np.abs(x)
    # Wedge from brow to nose, wide cheek tufts and a double muzzle.
    cr=ell(x,y,z,(0,.011,.007),(.199,.179,.178))
    cr=blend(cr,ell(u,y,z,(.105,-.046,-.009),(.108,.096,.143),.09),.033)
    cr=blend(cr,ell(x,y,z,(0,-.033,-.098),(.155,.113,.094)),.036)
    cr=blend(cr,ell(u,y,z,(.095,.063,-.117),(.079,.043,.047),-.22),.026)
    cr=blend(cr,ell(x,y,z,(0,.014,-.176),(.049,.094,.039),.454),.029)
    cr=blend(cr,ell(u,y,z,(.047,-.083,-.17),(.07,.052,.071),.12),.020)
    cr=blend(cr,ell(x,y,z,(0,-.053,-.202),(.04,.04,.04)),.021)
    cr=blend(cr,ell(x,y,z,(0,-.111,-.042),(.125,.057,.088)),.034)
    # Recess the eyes, preserving the medial canthus and the brow.
    hole=ell(u,y,z,(.095,.019,-.167),(.06,.049,.045))
    return -blend(-cr,hole,.009)
def build(out,func,low,high,res,faces):
    x,y,z=np.ogrid[tuple(slice(l,h,res) for l,h in zip(low,high))]
    field=func(x.astype('f'),y.astype('f'),z.astype('f'))
    field=gaussian_filter(field,.55)
    verts,tri,norm,_=marching_cubes(field,0,spacing=(res,res,res),allow_degenerate=False)
    verts=(verts+low).astype('f')
    a,b,c=verts[tri].transpose(1,0,2)
    if np.mean(np.einsum('ij,ij->i',np.cross(b-a,c-a),a)) < 0:tri=tri[:,::-1]
    if reduce and len(tri)>faces:
        verts,tri=reduce.simplify(verts.copy(),tri.copy(),target_count=faces,agg=6.0)
    print(func.__name__,len(verts),'vertices',len(tri),'triangles',flush=True)
    assert len(verts)<65535
    edges=np.sort(np.column_stack([tri.flatten(),np.roll(tri,1,axis=1).flatten()]),axis=1)
    counts=np.unique(edges,axis=0,return_counts=True)[1]
    assert np.all(counts==2), 'surface has an open or nonmanifold edge'
    out.write(struct.pack('<II',len(verts),tri.size))
    out.write(verts.astype('<f4').tobytes())
    out.write(tri.astype('<u2').tobytes())
    if func==shape:
        w=shape(*verts.T,weights=True)
        from scipy.sparse import coo_matrix
        a,b=tri.flatten(),np.roll(tri,1,axis=1).flatten()
        M=coo_matrix((np.ones(len(a)),(a,b)),shape=(len(w),len(w))).tocsr()
        total=np.maximum(M.sum(axis=1).A,1)
        for i in range(7):w=w*.51+.49*(M@w)/total
        idx=np.argsort(w,axis=1)[:,::-1][:,:4]
        weights=np.take_along_axis(w,idx,axis=1)
        weights/=np.maximum(.001,weights.sum(axis=1,keepdims=True))
        assert np.all(weights.sum(axis=1)>.99)
        out.write(idx.astype('u1').tobytes())
        out.write((weights*255).round().astype('u1').tobytes())
with dest.open('wb') as f:
    build(f,shape,(-.276,-.03,-.74),(.282,.985,.63),.006 if reduce else .012,24500)
    build(f,skull,(-.24,-.2,-.281),(.24,.22,.22),.003 if reduce else .0065,11800)

