# Convierte unidades de 0 A.D. / Millennium A.D. (COLLADA + XML) al formato ligero de Reino.
import subprocess, os, re, json, struct, io, random, functools, sys
import xml.etree.ElementTree as ET, numpy as np
from PIL import Image
ZAD=('/home/claude/ext/zad','binaries/data/mods/public/'); MIL=('/home/claude/ext/mil','')
CACHE='/home/claude/conv/cache'; OUT='/home/claude/reino-repo/3d/assets/p'
os.makedirs(CACHE,exist_ok=True); os.makedirs(OUT,exist_ok=True)
LISTAS={r:set(subprocess.run(['git','-C',r,'ls-tree','-r','--name-only','HEAD'],capture_output=True,text=True).stdout.split()) for r,_ in (ZAD,MIL)}
FUENTES=set()
@functools.lru_cache(maxsize=None)
def leer(ruta):
    for repo,pre in (MIL,ZAD):
        p=pre+ruta
        if p in LISTAS[repo]:
            c=os.path.join(CACHE,os.path.basename(repo)+'__'+p.replace('/','~'))
            if not os.path.exists(c):
                d=subprocess.run(['git','-C',repo,'show','HEAD:'+p],capture_output=True).stdout
                open(c,'wb').write(d)
            FUENTES.add(('millenniumad' if repo==MIL[0] else '0ad')+': '+ruta)
            return open(c,'rb').read()
    return None
def xml(ruta):
    d=leer(ruta)
    if d is None: return None
    s=d.decode('utf-8','replace'); s=re.sub(r'\sxmlns="[^"]+"','',s,count=1)
    return ET.fromstring(s.encode())

