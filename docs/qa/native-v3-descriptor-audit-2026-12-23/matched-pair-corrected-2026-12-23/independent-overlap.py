"""Independent BrowserQA overlap recomputation. Read-only; no browser/network."""
import json, math, sys
from pathlib import Path

def clip(a,b,lo,hi):
    x,y=max(a,lo),min(b,hi)
    return (x,y) if y>x else None

def stats(i):
    i=sorted(x for x in i if x is not None)
    widths=sorted(b-a for a,b in i)
    # Sweep endpoint events (independent from harness sorted-merge implementation).
    events={}
    for a,b in i:events[a]=events.get(a,0)+1;events[b]=events.get(b,0)-1
    level,union,last=0,0,None
    for point,delta in sorted(events.items()):
        if level>0:union+=point-last
        level+=delta;last=point
    assert level==0
    return {'count':len(i),'sumMs':sum(widths),'unionMs':union,'maxMs':max(widths,default=0),'p95Ms':widths[math.floor((len(widths)-1)*.95)] if widths else 0,'above250':sum(x>250 for x in widths)}

def recompute(path):
    r=json.loads(Path(path).read_text(encoding='utf-8-sig'))
    assert r['status']=='ARM_PASS'
    [s]=[x for x in r['stages'] if x['name']=='cold-native'];tr=s['trace'];a=tr['nativeAttach']['events'];e=tr['events']
    [full]=[x for x in a if x['kind']=='resource-observed' and x.get('xhr') is True and x.get('bytes')==22511836 and x.get('status')==200]
    steady=[x for x in a if x['kind']=='steady-event'][-1]
    assert steady['steady'] is True and steady['instance']==full['instance']
    lo,hi=full['end'],steady['eventAt'];assert hi>lo
    tasks=stats(clip(x['at'],x['at']+x['duration'],lo,hi) for x in e if x['kind']=='longtask')
    raf=stats(clip(x['t']-x['dt'],x['t'],lo,hi) for x in tr['frameIntervals'])
    result={'responseEndMs':lo,'trueSteadyMs':hi,'windowMs':hi-lo,'longTasks':tasks,'raf':raf,'rafCoverage':raf['unionMs']/(hi-lo)}
    assert result['rafCoverage']>=.95
    def equal(x,y):
        if isinstance(x,dict):return set(x)==set(y) and all(equal(v,y[k]) for k,v in x.items())
        return math.isclose(x,y,rel_tol=1e-12,abs_tol=1e-7)
    assert equal(result,r['metrics']['primary']), 'Independent metric mismatch'
    return result

if len(sys.argv)==1:
    a=stats([clip(80,150,100,200),clip(150,210,100,200)]);assert a=={'count':2,'sumMs':100,'unionMs':100,'maxMs':50,'p95Ms':50,'above250':0}
    b=stats([(100,175),(125,200)]);assert b['unionMs']==100 and b['sumMs']==150
    print('Independent sweep overlap fixtures PASS')
else:
    print(json.dumps({p:recompute(p) for p in sys.argv[1:]},indent=2))
