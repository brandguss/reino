import sys, random, numpy as np
sys.path.insert(0,'/home/claude/conv'); from conv import *

SINTODO=[r'weapon',r'shield',r'helmet',r'sheath',r'quiver',r'back',r'cape',r'ammo',r'projectile',r'armpad',r'shoulderpad',r'root']
# rol -> (actor, quitar)
def roles(c,civil,lanza,espada,arco,elite,heroe,sanador,merc,explora,jinete,monta,mujer):
    R={'aldeano0':(c+civil,SINTODO),'aldeano1':(c+civil,SINTODO),'aldeano2':(c+civil,SINTODO),'aldeana0':(c+mujer,[r'basket']),'aldeana1':(c+mujer,[r'basket']),
       'milicia':(c+lanza,()),'espada':(c+espada,()),'arquero':(c+arco,()),'elite':(c+elite,()),'lider':(c+heroe,()),
       'consejero':(c+sanador,()),'mercader':(c+merc,[r'cart',r'trader']),'explorador':(c+explora,()),'jinete':(c+jinete,()),'caballo':(c+monta,[r'units/'])}
    return R
CULTURAS={
 'castellana':roles('units/caro/','infantry_spearman_a.xml','infantry_spearman_b.xml','infantry_swordsman_e.xml','infantry_archer_b.xml','champion_infantry.xml','hero_infantry_swordsman_charlemagne.xml','healer.xml','trader_r.xml','infantry_javelinist_a.xml','cavalry_spearman_b_r.xml','cavalry_spearman_b_m.xml','female_citizen.xml'),
 'nordica':roles('units/norse/','infantry_spearman_a.xml','infantry_spearman_b.xml','infantry_swordsman_e.xml','infantry_archer_b.xml','champion_huscarl.xml','ivar_the_boneless.xml','forger.xml','trader_r.xml','infantry_archer_a.xml','cavalry_spearman_b_r.xml','cavalry_spearman_b_m.xml','female_citizen.xml'),
 'andalusi':roles('units/umayyads/','infantry_clubman_a.xml','infantry_spearman_b.xml','infantry_swordsman_e.xml','infantry_archer_b.xml','infantry_swordsman_c.xml','infantry_swordsman_e.xml','healer.xml','trader_r.xml','infantry_archer_a.xml','cavalry_spearman_b_r.xml','cavalry_spearman_b_m.xml','female_citizen.xml'),
 'oriental':roles('units/han/','infantry_spearman_a.xml','infantry_spearman_b.xml','infantry_swordsman_e.xml','infantry_archer_b.xml','infantry_halberdman_e.xml','hero_infantry_liu_bang.xml','healer.xml','trader_r.xml','infantry_archer_a.xml','cavalry_spearman_b_r.xml','cavalry_spearman_b_m.xml','female_citizen.xml'),
 'mexica':roles('units/mauryas/','infantry_spearman_a.xml','infantry_spearman_a.xml','infantry_swordsman_a.xml','infantry_archer_a.xml','infantry_maceman_c.xml','hero_infantry_swordsman_chandragupta.xml','healer.xml','trader_r.xml','infantry_archer_b.xml','cavalry_spearman_b_r.xml','cavalry_spearman_b_m.xml','female_citizen.xml'),
}
LISTA={k[len('binaries/data/mods/public/art/actors/'):] for k in LISTAS[ZAD[0]] if k.startswith('binaries/data/mods/public/art/actors/units/')}|{k[len('art/actors/'):] for k in LISTAS[MIL[0]] if k.startswith('art/actors/units/')}
for c in ('nordica',):
    for r,f in (('jinete','units/caro/cavalry_spearman_b_r.xml'),('caballo','units/caro/cavalry_spearman_b_m.xml')): CULTURAS[c][r]=(f,CULTURAS[c][r][1])
CULTURAS['mexica']['jinete']=('units/mauryas/cavalry_javelinist_b_r.xml',()); CULTURAS['mexica']['caballo']=('units/mauryas/cavalry_javelinist_b_m.xml',[r'units/'])
CULTURAS['oriental']['mercader']=('units/han/infantry_spearman_a.xml',SINTODO)
def existe(a):
    if a in LISTA: return a
    base=a.rsplit('/',1)[0]+'/'
    pref=a.rsplit('/',1)[1].split('_b')[0].split('_e')[0].replace('.xml','')
    c=sorted(x for x in LISTA if x.startswith(base+pref))
    if not c: c=sorted(x for x in LISTA if x.startswith(base+'infantry_spearman'))
    print('   (sin',a,'-> uso',c[0],')'); return c[0]

