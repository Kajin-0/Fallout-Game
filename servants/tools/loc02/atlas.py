"""Index the supplied local map archive for detached design, no script execution."""
import argparse
import csv
import json
import os
import sqlite3
import sys
import tempfile
from collections import defaultdict
from pathlib import Path
import numpy as np

from source import Corpus, CE, MASTER, check, serial
from survey import MEASURES, measure, median, number


def distributions(rows):
    # No averaging across a split or weighting by file duplication.
    pool=defaultdict(lambda:defaultdict(list))
    for row in rows:
        for mode,label in [('region',row['area']),('terrain',row['environment']),('all','All')]:
            for metric in MEASURES:
                pool[mode,label,row['split'],metric][row['family']].append((row[metric],row['ref']))
    for (mode,label,split,metric),groups in sorted(pool.items()):
        medians={k:median([v for v,ref in values]) for k,values in groups.items()}
        scores=[(v,k) for k,v in medians.items() if v is not None]
        count=sum(len(v) for v in groups.values())
        valid=sum(v is not None for values in groups.values() for v,ref in values)
        q=[None]*7
        low=high=None
        if scores:
            q=list(map(number,np.percentile([v for v,k in scores],[0,10,25,50,75,90,100])))
            low=min(scores)[1]
            high=max(scores)[1]
        yield (mode,label,split,metric,MEASURES[metric],count,valid,len(groups),len(scores),*q,low,high)


def summarize(db):
    db.row_factory=sqlite3.Row
    db.execute('''CREATE TABLE distribution(stratum, label, split, metric, unit, layers, valid,
               bases, measured, minimum, p10, p25, median, p75, p90, maximum, lowBase, highBase)''')
    db.executemany('INSERT INTO distribution VALUES('+','.join(['?']*18)+')',
                   distributions(db.execute('SELECT * FROM samples JOIN layers USING(ref)')))
    db.execute('''CREATE VIEW districts AS SELECT l.area,l.ref,l.family,l.split,l.environment,
              l.paints, l.actorRecords, l.bound, p.outdoor, p.accessible, p.deep,
              s.core,s.roadHex,s.span,s.turns,s.junctions,s.plots,s.gap,s.setback,
              s.faceAccess,s.doorFaces,s.publicRun,s.workRun,s.deliveryRun,s.privateRun,
              s.open3,s.unoccupied,s.sightMedian,s.naturalDensity,s.natureGap,s.clear4,s.sameSoil,
              s.band,s.arrivalGap,s.markers,s.powered
              FROM layers l JOIN spans p USING(ref) JOIN samples s USING(ref)''')
    db.execute('''CREATE VIEW services AS SELECT l.ref,count(q.h) placed,
               sum(CASE WHEN q.script IS NOT NULL THEN 1 ELSE 0 END) bound,
               sum(coalesce(json_extract(tags,'$.barter'),0)>0) barterHint,
               sum(coalesce(json_extract(tags,'$.heal'),0)>0) healHint,
               sum(coalesce(json_extract(tags,'$.hour'),0)>0 AND
                  (coalesce(json_extract(tags,'$.walk'),0)+coalesce(json_extract(tags,'$.walkToTile'),0)
                  +coalesce(json_extract(tags,'$.walkToObject'),0))>0) shiftHint
               FROM layers l LEFT JOIN script_sites q ON q.ref=l.ref AND q.kind=1 AND q.hidden=0
               GROUP BY l.ref''')


