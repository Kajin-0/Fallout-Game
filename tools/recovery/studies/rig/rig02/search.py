from evaluate import *
def prepare(folder):
    masks={d+str(i+1):E.mask(ref(d,i)[0]) for d in FIT for i in range(8)}
    masks.update({k:E.mask(ref(k,None)[0]) for k in STATIC})
    np.savez(folder/'ref.npz',**masks)
    save(folder/'search.json',dict(raster=str(folder/'raster.so'),ref=str(folder/'ref.npz'),seed=161207))
if __name__=='__main__':prepare(Path(sys.argv[1]))
