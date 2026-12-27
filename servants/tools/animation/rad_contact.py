"""Reproject the native stinger from Build 33 at the packed image pivot.

Use only tail samples above the shell. Never run the archived Blender script
or evaluate any pose, skin or modifier on the source head. Offline only.
"""
import argparse
import ast
import json
from pathlib import Path

import numpy as np
from PIL import Image
from rigid_source import fingerprint


def profiles(path):
    values={}
    for node in ast.parse(path.read_text()).body:
        if not isinstance(node,ast.Assign) or len(node.targets)!=1:continue
        target=node.targets[0]
        if not isinstance(target,ast.Name) or not target.id.startswith('TAIL_'):continue
        expr=node.value
        if isinstance(expr,ast.Call) and ast.unparse(expr.func)=='np.array':
            values[target.id[5:]]=np.array(ast.literal_eval(expr.args[0]),float)
    return values


def curve(config,tangent):
    y,z=config['YC'],config['ZC']
    dy,dz=np.gradient(y),np.gradient(z)
    arc=np.hypot(dy,dz)
    mid=(tangent[1:]+tangent[:-1])*.5
    step=(arc[1:]+arc[:-1])*.5
    delta=(tangent-np.arctan2(dz,dy)+np.pi)%(2*np.pi)-np.pi
    return y[0]+np.r_[0,np.cumsum(step*np.cos(mid))],z[0]+np.r_[0,np.cumsum(step*np.sin(mid))],delta


def contact(points,config):
    # Shift14 local axes. Check the full spur independently of the
    # historical z threshold, which was applied after projection of the pose.
    mask=(points[:,2]>.62)&(points[:,1]<-.07)&(np.abs(points[:,0])<.3)
    x,y,z=points[mask].astype('d').T
    y=-y
    angle=np.arctan2(z-.786,y-.48)
    angle=np.where((angle<0)&(y<.411)&(z>.58),angle+2*np.pi,angle)
    y1,z1,delta=curve(config,config['STRIKE_FWD'])
    def interp(a):return np.interp(angle,config['ANG'],a)
    a,b=y-interp(config['YC']),z-interp(config['ZC'])
    cos,sin=np.cos(interp(delta)),np.sin(interp(delta))
    y=interp(y1)+a*cos-b*sin-.12
    z=interp(z1)+a*sin+b*cos-.06
    world=np.column_stack((x,-y,z))
    selected=world[np.argmax(world[:,1])]
    high=world[world[:,2]>.45]
    return selected,high[np.argmax(high[:,1])],len(world)


def project(point):
    a=np.deg2rad([150,90,30,-30,-90,-150])
    e=np.deg2rad(22.5)
    u=np.stack([-np.cos(a),np.sin(a),a*0],axis=1)
    v=np.stack([np.sin(e)*np.sin(a),np.sin(e)*np.cos(a),a*0-np.cos(e)],axis=1)
    return np.c_[u@point,v@point]*105


def packed(xy):
    # Camera centre +96 above the origin. At a 320 px render height,
    # world zero lands at row 256. The packed anchor is row 224.
    return (np.asarray(xy)+[0,320/2+96-(320-96)])*.98


def analyze(folder,game,out):
    parts=json.loads((folder/'rest.json').read_text())['parts']
    atlas=json.loads((folder/'frames.json').read_text())
    prior=np.array(json.loads((folder/'sting_tips.json').read_text()))
    im=Image.open(game/'art/rad-adult.webp').convert('RGBA')
    with np.load(folder/'rest0.npz') as raw:
        pts=raw['v']
    if fingerprint(pts)!=next(iter(parts.values()))['buffers']['v']:raise ValueError('Changed rest')
    points,legacy,n=contact(pts,profiles(folder/'render_rad3d.py'))
    center=packed(project(points))
    origins=packed(prior)
    rows=[]
    for d,(x,y) in enumerate(center):
        u,v,w,h,a,b=atlas['strike'][d][3]
        pic=im.crop((u,v,u+w,v+h))
        ty,tx=np.where(np.asarray(pic.getchannel('A'))>=64)
        plane=np.c_[tx+.5-a,ty+.5-b]
        def errors(p):return float(np.linalg.norm(plane-p,axis=1).min())
        rows.append(dict(d=d,raw=prior[d].tolist(),legacy_packed=origins[d].tolist(),
                         complete=[x,y],prior_gap=errors(prior[d]),gap=errors(center[d]),
                         rect=[w,h],origin=[a,b],legacy_gap=errors(origins[d])))
        print(d,'prior',prior[d], 'pivot',origins[d].round(2),'full',center[d].round(2),
              'nearest alpha 64', [round(errors(p),2) for p in [prior[d],origins[d],center[d]]])
    report=dict(frame=3,elevation=22.5,ppm=105,scale=.98,pivot=[190,224],origin=[190,256],
                samples=n,tip=points.tolist(),above_threshold=legacy.tolist(),old_projection=project(legacy).tolist(),rows=rows)
    out.write_text(json.dumps(report,indent=1)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for name in ('folder','game','out'):p.add_argument(name,type=Path)
    analyze(**vars(p.parse_args()))