def plumas(p,rnd,grande):
    """tocado mexica: banda y abanico de plumas, pegado a la cabeza"""
    h=p.por_nombre['head']; o=p.G[h][:3,3]; frente=np.array([0,-1,0.0])
    def caja(c,dx,dy,dz,color,giro=0):
        v=np.array([[x,y,z] for x in (-dx,dx) for y in (-dy,dy) for z in (-dz,dz)])/2
        R=np.array([[np.cos(giro),0,np.sin(giro)],[0,1,0],[-np.sin(giro),0,np.cos(giro)]]); v=v@R.T+c
        caras=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]; P=[];N=[]
        for f in caras:
            for t in ((f[0],f[1],f[2]),(f[0],f[2],f[3])):
                q=v[list(t)]; n=np.cross(q[1]-q[0],q[2]-q[0]); n/=np.linalg.norm(n); P.append(q); N.append(np.tile(n,(3,1)))
        P=np.concatenate(P); e=p.entrada(h,np.linalg.inv(p.G[h]))
        si=np.zeros((len(P),4),np.int32); si[:,0]=e; sw=np.zeros((len(P),4)); sw[:,0]=1
        p.partes.append(dict(P=P,N=np.concatenate(N),T=np.full((len(P),2),0.5),si=si,sw=sw,tex=(('#',color),False),cut=False))
    def pluma(base,ang,largo,ancho,color,punta,prof):
        """pluma afilada: nervio claro, cuerpo ancho al centro y punta de otro tono"""
        d=np.array([np.sin(ang),0,np.cos(ang)]); l=np.array([np.cos(ang),0,-np.sin(ang)])
        def pto(t,w): return base+d*largo*t+l*ancho*w+np.array([0,prof+0.09*t*t,0])
        perfil=[(0,0.12),(0.25,0.65),(0.55,1.0),(0.8,0.75),(1.0,0.0)]
        def tira(i0,i1,col):
            P=[]
            for k in range(i0,i1):
                (t0,w0),(t1,w1)=perfil[k],perfil[k+1]
                for q in ((pto(t0,-w0),pto(t0,w0),pto(t1,w1)),(pto(t0,-w0),pto(t1,w1),pto(t1,-w1))): P.append(np.array(q))
            pegar(np.concatenate(P),col)
        tira(0,3,color); tira(3,4,punta)
        pegar(np.array([pto(0,-0.08)+[0,-.012,0],pto(0,0.08)+[0,-.012,0],pto(0.85,0)+[0,-.012,0]]),(225,215,170))
    def pegar(P,color):
        e=p.entrada(h,np.linalg.inv(p.G[h])); si=np.zeros((len(P),4),np.int32); si[:,0]=e; sw=np.zeros((len(P),4)); sw[:,0]=1
        p.partes.append(dict(P=P,N=np.tile(frente,(len(P),1)),T=np.full((len(P),2),0.5),si=si,sw=sw,tex=(('#',color),False),cut=False))
    base=o+np.array([0,0.1,0.42])
    n=11 if grande else 7; largo=1.0 if grande else 0.62
    for k in range(n):                              # corona exterior de quetzal
        a=(k-(n-1)/2)*(0.19 if grande else 0.2); pluma(base,a,largo*(1-abs(a)*0.16),0.085,(22,105,72) if k%2 else (34,128,96),(70,160,130),0.03)
    for k in range(n-2):                            # capa corta interior
        a=(k-(n-3)/2)*(0.21 if grande else 0.24); pluma(base,a,largo*0.55,0.075,(150,42,32) if k%2 else (24,92,140),(222,170,60),-0.04)
    caja(o+np.array([0,-0.02,0.36]),0.46,0.46,0.085,(196,150,52))
    for x in (-0.16,0,0.16): caja(o+np.array([x,-0.25,0.36]),0.055,0.02,0.055,(40,140,130))

ANIMS={}
def a(set_,**k):
    for n,r in k.items(): ANIMS[set_+'.'+n]=r
