# Nxjerr muret e një banese nga PDF dhe krijon: tekstura e dyshemesë (webp) + muret (JSON, metra).
import pymupdf, re, cv2, numpy as np, json, sys
from PIL import Image
import os
U=os.environ.get('PLANS_DIR','./plans-pdf/')
F={1:'dc4184ee-2._Objekti_1-_Kati_Karakteristik_me_ndryshime.pdf',2:'940398f3-Objekti_2_-_Kati_karakteristik_me_ndryshime.pdf',3:'49d6d7ba-01.Objekti_3-_Kati_Karaktristik.pdf',4:'497e1ba2-01.Objekti_4_-_Kati_karakteristik.pdf'}
b,code,area=int(sys.argv[1]),sys.argv[2],float(sys.argv[3])
OUT='public/plans/3d'
p=pymupdf.open(U+F[b])[0]; z0=2600/p.rect.width
src=open('src/data/geometry.ts').read()
blk=re.search(rf'  {b}: \{{(.*?)\n  \}}',src,re.S).group(1)
poly=np.array([[int(v) for v in q.split(',')] for q in re.search(rf'{code}: "([^"]+)"',blk).group(1).split()],float)/z0
# metra për pt, nga sipërfaqja e deklaruar
pa=cv2.contourArea(poly.astype(np.float32)); mpp=(area/pa)**0.5
S=8; pad=4
x0,y0=poly.min(0)-pad; x1,y1=poly.max(0)+pad
W,H=int((x1-x0)*S),int((y1-y0)*S)
P=lambda pt:[(pt.x-x0)*S,(pt.y-y0)*S]
lines=np.zeros((H,W),np.uint8); fills=np.zeros((H,W),np.uint8)
R=pymupdf.Rect(x0,y0,x1,y1)
for d in p.get_drawings():
  if not d['rect'].intersects(R): continue
  col=d.get('color'); fill=d.get('fill'); w=d.get('width') or 0
  isfill=d['type']=='f' and fill and fill[0]<0.9
  isline=col and (abs(col[0]-0.24)<0.01 and w<0.1 or abs(col[0]-0.22)<0.01)
  if not (isfill or isline): continue
  for it in d['items']:
    if it[0]=='l': seg=[it[1],it[2]]
    elif it[0]=='re': r=it[1]; seg=[r.tl,r.tr,r.br,r.bl,r.tl]
    elif it[0]=='qu': q=it[1]; seg=[q.ul,q.ur,q.lr,q.ll,q.ul]
    elif it[0]=='c': seg=[it[1],it[2],it[3],it[4]]
    else: continue
    a=np.array([P(s) for s in seg],np.int32)
    if isfill: cv2.fillPoly(fills,[a],255)
    else: cv2.polylines(lines,[a],False,255,1)
dens=cv2.boxFilter((lines>0).astype(np.float32),-1,(31,31))
wall=((dens>0.04)*255).astype(np.uint8)
wall=cv2.morphologyEx(wall,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_RECT,(21,21)))
wall=cv2.bitwise_or(wall,fills)
# vetëm brenda banesës (+ pak jashtë për muret perimetrale)
um=np.zeros((H,W),np.uint8); cv2.fillPoly(um,[((poly-[x0,y0])*S).astype(np.int32)],255)
um_d=cv2.dilate(um,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(41,41)))
wall=cv2.bitwise_and(wall,um_d)
wall=cv2.morphologyEx(wall,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_RECT,(7,7)))
cs,hier=cv2.findContours(wall,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_SIMPLE)
toM=lambda c:[[round(float(x)/S*mpp,3),round(float(y)/S*mpp,3)] for x,y in c.reshape(-1,2)]
shapes=[]
for i,c in enumerate(cs):
  if hier[0][i][3]!=-1: continue
  if cv2.contourArea(c)<150: continue
  c=cv2.approxPolyDP(c,2.5,True)
  holes=[]
  j=hier[0][i][2]
  while j!=-1:
    h=cv2.approxPolyDP(cs[j],2.5,True)
    if cv2.contourArea(h)>100: holes.append(toM(h))
    j=hier[0][j][0]
  shapes.append({'outer':toM(c),'holes':holes})
# Hapjet në perimetër: pjesët e konturit pa mur. Deri 1,15 m = derë (e hapur), më shumë = dritare.
pxm=S/mpp  # px për metër
near=cv2.dilate(wall,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(0.35*pxm),int(0.35*pxm))))
ring=(poly-[x0,y0])*S
openings=[]
for i in range(len(ring)):
  a,b2=ring[i],ring[(i+1)%len(ring)]
  L=np.hypot(*(b2-a)); n=max(int(L/(0.05*pxm)),2)
  ts=np.linspace(0,1,n); cov=[]
  for t in ts:
    x,y=(a+(b2-a)*t).astype(int)
    cov.append(0<=y<H and 0<=x<W and near[y,x]>0)
  j=0
  while j<n:
    if cov[j]: j+=1; continue
    k=j
    while k<n and not cov[k]: k+=1
    run=(ts[k-1]-ts[j])*L/pxm
    if run>1.15:
      pa_,pb_=a+(b2-a)*ts[j],a+(b2-a)*ts[k-1]
      openings.append([[round(pa_[0]/S*mpp,3),round(pa_[1]/S*mpp,3)],[round(pb_[0]/S*mpp,3),round(pb_[1]/S*mpp,3)]])
    j=k
# tekstura e dyshemesë: planimetria me S2 px/pt, jashtë banesës e zbehur
S2=4; pix=p.get_pixmap(matrix=pymupdf.Matrix(S2,S2),clip=R,alpha=False)
tex=np.array(Image.frombytes('RGB',(pix.width,pix.height),pix.samples))
m2=cv2.resize(um,(tex.shape[1],tex.shape[0]),interpolation=cv2.INTER_NEAREST)>0
wood=np.array([222,201,168],np.float32)
lum=tex.astype(np.float32).mean(2,keepdims=True)/255.0
lines=np.clip((1-lum)*1.6,0,1)  # vijat e planimetrisë
inside=wood*(1-lines*0.75)
outside=np.array([240,236,228],np.float32)*(1-lines*0.12)
tex=np.where(m2[...,None],inside,outside).astype(np.uint8)
name=f'O{b}-{code}'
Image.fromarray(tex).save(f'{OUT}/{name}-floor.webp',quality=86)
json.dump({'w':round(W/S*mpp,3),'h':round(H/S*mpp,3),'unit':toM(cv2.approxPolyDP(((poly-[x0,y0])*S).astype(np.int32),1,True)),'walls':shapes,'windows':openings},open(f'{OUT}/{name}.json','w'))

print(name,'m/pt',round(mpp,4),'size m',round(W/S*mpp,2),round(H/S*mpp,2),'walls',len(shapes),'windows',len(openings))
