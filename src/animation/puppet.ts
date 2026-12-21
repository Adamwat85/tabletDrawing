/** Moves a point of the drawing. u and v run 0..1 across it; the result is an offset in the same units. */
export type Bend = (u: number, v: number) => [number, number];

export interface Pose { x: number; y: number; /** Height on stage. */ size: number; rot?: number; sx?: number; sy?: number; /** Point of the drawing that sits on (x, y) and that it turns around. */ ax?: number; ay?: number; bend?: Bend; alpha?: number }

const N = 28;
const PAD = 0.35;
const RES = 620;

const VERT = 'attribute vec2 p;attribute vec2 q;varying vec2 t;void main(){t=q;gl_Position=vec4(p,0.,1.);}';
const FRAG = 'precision mediump float;varying vec2 t;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,t);}';

/** The child's drawing on a rubber sheet: a grid of points that can be pulled around. */
export class Puppet {
  readonly ratio: number;
  /** True when the child drew it facing the other way. */
  flip = false;
  private flat: HTMLCanvasElement;
  private out: HTMLCanvasElement;
  private gl: WebGLRenderingContext | null = null;
  private pos = new Float32Array((N + 1) * (N + 1) * 2);
  private buf: WebGLBuffer | null = null;

  constructor(img: CanvasImageSource, w: number, h: number) {
    this.ratio = w / h;
    const f = Math.min(1, RES / Math.max(w, h));
    this.flat = document.createElement('canvas');
    this.flat.width = Math.max(2, Math.round(w * f));
    this.flat.height = Math.max(2, Math.round(h * f));
    this.flat.getContext('2d')!.drawImage(img, 0, 0, this.flat.width, this.flat.height);
    this.out = document.createElement('canvas');
    this.out.width = Math.round(this.flat.width * (1 + 2 * PAD));
    this.out.height = Math.round(this.flat.height * (1 + 2 * PAD));
    this.setup();
  }

  private setup(): void {
    const gl = this.out.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return;
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const uv = new Float32Array(this.pos.length);
    const idx = new Uint16Array(N * N * 6);
    for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++, k += 2) { uv[k] = i / N; uv[k + 1] = j / N; }
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i;
      idx.set([a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1], k);
      k += 6;
    }
    const attr = (name: string, data: Float32Array, use: number) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, use);
      const at = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      return b;
    };
    attr('q', uv, gl.STATIC_DRAW);
    this.buf = attr('p', this.pos, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.flat);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    this.gl = gl;
    this.out.addEventListener('webglcontextlost', () => { this.gl = null; });
  }

  private render(bend: Bend): boolean {
    const gl = this.gl;
    if (!gl) return false;
    const span = 1 + 2 * PAD;
    for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++, k += 2) {
      const u = i / N, v = j / N;
      // Scenes always think the drawing faces left, whichever way it was drawn.
      const [du, dv] = bend(this.flip ? 1 - u : u, v);
      this.pos[k] = (2 * (u + (this.flip ? -du : du) + PAD)) / span - 1;
      this.pos[k + 1] = 1 - (2 * (v + dv + PAD)) / span;
    }
    gl.viewport(0, 0, this.out.width, this.out.height);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pos);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, N * N * 6, gl.UNSIGNED_SHORT, 0);
    return true;
  }

  draw(g: CanvasRenderingContext2D, p: Pose): void {
    const h = p.size, w = h * this.ratio, ax = p.ax ?? 0.5, ay = p.ay ?? 0.5;
    g.save();
    g.globalAlpha *= p.alpha ?? 1;
    g.translate(p.x, p.y);
    if (p.rot) g.rotate(p.rot);
    g.scale((p.sx ?? 1) * (this.flip ? -1 : 1), p.sy ?? 1);
    const left = -(this.flip ? 1 - ax : ax) * w, top = -ay * h;
    if (p.bend && this.render(p.bend)) g.drawImage(this.out, left - PAD * w, top - PAD * h, w * (1 + 2 * PAD), h * (1 + 2 * PAD));
    else g.drawImage(this.flat, left, top, w, h);
    g.restore();
  }

  close(): void { this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.gl = null; }
}
