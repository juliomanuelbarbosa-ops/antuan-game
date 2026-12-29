import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
a=np.array(Image.open(sys.argv[1]).convert('RGB')).astype(int)
r,g,b=a[...,0],a[...,1],a[...,2]
m=np.minimum(r,b)-g                      # how magenta a pixel is
loose=(m>60)&(r>150)&(b>150)
lab,_=nd.label(loose)
edge=np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]])
bg=np.isin(lab,edge[edge>0])             # magenta and glow reached from the border
bg|=(m>175)&(r>215)&(b>215)              # enclosed gaps (spokes, shovel handle)
fg=nd.binary_opening(~bg,iterations=1)
lab,n=nd.label(fg)
sizes=nd.sum(fg,lab,range(1,n+1))
main=sorted(np.argsort(sizes)[::-1][:5]+1,key=lambda i:nd.find_objects((lab==i).astype(int))[0][1].start)
alpha=nd.gaussian_filter(nd.binary_erosion(fg).astype(float),0.7)
# remove pink spill near the outline
rim=fg&~nd.binary_erosion(fg,iterations=7)
spill=np.where(rim,np.clip(m-25,0,None),0)
out=np.dstack([r-spill,g,b-spill,alpha*255]).clip(0,255).astype(np.uint8)
crops=[]
for i in main:
    ys,xs=nd.find_objects((lab==i).astype(int))[0]
    c=out[ys,xs].copy(); c[...,3]=np.where(nd.binary_dilation(lab[ys,xs]==i,iterations=1),c[...,3],0)
    crops.append(Image.fromarray(c,'RGBA'))
s=240/crops[0].height
crops=[c.resize((round(c.width*s),round(c.height*s)),Image.LANCZOS) for c in crops]
cw=max(c.width for c in crops)+8; ch=max(c.height for c in crops)+8
sheet=Image.new('RGBA',(cw*5,ch),(0,0,0,0))
for i,c in enumerate(crops): sheet.paste(c,(i*cw+(cw-c.width)//2,ch-4-c.height))
sheet.save('www/spritesheet.png',optimize=True)
print(sheet.size,[c.size for c in crops])
prev=Image.new('RGBA',sheet.size,(135,206,235,255)); prev.alpha_composite(sheet)
d=Image.new('RGBA',sheet.size,(30,30,50,255)); d.alpha_composite(sheet)
both=Image.new('RGBA',(sheet.width,ch*2)); both.paste(prev,(0,0)); both.paste(d,(0,ch)); both.save('/tmp/prev.png')