# ---------- COLLADA ----------
def nums(t,tipo=float): return np.array(t.split(),dtype=tipo)
class Dae:
    def __init__(s,ruta):
        r=xml(ruta); assert r is not None, ruta; s.r=r
        s.up=(r.findtext('asset/up_axis') or 'Y_UP').strip()
        u=r.find('asset/unit'); s.unit=float(u.get('meter',1)) if u is not None else 1.0
        s.ids={e.get('id'):e for e in r.iter() if e.get('id')}
        s.nodos=[]   # (nombre, sid, id, padre, matriz local, elemento)
        vs=r.find('library_visual_scenes/visual_scene')
        def rec(n,padre):
            M=np.eye(4)
            for h in n:
                if h.tag=='matrix': M=M@nums(h.text).reshape(4,4)
                elif h.tag=='translate': T=np.eye(4); T[:3,3]=nums(h.text); M=M@T
                elif h.tag=='scale': M=M@np.diag([*nums(h.text),1])
                elif h.tag=='rotate':
                    x,y,z,a=nums(h.text); a=np.radians(a); v=np.array([x,y,z]); v=v/(np.linalg.norm(v) or 1)
                    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); R=np.eye(4); R[:3,:3]=np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K; M=M@R
            k=len(s.nodos); s.nodos.append((n.get('name') or n.get('id'), n.get('sid'), n.get('id'), padre, M, n))
            for h in n.findall('node'): rec(h,k)
        for n in vs.findall('node'): rec(n,-1)
        s.G=[]
        for nom,sid,i,p,M,e in s.nodos: s.G.append(M if p<0 else s.G[p]@M)
    def fuente(s,ref):
        src=s.ids[ref[1:]]
        arr=src.find('float_array'); acc=src.find('technique_common/accessor')
        st=int(acc.get('stride',1))
        if arr is None: return src.find('Name_array').text.split() if src.find('Name_array') is not None else src.find('IDREF_array').text.split()
        return nums(arr.text).reshape(-1,st)
    def malla(s,geo):
        """devuelve pos, normal, uv (por vértice expandido) e índice del vértice original"""
        m=geo.find('mesh'); P=[];N=[];T=[];V=[]
        for prim in list(m):
            if prim.tag not in ('triangles','polylist','polygons'): continue
            ins=prim.findall('input'); paso=max(int(i.get('offset')) for i in ins)+1
            datos={}
            for i in ins:
                sem=i.get('semantic'); off=int(i.get('offset')); src=i.get('source')
                if sem=='VERTEX':
                    for j in s.ids[src[1:]].findall('input'):
                        datos[j.get('semantic')]=(off,s.fuente(j.get('source')))
                elif sem=='TEXCOORD':
                    st=int(i.get('set',0))
                    if 'TEXCOORD' not in datos or st<datos['_set']: datos['TEXCOORD']=(off,s.fuente(src)); datos['_set']=st
                else: datos[sem]=(off,s.fuente(src))
            if prim.tag=='polygons':
                polys=[nums(p.text,int).reshape(-1,paso) for p in prim.findall('p')]
            else:
                p=prim.find('p')
                if p is None or not p.text: continue
                p=nums(p.text,int).reshape(-1,paso)
                vc=prim.find('vcount'); vc=nums(vc.text,int) if vc is not None else np.full(len(p)//3,3)
                polys=[]; k=0
                for c in vc: polys.append(p[k:k+c]); k+=c
            for pl in polys:
                for a in range(1,len(pl)-1):
                    tri=pl[[0,a,a+1]]
                    op,pos=datos['POSITION']; P.append(pos[tri[:,op],:3]); V.append(tri[:,op])
                    if 'NORMAL' in datos: on,nn=datos['NORMAL']; N.append(nn[tri[:,on],:3])
                    else: f=np.cross(P[-1][1]-P[-1][0],P[-1][2]-P[-1][0]); f=f/(np.linalg.norm(f) or 1); N.append(np.tile(f,(3,1)))
                    if 'TEXCOORD' in datos: ot,tt=datos['TEXCOORD']; T.append(tt[tri[:,ot],:2])
                    else: T.append(np.zeros((3,2)))
        if not P: return None
        return np.concatenate(P),np.concatenate(N),np.concatenate(T),np.concatenate(V)
    def piel(s,ctrl):
        sk=ctrl.find('skin'); geo=s.ids[sk.get('source')[1:]]
        bsm=sk.findtext('bind_shape_matrix'); B=nums(bsm).reshape(4,4) if bsm else np.eye(4)
        j={i.get('semantic'):s.fuente(i.get('source')) for i in sk.find('joints').findall('input')}
        nombres=j['JOINT']; ibm=np.array(j['INV_BIND_MATRIX']).reshape(-1,4,4)
        vw=sk.find('vertex_weights'); ins={i.get('semantic'):(int(i.get('offset')),i.get('source')) for i in vw.findall('input')}
        pesos=s.fuente(ins['WEIGHT'][1]).reshape(-1); vc=nums(vw.findtext('vcount'),int); v=nums(vw.findtext('v'),int); paso=len(ins)
        por=[]; k=0
        for c in vc:
            l=[(v[k+i*paso+ins['JOINT'][0]], pesos[v[k+i*paso+ins['WEIGHT'][0]]]) for i in range(c)]; k+=c*paso
            l=sorted([x for x in l if x[0]>=0], key=lambda x:-x[1])[:4]
            t=sum(w for _,w in l) or 1
            por.append([(a,w/t) for a,w in l])
        return geo,B,nombres,ibm,por

# ---------- actores ----------
def variante(v):
    """une una <variant> con el archivo que referencia"""
    elems=[v]
    f=v.get('file')
    if f:
        base=xml('art/variants/'+f)
        if base is not None: elems=variante(base)+[v]
    return elems
def actor(ruta, rnd, quitar=()):
    r=xml('art/actors/'+ruta); assert r is not None, ruta
    if r.tag=='qualitylevels':
        inner=r.find('actor')
        if inner is None:
            r=xml('art/actors/'+r.findall('inline')[0].get('file') if r.find('inline') is not None else 'art/actors/'+ruta)
        else: r=inner
    res={'mesh':None,'tex':None,'props':{},'mat':(r.findtext('material') or '').strip()}
    for g in r.findall('group'):
        cand=[]
        for v in g.findall('variant'):
            partes=variante(v)
            util=any(p.find('mesh') is not None or p.find('textures') is not None or p.find('props') is not None for p in partes)
            nombre=(v.get('name') or '').lower()
            if re.match(r'(idle|walk|run|death|attack|gather|carry|build|approach|corpse|decay|promotion|.*gather)',nombre): continue
            if v.get('frequency')=='0' : continue
            if (v.get('file') or '').startswith(('biped/','quadraped/base','rider/')) and nombre not in ('base',): 
                if v.find('mesh') is None and v.find('textures') is None and v.find('props') is None: continue
            if util: cand.append(partes)
        if not cand: continue
        partes=rnd.choice(cand)
        cafes=[c for c in cand if any((x.get('name') or '')=='brown' for x in c)]
        if cafes: partes=cafes[0]
        for p in partes:
            if p.findtext('mesh'): res['mesh']=p.findtext('mesh').strip()
            for t in p.findall('textures/texture'):
                if t.get('name')=='baseTex': res['tex']=t.get('file')
            for pr in p.findall('props/prop'):
                ap=pr.get('attachpoint')
                if pr.get('actor'): res['props'][ap]=pr.get('actor')
                else: res['props'].pop(ap,None)
    for q in quitar:
        for ap in list(res['props']):
            if re.search(q, ap+' '+res['props'][ap]): del res['props'][ap]
    return res

# ---------- ensamblado ----------
Z_DE_Y=np.array([[1,0,0,0],[0,0,-1,0],[0,1,0,0],[0,0,0,1.0]])
class Personaje:
    def __init__(s): s.partes=[]; s.entradas=[]; s.claves={}; s.huesos=None
    def entrada(s,hueso,ibm):
        k=(hueso,tuple(np.round(ibm,4).ravel()))
        if k not in s.claves: s.claves[k]=len(s.entradas); s.entradas.append((hueso,ibm))
        return s.claves[k]
    def esqueleto(s,d):
        s.huesos=[(n,p,M) for n,sid,i,p,M,e in d.nodos]; s.G=d.G
        s.por_nombre={}
        for k,(n,p,M) in enumerate(s.huesos): s.por_nombre.setdefault(n,k)
        for k,(n,sid,*_) in enumerate(d.nodos):
            if sid: s.por_nombre.setdefault(sid,k)
    def punto(s,ap):
        for n in ('prop-'+ap,'prop_'+ap,ap):
            if n in s.por_nombre: return s.por_nombre[n]
    def agregar(s,d,tex,cut,attach=None,M=None):
        """attach: índice del hueso al que va pegada una pieza rígida; M: transformación dentro de la pieza"""
        conv=Z_DE_Y if d.up=='Y_UP' else np.eye(4)
        for k,(nom,sid,i,p,Ml,e) in enumerate(d.nodos):
            for ic in e.findall('instance_controller'):
                geo,B,nombres,ibm,por=d.piel(d.ids[ic.get('url')[1:]])
                m=d.malla(geo)
                if m is None: continue
                P,N,T,V=m
                P=(np.c_[P,np.ones(len(P))]@B.T)[:,:3]; N=N@B[:3,:3].T
                if attach is not None and sum(n in s.por_nombre for n in nombres) < len(nombres)*0.5:
                    # pieza con esqueleto propio (arco): va rígida en la mano, en su pose de reposo
                    G=s.G[attach]@(M if M is not None else np.eye(4))@conv
                    P=(np.c_[P,np.ones(len(P))]@G.T)[:,:3]; N=N@np.linalg.inv(G[:3,:3])
                    si=np.zeros((len(P),4),np.int32); si[:,0]=s.entrada(attach,np.linalg.inv(s.G[attach])); sw=np.zeros((len(P),4)); sw[:,0]=1
                    s.partes.append(dict(P=P,N=N,T=T,si=si,sw=sw,tex=tex,cut=cut)); continue
                ent=[]
                for jn,n in enumerate(nombres):
                    h=s.por_nombre.get(n)
                    if h is None: h=s.por_nombre.get(re.sub(r'^.*?_(?=[a-z])','',n),0)
                    ent.append(s.entrada(h,ibm[jn]))
                si=np.zeros((len(P),4),np.int32); sw=np.zeros((len(P),4))
                for a,v in enumerate(V):
                    for c,(j,w) in enumerate(por[v]): si[a,c]=ent[j]; sw[a,c]=w
                s.partes.append(dict(P=P,N=N,T=T,si=si,sw=sw,tex=tex,cut=cut))
            for ig in e.findall('instance_geometry'):
                if attach is None and M is None: continue
                m=d.malla(d.ids[ig.get('url')[1:]])
                if m is None: continue
                P,N,T,V=m
                W=(M if M is not None else np.eye(4))@conv@d.G[k]
                G=s.G[attach]@W
                P=(np.c_[P,np.ones(len(P))]@G.T)[:,:3]; N=N@np.linalg.inv(G[:3,:3])
                e_=s.entrada(attach,np.linalg.inv(s.G[attach]))
                si=np.zeros((len(P),4),np.int32); si[:,0]=e_; sw=np.zeros((len(P),4)); sw[:,0]=1
                s.partes.append(dict(P=P,N=N,T=T,si=si,sw=sw,tex=tex,cut=cut))
    def prop(s,ruta,ap,rnd,attach=None,M=None,nivel=0):
        a=actor(ruta,rnd)
        if not a['mesh']: return
        d=Dae('art/meshes/'+a['mesh']); cut='player' not in a['mat'] and 'trans' in a['mat']
        if attach is None:
            attach=s.por_nombre.get('Biped',0) if ap=='root' else s.punto(ap)
            if attach is None: return
            M=np.eye(4) if ap!='root' else np.linalg.inv(s.G[attach])
        s.agregar(d,(a['tex'],'player' in a['mat']),cut,attach,M)
        if nivel<2:
            conv=Z_DE_Y if d.up=='Y_UP' else np.eye(4)
            for ap2,r2 in a['props'].items():
                for k,n in enumerate(d.nodos):
                    if n[0] in ('prop-'+ap2,'prop_'+ap2): s.prop(r2,ap2,rnd,attach,M@conv@d.G[k],nivel+1); break

def textura(nombre):
    if isinstance(nombre,tuple) and nombre[0]=='#': im=Image.new('RGBA',(16,16),nombre[1]+(255,)); return im
    d=leer('art/textures/skins/'+nombre) if nombre else None
    if d is None: return Image.new('RGBA',(16,16),(140,120,100,255))
    return Image.open(io.BytesIO(d)).convert('RGBA')

def atlas(p, lado=512):
    claves=[]
    for q in p.partes:
        if q['tex'] not in claves: claves.append(q['tex'])
    # la piel del cuerpo recibe el espacio grande
    peso={k:sum(len(q['P']) for q in p.partes if q['tex']==k) for k in claves}
    orden=sorted(claves,key=lambda k:-peso[k])
    celdas=[(0,0,320)]+[(320,k*192,192) for k in (0,1)]+[(k*128,320,128) for k in range(2)]+[(256,320+0,64),(256,384,64),(320,384,64),(384,384,64),(448,384,64)]+[(k*64,448,64) for k in range(8)]
    celdas=[c for c in celdas if c[1]+c[2]<=lado]
    assert len(orden)<=len(celdas), ('demasiadas texturas',len(orden))
    col=Image.new('RGB',(lado,lado),(90,80,70)); mas=Image.new('RGB',(lado,lado),(0,255,0)); sitio={}
    for k,(x,y,t) in zip(orden,celdas):
        nombre,jugador=k
        im=textura(nombre); r,g,b,a=im.resize((t-4,t-4),Image.LANCZOS).split()
        cut=any(q['cut'] for q in p.partes if q['tex']==k)
        cero=Image.new('L',a.size,0); lleno=Image.new('L',a.size,255)
        m=Image.merge('RGB',(a.point(lambda v:255-v) if jugador else cero, a if cut else lleno, cero))
        rgb=Image.merge('RGB',(r,g,b))
        for dx,dy in ((0,0),(4,4),(0,4),(4,0),(2,2)): col.paste(rgb,(x+dx,y+dy)); mas.paste(m,(x+dx,y+dy))
        sitio[k]=(x+2,y+2,t-4)
    return col,mas,sitio

def exportar(p,nombre,extra):
    col,mas,sitio=atlas(p)
    P=np.concatenate([q['P'] for q in p.partes]); N=np.concatenate([q['N'] for q in p.partes])
    UV=[]
    for q in p.partes:
        x,y,t=sitio[q['tex']]; T=q['T'].reshape(-1,3,2).copy()
        T-=np.floor(T.min(axis=1,keepdims=True)+1e-4)
        T=np.clip(T,0,1).reshape(-1,2)
        UV.append(np.c_[(x+T[:,0]*t)/512, (y+(1-T[:,1])*t)/512])
    UV=np.concatenate(UV); si=np.concatenate([q['si'] for q in p.partes]); sw=np.concatenate([q['sw'] for q in p.partes])
    N=N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6)
    # vértices repetidos fuera
    V=np.c_[np.round(P,4),np.round(N,2),np.round(UV,4),si,np.round(sw,3)]
    U,idx=np.unique(V,axis=0,return_inverse=True)
    assert len(U)<65536
    pos=U[:,0:3].astype('<f4'); nor=np.clip(U[:,3:6]*127,-127,127).astype('i1'); uv=(U[:,6:8]*65535).astype('<u2'); ji=U[:,8:12].astype('<u2'); jw=np.round(U[:,12:16]*255).astype('u1'); ind=idx.astype('<u2').ravel()
    huesos=[]
    for n,par,M in p.huesos:
        t,qt,esc=descomponer(M); huesos.append([n,par,r4(t),r4(qt),r4(esc)])
    ent=[[h, r4(m.ravel(),5)] for h,m in p.entradas]
    blobs=[pos.tobytes(),nor.tobytes(),uv.tobytes(),ji.tobytes(),jw.tobytes(),ind.tobytes()]
    cab=dict(nv=len(U),ni=len(ind),huesos=huesos,entradas=ent,**extra)
    j=json.dumps(cab,separators=(',',':')).encode(); j+=b' '*((-len(j))%4)
    cuerpo=b''.join(b+b'\0'*((-len(b))%4) for b in blobs)
    open(f'{OUT}/{nombre}.bin','wb').write(struct.pack('<I',len(j))+j+cuerpo)
    col.save(f'{OUT}/{nombre}.jpg',quality=88); mas.resize((256,256),Image.BILINEAR).save(f'{OUT}/{nombre}_m.jpg',quality=85)
    return len(U), len(ind)//3, float(P[:,2].max())
