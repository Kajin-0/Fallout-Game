"""One rigid waist-held implement from original actor strips 85 through 94.

The side-on raise, released burst and released flame show the same outline.
A short tang, bright raised casing, overhead handle, stepped fore-end,
narrow shaft and flared end are visible. Depth and hidden faces are inferred.
Coordinates are metres relative to the dominant hand.
"""
from functools import lru_cache
import numpy as np
from props import Geometry,rot

LENGTH=1.077
REAR=.053
AXIS=.067
SUPPORT=(-.055,.303,.219)
RIM=(187,181,166,66)
STEEL=(145,140,129,69)
PANEL=(103,101,93,58)
SLATE=(73,72,66,44)
DARK=(40,40,39,31)
TANG=(103,78,56,22)


def rail(g,start,end,r,mat):
    v=np.subtract(end,start)
    n=np.linalg.norm(v)
    y=v/n
    x=np.cross(y,[1.,0.,0.])
    x/=np.linalg.norm(x)
    g.tube(np.add(start,end)/2,r,n+r*.7,mat,12,turn=np.array([np.cross(y,x),y,x]).T)


@lru_cache(None)
def model():
    g=Geometry()
    # The rear drops a little below the right fist in the two side views.
    g.box([0,0,0],[.044,.062,.164],TANG,rot(-17))
    g.box([0,-.021,-.068],[.047,.065,.023],SLATE,rot(-17))
    rail(g,[0,.003,.051],[0,.109,.103],.034,SLATE)
    g.box([0,.225,AXIS],[.139,.292,.134],PANEL)
    g.box([0,.225,.115],[.146,.267,.065],STEEL)
    g.box([0,.244,.014],[.145,.223,.056],SLATE)
    g.box([0,.255,-.005],[.133,.168,.038],PANEL)
    for s in (-1,1):
        g.tube([s*.046,.228,.128],.028,.249,RIM,16)
        g.box([s*.075,.231,.106],[.012,.214,.032],RIM)
        for y in (.122,.296,.348):
            g.box([s*.075,y,.062],[.018,.015,.109],SLATE)
        g.box([s*.076,.23,.014],[.009,.139,.021],STEEL)
    g.tube(SUPPORT,.024,.213,DARK,16)
    for sign in (-1,1):
        y=SUPPORT[1]+sign*.101
        g.tube([SUPPORT[0],y,SUPPORT[2]],.027,.018,STEEL,16)
        rail(g,[SUPPORT[0],y,SUPPORT[2]],[-.016,y,.154],.014,PANEL)
        rail(g,[-.016,y,.154],[0.,y,.092],.016,SLATE)
    def drum(a,b,r,mat,end=None):
        g.tube([0,(a+b)/2,AXIS],r,b-a,mat,16,r2=end)
    drum(.349,.492,.083,STEEL,.07)
    drum(.408,.465,.088,SLATE)
    drum(.459,.514,.075,PANEL)
    drum(.496,.695,.056,STEEL,.044)
    g.box([0,.563,.098],[.079,.128,.052],PANEL)
    drum(.656,.717,.049,SLATE,.035)
    drum(.716,.972,.022,SLATE)
    drum(.787,.825,.028,STEEL)
    drum(.883,.932,.035,PANEL,.054)
    drum(.931,LENGTH,.055,RIM,.047)
    drum(1.004,1.037,.052,STEEL)
    drum(LENGTH-.002,LENGTH+.0001,.035,DARK)
    return g.mesh()


def equipped(q):
    name,center,axes=q.prop
    if name!='heavy' or np.max(abs(axes.T @ axes-np.eye(3)))>1e-5 or np.linalg.det(axes)<.99998:
        raise ValueError('Invalid attachment')
    v,f,c=model()
    return v @ axes.T+center,f,c