B='biped/'; I=B+'infantry/'
a('civ',Idle=B+'citizen/idle_relax_m.dae',Walk=B+'citizen/walk_relax_m.dae',Run=B+'citizen/run.dae',Atk=I+'swordsman/attack_melee_shield_02.dae',Atk2=I+'swordsman/attack_melee_shield_01.dae',Build=B+'citizen/build.dae',Farm=B+'gatherer/farming.dae',Cheer=I+'promotion.dae',Death=I+'death_a.dae')
a('civf',Idle=B+'citizen/idle_relax_f.dae',Walk=B+'citizen/walk_relax_f.dae',Run=B+'citizen/run.dae',Build=B+'citizen/build.dae',Farm=B+'gatherer/farming.dae',Death=I+'death_b.dae')
a('sword',Idle=I+'swordsman/idle_relax_shield_01.dae',Walk=I+'swordsman/walk_relax_shield.dae',Run=I+'swordsman/run_relax_shield.dae',Atk=I+'swordsman/attack_melee_shield_01.dae',Atk2=I+'swordsman/attack_melee_shield_03.dae')
a('spear',Idle=I+'spearman/idle_relax_shield_01.dae',Walk=I+'spearman/walk_relax_shield.dae',Run=I+'spearman/run_relax_shield.dae',Atk=I+'swordsman/attack_melee_shield_05.dae',Atk2=I+'spearman/attack_melee_01.dae')
a('bow',Idle=I+'archer/idle_relax_01.dae',Walk=I+'archer/jog_relax.dae',Run=I+'archer/run_ready.dae',Shoot=I+'archer/attack_ranged.dae')
R=B+'rider/cavalry/generic/'
a('rider',Idle=R+'idle_relax_01.dae',Walk=R+'trot_relax.dae',Run=R+'gallop_ready.dae',Atk=R+'attack_melee_01.dae',Atk2=R+'attack_melee_02.dae',Death=R+'death_01.dae')
Q='quadraped/'
a('horse',Idle=Q+'horse_idle_01.dae',Walk=Q+'horse_trot.dae',Run=Q+'horse_gallop.dae',Death=Q+'horse_death_01.dae')
CLASE={'aldeano0':'civ','aldeano1':'civ','aldeano2':'civ','aldeana0':'civf','aldeana1':'civf','milicia':'spear','espada':'sword','arquero':'bow','elite':'sword','lider':'sword','consejero':'civ','mercader':'civ','explorador':'bow','jinete':'rider','caballo':'horse'}

def hacer(cult,rol):
    actorf,quitar=CULTURAS[cult][rol]; actorf=existe(actorf)
    semilla={'aldeano1':11,'aldeano2':23,'aldeana1':7}.get(rol,3); rnd=random.Random(cult+rol+str(semilla))
    av=actor(actorf,rnd,quitar)
    d=Dae('art/meshes/'+av['mesh']); p=Personaje(); p.esqueleto(d)
    cut='player' not in av['mat'] and 'trans' in av['mat']
    p.agregar(d,(av['tex'],'player' in av['mat']),cut)
    for ap,r in av['props'].items():
        if r.startswith('units/') or 'rein' in r: continue
        if cult=='mexica' and re.search(r'helmet',ap+r): continue
        p.prop(r,ap,rnd)
    if cult=='mexica' and rol=='elite':
        p.prop(actor(CULTURAS[cult]['espada'][0],rnd)['props']['head'],'head',rnd)
    if cult=='mexica' and rol!='caballo' and 'head' in p.por_nombre and not rol.startswith('aldeana'): plumas(p,rnd,rol in ('lider','elite','jinete'))
    extra=dict(clase=CLASE[rol])
    if rol=='caballo':
        k=p.punto('rider'); t,q,e=descomponer(p.G[k]); extra['silla']=k
    info=exportar(p,f'{cult}_{rol}',extra); return info

if __name__=='__main__':
    solo=sys.argv[1:]
    for c in CULTURAS:
        for r in CULTURAS[c]:
            if solo and f'{c}_{r}' not in solo and c not in solo: continue
            try: print(c,r,hacer(c,r),flush=True)
            except Exception as ex:
                import traceback; print('FALLA',c,r,repr(ex),traceback.format_exc().splitlines()[-3],flush=True)
    if not solo or 'anims' in solo: print('anims',guardar_anims(ANIMS))
    open('/home/claude/conv/fuentes.txt','a').write('\n'.join(sorted(FUENTES))+'\n')
