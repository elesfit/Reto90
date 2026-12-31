import sys,os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
o,d=sys.argv[1:]
def f(r):
    m=Image.open(f"{o}/{r}.png").convert("RGBA"); tira="tira" in r
    m.save(f"{d}/{r}.webp",quality=78 if tira else 88,alpha_quality=80 if tira else 95,method=4)
    return r,os.path.getsize(f"{d}/{r}.webp")
L=[f"fijas/dia-{n}" for n in (1,7,14)]+[f"tiras/dia-{n}" for n in (1,7,14)]+[f"color/{a}-{c}" for a in("dia","tira") for c in("azul","violeta","dorado")]
if __name__=="__main__":
    with ProcessPoolExecutor(4) as e:
        for r in e.map(f,L): print(*r)