def verify(db):
    def one(sql):
        return db.execute(sql).fetchone()[0]
    check(one('PRAGMA integrity_check')=='ok','database integrity')
    expected=dict(files=155,layers=221,unique_bases=132,samples=221,verticals=157,routes=884)
    for key,count in expected.items():
        check(one('SELECT count(*) FROM '+key)==count,'unexpected '+key)
    check(one('SELECT count(*) FROM files WHERE surveyLevels!=levels')==1,'survey mismatch')
    check(one('SELECT count(*) FROM layers WHERE family IN (SELECT family FROM layers GROUP BY family HAVING count(distinct split)>1)')==0,'family leak')
    check(one("SELECT count(*) FROM layers WHERE split!='reserve' AND area IN ('Modoc','New Reno','Redding')")==0,'holdouts')
    check(one('SELECT count(*) FROM faces WHERE art=""')==0,'missing item art')
    check(one('SELECT count(*) FROM scripts WHERE procedures IS NULL')==0,'unparsed script')
    check(one('SELECT sum(objects) FROM layers')==300462,'unmatched object(s)')
    check(one('SELECT count(*) FROM bands WHERE cells!=json_array_length(run)')==0,'exit count')
    check(one('SELECT count(*) FROM routes WHERE steps IS NOT NULL AND steps+1!=json_array_length(run)')==0,'route length')
    check(one("SELECT count(*) FROM districts WHERE core=0 AND naturalDensity IS NOT NULL")==0,'empty core')
    check(one("SELECT sum(enabled) FROM light WHERE pid BETWEEN 33554723 AND 33554729")==0,'lit street silhouette')
    print(serial({k:one('SELECT count(*) FROM '+k) for k in (*expected,'rooms','faces','doors',
                'bands','scripts','attached','operator_candidates','distribution')}))


def inputs(args):
    return Corpus(args.dat,args.ce,args.env,args.sites)


def do_index(args):
    # Refuse to overwrite outputs or create private extracts under the tool tree.
    site=args.db.resolve()
    check(not site.exists() and Path(__file__).resolve().parents[3] not in site.parents,
          'choose a new private database outside Git')
    a=inputs(args)
    fd,tmp=tempfile.mkstemp(dir=site.parent,prefix='.atlas-')
    os.close(fd)
    try:
        db=sqlite3.connect(tmp)
        try:
            with db:
                a.index(db)
                db.execute('CREATE TABLE sources(master, ce, mapsTxt, scriptList, overrideMatches)')
                db.execute('INSERT INTO sources VALUES(?,?,?,?,?)',
                           (MASTER,CE,a.maps_hash,a.scripts_hash,int(a.maps_override)))
                measure(db,a)
                summarize(db)
                verify(db)
        finally:
            db.close()
        os.link(tmp,site)
    finally:
        os.unlink(tmp)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cmd=cli.add_subparsers(dest='action',required=True)
    for name in ('index','find','plates','check','csv'):
        p=cmd.add_parser(name)
        p.add_argument('db',type=Path)
        if name in ('index','plates'):
            for flag in ('dat','ce','env','sites'):
                p.add_argument('--'+flag,type=Path,required=True)
        if name=='plates':
            p.add_argument('output',type=Path)
        if name in ('find','csv'):
            p.add_argument('table',choices=['districts','services','distribution','plots','doors','faces',
                           'rooms','lookup','verticals','bands','scripts','script_sites','routes','light','layers'])
        if name=='find':
            p.add_argument('text')
            p.add_argument('--limit',type=int,default=20)
    args=cli.parse_args()
    if args.action=='index':
        return do_index(args)
    with sqlite3.connect(args.db.resolve().as_uri()+'?mode=ro',uri=True) as db:
        if args.action=='check':
            verify(db)
        elif args.action=='plates':
            from plates import draw
            check(Path(__file__).resolve().parents[3] not in args.output.resolve().parents,'private plates only')
            draw(db,inputs(args),args.ce,args.output)
        else:
            # Accept only fixed views. No user SQL.
            db.row_factory=sqlite3.Row
            rows=db.execute('SELECT * FROM '+args.table)
            if args.action=='csv':
                writer=csv.writer(sys.stdout)
                writer.writerow([k[0] for k in rows.description])
                writer.writerows(rows)
            else:
                n=0
                for item in rows:
                    if n>=args.limit:
                        break
                    if any(args.text.casefold() in str(v).casefold() for v in item):
                        print(serial(dict(item)))
                        n+=1


if __name__=='__main__':
    main()
