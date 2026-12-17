'use strict';
const {execFileSync}=require('child_process'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const py=path.resolve(root,'../lastdraw-15-build/env/bin/python');
const deps=fs.readFileSync(path.join(root,'.deps16'),'utf8').trim();
const env={...process.env,PYTHONPATH:deps+(process.env.PYTHONPATH?':'+process.env.PYTHONPATH:''),OMP_NUM_THREADS:'1',OPENBLAS_NUM_THREADS:'1',PYTHONDONTWRITEBYTECODE:'1'};
execFileSync(py,[path.join(__dirname,'hud.py')],{cwd:root,env,stdio:'inherit'});
