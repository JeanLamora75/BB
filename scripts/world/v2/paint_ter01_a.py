"""Create the first exploratory painted prairie source, with periodic brushwork."""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

N = 1024
SEED = 120126
rng = np.random.default_rng(SEED)


def field(n):
    grid = rng.random((n, n))
    t = np.arange(N) * n / N
    i = t.astype(int)
    f = t - i
    f = f*f*(3-2*f)
    a = grid[i[:, None], i[None, :]]
    b = grid[i[:, None], (i[None, :]+1)%n]
    c = grid[(i[:, None]+1)%n, i[None, :]]
    d = grid[(i[:, None]+1)%n, (i[None, :]+1)%n]
    return (a*(1-f)+b*f)*(1-f[:, None])+(c*(1-f)+d*f)*f[:, None]


def paint():
    broad = field(4)
    patch = field(12)
    small = field(36)
    fine = field(110)
    grain = field(350)
    warmth = field(8)*.7+field(23)*.3
    green = np.clip(.46*broad+.28*patch+.15*small+.08*fine+.03*grain, 0, 1)
    stops = np.array([[83,108,67],[112,137,78],[145,162,100],[180,186,126],[199,198,147]], dtype=float)
    scale = np.clip((green-.12)*1.32,0,.9999)*4
    idx = scale.astype(int)
    frac = (scale-idx)[...,None]
    rgb = stops[idx]*(1-frac)+stops[idx+1]*frac
    soil = np.clip((warmth*.58+(1-patch)*.27+small*.15-.59)*2.7,0,.61)[...,None]
    rgb = rgb*(1-soil)+np.array([168,151,108])*soil
    rgb += ((fine-.5)*8+(grain-.5)*13)[...,None]
    im = Image.fromarray(np.uint8(np.clip(rgb,0,255)), "RGB").convert("RGBA")
    brush = Image.new("RGBA",(N,N))
    draw = ImageDraw.Draw(brush)
    def stroke(points, color, width):
        # Wrap every stroke that crosses a tile edge.
        for dx in (-N,0,N):
            for dy in (-N,0,N):
                p=[(x+dx,y+dy) for x,y in points]
                if max(x for x,y in p)<-width or min(x for x,y in p)>N+width or max(y for x,y in p)<-width or min(y for x,y in p)>N+width:
                    continue
                draw.line(p, fill=color, width=width)
    for _ in range(41000):
        x,y = rng.integers(0,N,size=2)
        if rng.random() < soil[y,x,0]*.78:
            continue
        length = rng.uniform(2,8)
        angle = rng.uniform(-math.pi,math.pi)
        dx,dy = math.cos(angle)*length,math.sin(angle)*length
        c = rgb[y,x]+rng.choice([-1,1])*rng.uniform(7,28)
        if rng.random()<.13:
            c = c*.72+np.array([190,177,116])*.28
        color=tuple(np.uint8(np.clip(c,0,255)).tolist())+(int(rng.integers(35,108)),)
        stroke([(int(x),int(y)),(round(x+dx*.6+dy*.12),round(y+dy*.6-dx*.12)),(round(x+dx),round(y+dy))],color,1 if length<6 else 2)
    im = Image.alpha_composite(im,brush)
    return im


if __name__ == "__main__":
    path = Path("assets/world/textures/TER01-A.png")
    path.parent.mkdir(parents=True,exist_ok=True)
    with path.open("xb") as file:
        paint().save(file, format="PNG")
