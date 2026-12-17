/* Fetches self-hosted 3D assets from /public/media once and shares them between the hen and the carton. */
const cache = new Map<string, Promise<ArrayBuffer>>();

export function getAsset(name: string): Promise<ArrayBuffer> {
  let p = cache.get(name);
  if (!p) {
    p = fetch("/media/" + name).then((r) => {
      if (!r.ok) throw new Error("asset " + name + ": " + r.status);
      return r.arrayBuffer();
    });
    p.catch(() => cache.delete(name));
    cache.set(name, p);
  }
  return p;
}

/* WebGL probe (avoids console noise when it is unavailable) */
export function webglOK(): boolean {
  try {
    const c = document.createElement("canvas");
    const g = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!g) return false;
    const x = g.getExtension("WEBGL_lose_context");
    if (x) x.loseContext();
    return true;
  } catch {
    return false;
  }
}