def r4(a,n=4): return [round(float(x),n) for x in a]
def descomponer(M):
    t=M[:3,3]; A=M[:3,:3]; esc=np.linalg.norm(A,axis=0); R=A/np.where(esc==0,1,esc)
    if np.linalg.det(R)<0: esc=esc*[-1,1,1]; R=R*[-1,1,1]
    tr=np.trace(R)
    if tr>0: S=np.sqrt(tr+1)*2; q=[(R[2,1]-R[1,2])/S,(R[0,2]-R[2,0])/S,(R[1,0]-R[0,1])/S,S/4]
    else:
        i=int(np.argmax(np.diag(R))); j,k=(i+1)%3,(i+2)%3; S=np.sqrt(max(1+R[i,i]-R[j,j]-R[k,k],1e-9))*2
        q=[0,0,0,(R[k,j]-R[j,k])/S]; q[i]=S/4; q[j]=(R[j,i]+R[i,j])/S; q[k]=(R[k,i]+R[i,k])/S
    q=np.array(q); return t, q/np.linalg.norm(q), esc

# ---------- animaciones ----------
def animacion(ruta, fps=12):
    d=Dae('art/animation/'+ruta)
    porid={i:(n) for n,sid,i,p,M,e in d.nodos if i}
    canales={}
    la=d.r.find('library_animations')
    for an in la.iter('animation'):
        for ch in an.findall('channel'):
            destino=ch.get('target').split('/')[0]
            samp={i.get('semantic'):i.get('source') for i in d.ids[ch.get('source')[1:]].findall('input')}
            t=d.fuente(samp['INPUT']).ravel(); out=d.fuente(samp['OUTPUT'])
            if out.size!=len(t)*16: continue
            canales[porid.get(destino,destino)]=(t,out.reshape(-1,4,4))
    t0=min(c[0][0] for c in canales.values()); t1=max(c[0][-1] for c in canales.values()); dur=max(t1-t0,1/fps)
    n=max(2,int(round(dur*fps))+1); ts=np.linspace(t0,t1,n)
    pistas={}
    for nom,(t,m) in canales.items():
        Q=[];T=[]; ant=None
        for x in ts:
            k=int(np.argmin(np.abs(t-x))); tr,q,_=descomponer(m[k])
            if ant is not None and np.dot(q,ant)<0: q=-q
            ant=q; Q.append(q); T.append(tr)
        pistas[nom]=(np.array(Q),np.array(T))
    return float(dur),n,pistas
def guardar_anims(rutas):
    cab={}; cuerpo=b''
    for clave,ruta in rutas.items():
        dur,n,pistas=animacion(ruta); h={}
        for nom,(Q,T) in pistas.items():
            qi=len(cuerpo); cuerpo+=np.round(Q*32767).astype('<i2').tobytes()
            if np.ptp(T,axis=0).max()>1e-3:
                cuerpo+=b'\0'*((-len(cuerpo))%4); ti=len(cuerpo); cuerpo+=T.astype('<f4').tobytes(); h[nom]=[qi,ti]
            else: h[nom]=[qi,None,r4(T[0])]
        cab[clave]=dict(d=round(dur,3),n=n,h=h)
    j=json.dumps(cab,separators=(',',':')).encode(); j+=b' '*((-len(j))%4)
    open(f'{OUT}/anims.bin','wb').write(struct.pack('<I',len(j))+j+cuerpo)
    return len(j)+len(cuerpo)
