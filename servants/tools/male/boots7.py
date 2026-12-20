"""Native cell picks on the outsole, independent of the old joint annotations.
R then L in each heading. Heel pad, toe box, shaft, approximate sole exposure.
An edge-on shank obscures the pad in the two rear views. Keep that estimate
for the contour check but give its directed axis a smaller weight.
"""
from study5 import *
boots={
 back:[
 [(310,101,305,58,291,96,.12),(177,53,188,12,177,44,.06)],
 [(309,185,311,143,291,169,.15),(315,110,333,70,304,99,.07)],
 [(162,211,157,171,152,167,.86),(301,178,311,146,282,154,.57)],
 [(48,158,32,117,58,143,.4),(164,201,161,168,175,173,.78)],
 [(34,106,35,60,45,98,.08),(26,178,9,139,40,168,.09)],
 [(183,49,183,11,185,50,.03),(43,83,32,39,51,74,.06)]],
 chest:[
 [(148,149,134,187,156,141,.77),(28,107,22,136,46,112,.37)],
 [(23,129,4,158,36,134,.11),(55,61,39,87,64,76,.11)],
 [(61,35,49,49,71,49,.13),(208,14,209,27,207,25,.08)],
 [(206,9,218,26,202,27,.12),(318,63,329,82,309,68,.08)],
 [(321,84,337,112,307,91,.10),(284,159,305,186,272,164,.32)],
 [(274,135,294,166,267,136,.63),(137,154,147,193,136,147,.85)]]}
def boot_mask(k,d,m):
 r,g,b,z=A(cell(k,0,d),float).transpose(2,0,1)
 y,x=np.indices(z.shape)
 hx,hy,tx,ty,ax,ay,_=boots[k][d][m]
 mask=((r>=.68*b)&(g>.72*b)&(z>170)&(r<140)&(r<1.58*g)&(x>min(hx,tx,ax)-14)&(x<max(hx,tx,ax)+14)&(y>min(hy,ty,ay)-14)&(y<max(hy,ty,ay)+14))
 labels,n=nd.label(mask,np.ones((3,3)))
 return labels==np.argmax(np.bincount(labels.ravel())[1:])+1
def cloud(q,j):
 ids=np.flatnonzero(q.w[:,j:j+2].sum(1)>.65)
 a=q.v[ids]-q.home[j]
 return ids,[ids[(a[:,1]<-.049)&(a[:,2]<-.077)],ids[(a[:,1]>.177)&(a[:,2]<-.065)],ids[a[:,2]>.038]]
def direction(v):
 return float(np.degrees(np.arctan2(v[1],v[0])))
def wrap(deg):return (deg+180)%360-180
def axis_weight(x):
 length=np.linalg.norm(A(x[:2])-x[2:4])
 return min(1.,(length/36)**2)*(.45 if x[-1]<.09 else 1.)
def support(p):
 # Project the silhouette along eight axes, preserving individual shoe size.
 a=np.arange(16)*np.pi/8
 return (p@np.stack([np.cos(a),np.sin(a)])).max(-2)
