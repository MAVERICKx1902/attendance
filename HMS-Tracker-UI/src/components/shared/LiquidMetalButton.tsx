import React, { useRef, useEffect, useState } from 'react'

export type LiquidButtonTheme = 'sapphire' | 'emerald' | 'purple' | 'chrome' | 'burgundy'

export interface LiquidMetalButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode
  icon?: React.ReactNode
  height?: number
  fullWidth?: boolean
  className?: string
  plateClassName?: string
  disabled?: boolean
  theme?: LiquidButtonTheme
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
}

const VERT = `#version 300 es
in vec2 position; void main(){ gl_Position = vec4(position,0.,1.); }`;

const HEAD = `#version 300 es
precision highp float;
out vec4 o;

uniform vec2  uC;        // pill centre, device px
uniform vec2  uHalf;     // pill half-extent, device px
uniform float uT;        // seconds
uniform float uHover;    // 0..1
uniform float uPress;    // 0..1, eased
uniform vec4  uRip[3];   // xy centre (button heights, +y down), z start, w live
uniform vec4  uRipK;     // speed, ring width, decay, amplitude
uniform vec4  uRipK2;    // facet depth, facet count, crest sharpness, emission
uniform vec4  uPtr;      // xy trailing cursor, z strength, w normalised speed
uniform vec4  uPtrK;     // radius, base amplitude, speed amplitude, rim lift
uniform int   uThemeId;  // 0 = sapphire, 1 = emerald, 2 = purple, 3 = chrome

#define PI 3.14159265

float sdPill(vec2 p, vec2 b, float r){
  vec2 q = abs(p) - b + r;
  return min(max(q.x,q.y),0.) + length(max(q,0.)) - r;
}

float ripple(vec2 p, float t){
  float sum = 0.;
  for(int i = 0; i < 3; i++){
    if(uRip[i].w < 0.5) continue;
    float age = t - uRip[i].z;
    if(age < 0. || age > 4.) continue;
    vec2  rp = p - uRip[i].xy;
    float facet = 1. + uRipK2.x * cos(uRipK2.y * atan(rp.y, rp.x) + age * 2.1 + float(i) * 2.4);
    float x = (length(rp) - age * uRipK.x * facet) / uRipK.y;
    sum += exp(-pow(abs(x) + 1e-4, uRipK2.z)) * exp(-age * uRipK.z);
  }
  return sum;
}

float pointerW(vec2 p){
  if(uPtr.z < 0.001) return 0.;
  float d = length(p - uPtr.xy) / uPtrK.x;
  return exp(-d*d) * uPtr.z;
}

vec2 pointerWarp(vec2 p){
  float w = pointerW(p);
  if(w <= 0.) return vec2(0.);
  return normalize(p - uPtr.xy + vec2(1e-5)) * w * (uPtrK.y + uPtrK.z * uPtr.w);
}
`;

const FRAG_RIM = HEAD + `
uniform float uBw;       // stroke half-width, device px
uniform float uE[8];     // base, hot, chroma-across, chroma-along, speed,
                         // topBias, press lift, ripple lift

float perim(vec2 d, float a, float r){
  float P = 4.*a + 2.*PI*r;
  float s;
  if(d.x >= a){
    float th = atan(d.y, d.x - a); if(th < 0.) th += 2.*PI;
    s = (th <= PI*0.5) ? r*th : P - r*(2.*PI - th);
  } else if(d.x <= -a){
    float th = atan(d.y, d.x + a); if(th < 0.) th += 2.*PI;
    s = r*PI*0.5 + 2.*a + r*(th - PI*0.5);
  } else if(d.y >= 0.){
    s = r*PI*0.5 + (a - d.x);
  } else {
    s = r*PI*1.5 + 2.*a + (d.x + a);
  }
  return s / P;
}

float pb(float u, float w){ u = fract(u); float x = min(u, 1.-u); return exp(-(x*x)/(w*w)); }

float rimHot(float s, float t){
  float v = uE[0];
  v += 0.62 * pb(s - t*uE[4],             0.075);
  v += 0.44 * pb(s + t*uE[4]*0.63 + 0.41, 0.135);
  v += 0.30 * pb(s - t*uE[4]*0.34 + 0.73, 0.200);
  return v;
}

float rimBand(float sd, float off){ return 1. - smoothstep(0., uBw*1.05, abs(sd + uBw*0.55 + off)); }

void main(){
  vec2  d  = gl_FragCoord.xy - uC;
  float sd = sdPill(d, uHalf, uHalf.y);
  if(sd > uBw*2.5 || sd < -uBw*3.5){ o = vec4(0.); return; }

  float a = max(uHalf.x - uHalf.y, 0.);
  float s = perim(d, a, uHalf.y);
  float top = mix(1., 0.5 + 0.5 * (d.y / uHalf.y), uE[5]);

  vec2  p   = vec2(d.x, -d.y) / (uHalf.y * 2.);
  float lift = 1. + uPress * uE[6] + ripple(p, uT) * uE[7]
             + pointerW(p) * uPtrK.w;

  vec3 rimRgb = vec3(
    rimBand(sd,  uE[2]) * rimHot(s + uE[3], uT),
    rimBand(sd,  0.   ) * rimHot(s,         uT),
    rimBand(sd, -uE[2]) * rimHot(s - uE[3], uT)
  );

  // Harmonize travelling rim highlights with active theme
  if(uThemeId == 0){
    // Royal Sapphire Rim Glint
    rimRgb = vec3(rimRgb.r * 0.40 + rimRgb.g * 0.15, rimRgb.g * 0.75 + rimRgb.b * 0.35, rimRgb.b * 1.40);
  } else if(uThemeId == 1){
    // Emerald Rim Glint
    rimRgb = vec3(rimRgb.r * 0.30, rimRgb.g * 1.35, rimRgb.b * 0.75);
  } else if(uThemeId == 2){
    // Purple / Violet Rim Glint
    rimRgb = vec3(rimRgb.r * 1.35, rimRgb.g * 0.40, rimRgb.b * 1.40);
  } else if(uThemeId == 4){
    // Burgundy / Wine Rim Glint
    rimRgb = vec3(rimRgb.r * 1.45, rimRgb.g * 0.30, rimRgb.b * 0.50);
  }

  o = vec4(rimRgb * uE[1] * top * lift, 1.);
}`;

const FRAG_SCENE = HEAD + `
uniform float uP[21];    // tunables

float h21(vec2 p){
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vn(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  float a = h21(i), b = h21(i+vec2(1,0)), c = h21(i+vec2(0,1)), d = h21(i+vec2(1,1));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y) * 2. - 1.;
}
float fbm(vec2 p, float g){
  float s = 0., a = 1., n = 0.;
  for(int i=0;i<4;i++){ s += a*vn(p); n += a; p = p*2.03 + 11.7; a *= g; }
  return s / n;
}
float fbm(vec2 p){ return fbm(p, 0.5); }

float wig(float x, float t, float seed){
  return vn(vec2(x,          t*0.150 + seed)) * 0.60
       + vn(vec2(x*2.07 + 4., t*0.105 + seed)) * 0.27
       + vn(vec2(x*4.30 - 7., t*0.080 + seed)) * 0.13;
}

float valleyAt(vec2 p, float t){ return wig(p.x*uP[0], t, 0.0) * uP[1]; }
float densAt  (vec2 p, float t){ return uP[2] * exp(uP[3] * wig(p.x*uP[4] + 9.0, t, 2.7)); }

float surface(vec2 p, float t){
  float V = (p.y - valleyAt(p,t)) * densAt(p,t);
  V += uP[5] * fbm(p*vec2(0.8, 1.7)*uP[6] + vec2(t*0.05, -t*0.03), uP[17]);
  return V - uP[7];
}

float tone(float v){
  float u = fract(v);
  float e = uP[9], W = uP[10] * 0.5;
  return smoothstep(0.5-W-e, 0.5-W, u) * (1. - smoothstep(0.5+W, 0.5+W+e, u));
}

// Spectral dispersion tailored to design theme
vec3 spec(float t){
  if(uThemeId == 0){
    // Royal Sapphire Brand Theme: Deep Sapphire -> Electric Azure -> Cyan Sheen -> Chrome Silver
    vec3 c0 = vec3(0.12, 0.35, 0.98);
    vec3 c1 = vec3(0.25, 0.65, 1.00);
    vec3 c2 = vec3(0.46, 0.88, 1.00);
    vec3 c3 = vec3(0.95, 0.98, 1.00);
    if(t < 0.33) return mix(c0, c1, t / 0.33);
    if(t < 0.66) return mix(c1, c2, (t - 0.33) / 0.33);
    return mix(c2, c3, (t - 0.66) / 0.34);
  } else if(uThemeId == 1){
    // Emerald / Mint: Deep Forest -> Vibrant Jade -> Mint Sheen -> Chrome Silver
    vec3 c0 = vec3(0.04, 0.52, 0.32);
    vec3 c1 = vec3(0.08, 0.78, 0.50);
    vec3 c2 = vec3(0.38, 0.94, 0.74);
    vec3 c3 = vec3(0.92, 0.98, 0.95);
    if(t < 0.33) return mix(c0, c1, t / 0.33);
    if(t < 0.66) return mix(c1, c2, (t - 0.33) / 0.33);
    return mix(c2, c3, (t - 0.66) / 0.34);
  } else if(uThemeId == 2){
    // Purple / Violet: Deep Royal Velvet -> Electric Violet -> Lavender Sheen -> Chrome Silver
    vec3 c0 = vec3(0.42, 0.12, 0.85);
    vec3 c1 = vec3(0.65, 0.25, 0.98);
    vec3 c2 = vec3(0.82, 0.50, 1.00);
    vec3 c3 = vec3(0.97, 0.92, 1.00);
    if(t < 0.33) return mix(c0, c1, t / 0.33);
    if(t < 0.66) return mix(c1, c2, (t - 0.33) / 0.33);
    return mix(c2, c3, (t - 0.66) / 0.34);
  } else if(uThemeId == 4){
    // Burgundy: Deep Velvet Bordeaux -> Radiant Ruby -> Rose Sheen -> Rose Chrome
    vec3 c0 = vec3(0.55, 0.05, 0.18);
    vec3 c1 = vec3(0.82, 0.10, 0.26);
    vec3 c2 = vec3(0.98, 0.42, 0.58);
    vec3 c3 = vec3(1.00, 0.94, 0.96);
    if(t < 0.33) return mix(c0, c1, t / 0.33);
    if(t < 0.66) return mix(c1, c2, (t - 0.33) / 0.33);
    return mix(c2, c3, (t - 0.66) / 0.34);
  }
  // Classic titanium liquid chrome
  return clamp(vec3(1.5) - abs(4.*t - vec3(3.,2.,1.)), 0., 1.);
}

void main(){
  vec2  d  = gl_FragCoord.xy - uC;
  float sd = sdPill(d, uHalf, uHalf.y);
  float pill = 1. - smoothstep(-1., 1., sd);
  float S = uHalf.y * 2.;
  float t = uT;

  if(uHover <= 0.0015 || pill <= 0.0015){ o = vec4(0., 0., 0., pill); return; }

  vec2  p = vec2(d.x, -d.y) / S;
  vec2  q = p + pointerWarp(p);

  float h0 = surface(q, t);
  vec2  gp = vec2(dFdx(h0), -dFdy(h0)) * S;
  float V  = surface(q - gp * uP[8] / max(uP[2], .001), t);

  vec2  gd = normalize(gp + vec2(1e-5));
  V += uP[13] * fbm(vec2(dot(q,gd)*uP[14], dot(q, vec2(-gd.y,gd.x))*uP[14]*0.04) + vec2(0., t*0.06));

  float rip  = ripple(p, t);
  float well = pointerW(p);
  V += rip * uRipK.w;

  const int N = 21;
  float mid = 1. - pow(0.5, uP[12]);
  vec3 col = vec3(0.), wsum = vec3(0.);
  for(int i=0;i<N;i++){
    float k = float(i)/float(N-1);
    vec3  w = spec(k);
    col  += w * tone(V + ((1. - pow(1. - k, uP[12])) - mid) * uP[11]);
    wsum += w;
  }
  col /= wsum;
  col = pow(col, vec3(uP[15]));

  float lit = smoothstep(uP[18], uP[19], q.y - valleyAt(q, t));
  lit *= mix(1., lit, 0.55);
  col *= uP[16] * lit;

  col = col * (1. + rip * 1.15 + well * 0.60);

  o = vec4(col * pill * uHover, pill);
}`;

const FRAG_DOWN = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uTex, uTex2;
uniform vec2 uDstTexel;
uniform vec2 uSrcTexel;
uniform float uAdd;
void main(){
  vec2 uv = gl_FragCoord.xy * uDstTexel;
  vec2 e = uDstTexel * 0.25;
  vec4 s = texture(uTex, uv + vec2(-e.x,-e.y)) + texture(uTex, uv + vec2( e.x,-e.y))
         + texture(uTex, uv + vec2(-e.x, e.y)) + texture(uTex, uv + vec2( e.x, e.y));
  s *= 0.25;
  if(uAdd > 0.5){
    vec4 r = texture(uTex2, uv + vec2(-e.x,-e.y)) + texture(uTex2, uv + vec2( e.x,-e.y))
           + texture(uTex2, uv + vec2(-e.x, e.y)) + texture(uTex2, uv + vec2( e.x, e.y));
    s.rgb += r.rgb * 0.25;
  }
  o = s;
}`;

const FRAG_BLUR = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uTex; uniform vec2 uTexel; uniform vec2 uDir; uniform float uR;
void main(){
  vec2 uv = gl_FragCoord.xy * uTexel;
  vec2 st = uTexel * uDir * uR;
  vec4 s = texture(uTex, uv) * 0.1964;
  s += (texture(uTex, uv + st*1.4118) + texture(uTex, uv - st*1.4118)) * 0.2969;
  s += (texture(uTex, uv + st*3.2941) + texture(uTex, uv - st*3.2941)) * 0.0944;
  s += (texture(uTex, uv + st*5.1765) + texture(uTex, uv - st*5.1765)) * 0.0104;
  o = s;
}`;

const FRAG_COMP = HEAD + `
uniform sampler2D uSoft, uRim, uGlow;
uniform vec2  uRes;
uniform float uGlowGain, uGlowIn, uOccl, uDim, uPunch;

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 glow = texture(uGlow, uv).rgb;

  vec2  d    = gl_FragCoord.xy - uC;
  float sd   = sdPill(d, uHalf, uHalf.y);
  float pill = 1. - smoothstep(-1., 1., sd);

  vec4 m = texture(uSoft, uv);

  float veil = 1. - smoothstep(0.46, 0.88, abs(d.y) / uHalf.y);

  vec3 metal = pow(max(m.rgb / max(m.a, 1e-3), 0.), vec3(uPunch));

  vec3 core = metal * pill * mix(1., uDim, veil) + texture(uRim, uv).rgb;

  float rip = ripple(vec2(d.x, -d.y) / (uHalf.y * 2.), uT);
  core += vec3(rip * rip) * uRipK2.w * pill * mix(1., 0.42, veil);

  float sdSh = sdPill(d + vec2(0., uHalf.y * 0.62), uHalf * 0.94, uHalf.y * 0.94);
  float occl = uOccl * exp(-max(sdSh, 0.) / (uHalf.y * 0.75));

  // Tint glow bloom with active theme aura
  vec3 themeGlow = glow;
  if(uThemeId == 0){
    themeGlow *= vec3(0.45, 0.75, 1.40);
  } else if(uThemeId == 1){
    themeGlow *= vec3(0.35, 1.35, 0.80);
  } else if(uThemeId == 2){
    themeGlow *= vec3(1.25, 0.50, 1.40);
  } else if(uThemeId == 4){
    themeGlow *= vec3(1.45, 0.35, 0.55);
  }

  vec3 rgb = core + themeGlow * uGlowGain * mix(1., uGlowIn, pill) * (1. - occl * (1. - pill));

  float a = clamp(max(rgb.r, max(rgb.g, rgb.b)), 0., 1.);
  o = vec4(min(rgb, vec3(1.)), a);
}`;

const P = {
  valFreq:   0.50,
  valAmp:    0.55,
  dens:      2.40,
  densVar:   2.20,
  densFreq:  0.32,
  wobAmp:    0.12,
  wobFreq:   1.60,
  lift:      0.05,
  refract:   0.18,
  edge:      0.04,
  width:     0.46,
  disp:      0.30,
  skew:      1.50,
  fineAmp:   0.0,
  fineFreq:  9.0,
  gamma:     1.00,
  gain:      1.90,
  octGain:   0.32,
  litLo:    -0.26,
  litHi:     0.10,
  dim:       0.44
}
const PKEYS = Object.keys(P) as (keyof typeof P)[]

const E = {
  base:   0.20,
  hot:    0.82,
  chromA: 0.42,
  chromS: 0.030,
  speed:  0.070,
  top:    0.35,
  press:  0.85,
  ripple: 1.60
}
const EKEYS = Object.keys(E) as (keyof typeof E)[]

const C = {
  glow:   1.95,
  glowR:  1.30,
  glowIn: 0.30,
  occl:   0.62,
  soften: 0.24,
  punch:  1.50
}

const R = {
  speed:  1.85,
  width:  0.20,
  decay:  1.35,
  amp:    1.35,
  facet:  0.18,
  lobes:  6.0,
  sharp:  1.15,
  emit:   0.45,
  ptrRad:  0.55,
  ptrAmp:  0.32,
  ptrFast: 0.40,
  ptrRim:  0.80,
  ptrLag:  0.0016,
  ptrVref: 4.5
}

const THEME_MAP: Record<LiquidButtonTheme, number> = {
  sapphire: 0,
  emerald: 1,
  purple: 2,
  chrome: 3,
  burgundy: 4
}

export const LiquidMetalButton = React.forwardRef<HTMLButtonElement, LiquidMetalButtonProps>(({
  children,
  icon,
  height = 50,
  fullWidth = false,
  className = '',
  plateClassName = '',
  disabled = false,
  theme = 'sapphire',
  onClick,
  type = 'button',
  ...rest
}, ref) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const [isHot, setIsHot] = useState(false)
  const [isPress, setIsPress] = useState(false)

  const setButtonRefs = (node: HTMLButtonElement | null) => {
    buttonRef.current = node
    if (typeof ref === 'function') ref(node)
    else if (ref) (ref as any).current = node
  }

  const u = height / 516
  const pad = Math.round(900 * u)
  const themeId = THEME_MAP[theme] ?? 0

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    const btn = buttonRef.current
    if (!canvas || !container || !btn) return

    let gl: WebGL2RenderingContext | null = null
    try {
      gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        premultipliedAlpha: true,
        powerPreference: 'high-performance'
      })
    } catch {
      gl = null
    }

    if (!gl) return

    let isDestroyed = false
    let animationFrameId: number | null = null

    function sh(shaderType: number, src: string) {
      const s = gl!.createShader(shaderType)!
      gl!.shaderSource(s, src)
      gl!.compileShader(s)
      if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) {
        const info = gl!.getShaderInfoLog(s)
        gl!.deleteShader(s)
        throw new Error(info + '\n' + src)
      }
      return s
    }

    function prog(fs: string) {
      const p = gl!.createProgram()!
      const vs = sh(gl!.VERTEX_SHADER, VERT)
      const fsShader = sh(gl!.FRAGMENT_SHADER, fs)
      gl!.attachShader(p, vs)
      gl!.attachShader(p, fsShader)
      gl!.bindAttribLocation(p, 0, 'position')
      gl!.linkProgram(p)
      gl!.deleteShader(vs)
      gl!.deleteShader(fsShader)
      if (!gl!.getProgramParameter(p, gl!.LINK_STATUS)) {
        throw new Error(gl!.getProgramInfoLog(p) || 'Program link failed')
      }
      const uLocs: Record<string, WebGLUniformLocation | null> = {}
      const n = gl!.getProgramParameter(p, gl!.ACTIVE_UNIFORMS)
      for (let i = 0; i < n; i++) {
        const info = gl!.getActiveUniform(p, i)
        if (info) {
          const name = info.name.replace('[0]', '')
          uLocs[name] = gl!.getUniformLocation(p, info.name)
        }
      }
      return { p, u: uLocs }
    }

    let pScene: any, pRim: any, pDown: any, pBlur: any, pComp: any
    try {
      pScene = prog(FRAG_SCENE)
      pRim = prog(FRAG_RIM)
      pDown = prog(FRAG_DOWN)
      pBlur = prog(FRAG_BLUR)
      pComp = prog(FRAG_COMP)
    } catch (e) {
      console.warn('Failed to compile LiquidMetalButton shaders:', e)
      return
    }

    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    const vbo = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    const hasFloat = !!gl.getExtension('EXT_color_buffer_half_float')

    function makeTarget() {
      const tex = gl!.createTexture()!
      gl!.bindTexture(gl!.TEXTURE_2D, tex)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE)
      const fbo = gl!.createFramebuffer()!
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbo)
      gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, tex, 0)
      return { tex, fbo, w: 0, h: 0 }
    }

    function sizeTarget(t: any, w: number, h: number) {
      if (t.w === w && t.h === h) return
      t.w = w
      t.h = h
      gl!.bindTexture(gl!.TEXTURE_2D, t.tex)
      if (hasFloat) {
        gl!.texImage2D(gl!.TEXTURE_2D, 0, (gl as any).RGBA16F, w, h, 0, gl!.RGBA, (gl as any).HALF_FLOAT, null)
      } else {
        gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA8, w, h, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, null)
      }
    }

    const T_core = makeTarget(), T_rim = makeTarget()
    const T_s1 = makeTarget(), T_s2 = makeTarget()
    const T_a = makeTarget(), T_b = makeTarget()

    let W = 0, H = 0, DPR = 1, BW = 0, BH = 0, CX = 0, CY = 0
    let DOWN = 4
    const GLOW_TEX = 129
    let needResize = true

    function resize() {
      if (isDestroyed || !container || !btn || !canvas) return
      const r = canvas.getBoundingClientRect()
      const br = btn.getBoundingClientRect()
      DPR = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.max(2, Math.round(r.width * DPR))
      const h = Math.max(2, Math.round(r.height * DPR))
      if (w !== W || h !== H) {
        W = w
        H = h
        canvas.width = W
        canvas.height = H
      }
      BW = br.width * DPR
      BH = br.height * DPR
      CX = (br.left - r.left) * DPR + BW / 2
      CY = H - ((br.top - r.top) * DPR + BH / 2)

      sizeTarget(T_core, W, H)
      sizeTarget(T_rim, W, H)
      const hw = Math.max(2, Math.ceil(W / 2))
      const hh = Math.max(2, Math.ceil(H / 2))
      sizeTarget(T_s1, hw, hh)
      sizeTarget(T_s2, hw, hh)

      DOWN = Math.max(1, Math.min(4, Math.round(BH / GLOW_TEX)))
      const dw = Math.max(2, Math.ceil(W / DOWN))
      const dh = Math.max(2, Math.ceil(H / DOWN))
      sizeTarget(T_a, dw, dh)
      sizeTarget(T_b, dw, dh)
      needResize = false
    }

    const resizeObs = new ResizeObserver(() => { needResize = true })
    resizeObs.observe(container)
    resizeObs.observe(btn)

    function drawTo(t: any) {
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, t ? t.fbo : null)
      gl!.viewport(0, 0, t ? t.w : W, t ? t.h : H)
      gl!.drawArrays(gl!.TRIANGLES, 0, 3)
    }

    const uArr = new Float32Array(PKEYS.length)
    const eArr = new Float32Array(EKEYS.length)
    let hover = 0, hoverTarget = 0, clock = 0, last = performance.now()

    const RIP = [0, 1, 2].map(() => ({ x: 0, y: 0, t: -99, on: 0 }))
    const ripArr = new Float32Array(12)
    let ripNext = 0, press = 0, pressTarget = 0

    const ptr = { x: 0, y: 0 }, ptrS = { x: 0, y: 0 }
    let ptrAmt = 0, ptrSpeed = 0

    function addRipple(x: number, y: number) {
      const r = RIP[ripNext]
      ripNext = (ripNext + 1) % RIP.length
      r.x = x
      r.y = y
      r.t = clock
      r.on = 1
    }

    function localPt(e: PointerEvent | MouseEvent) {
      const b = btn!.getBoundingClientRect()
      const s = b.height || height
      return [
        (e.clientX - (b.left + b.width / 2)) / s,
        (e.clientY - (b.top + b.height / 2)) / s
      ]
    }

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let drawn: string | null = null

    const on = { over: false, press: false, focus: false }
    const syncState = () => {
      hoverTarget = (on.over || on.press || on.focus) ? 1 : 0
      pressTarget = on.press ? 1 : 0
      setIsHot(hoverTarget > 0.5)
      setIsPress(on.press)
    }

    const handlePointerEnter = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const [lx, ly] = localPt(e)
      ptr.x = lx
      ptr.y = ly
      ptrS.x = lx
      ptrS.y = ly
      ptrSpeed = 0
      on.over = true
      syncState()
    }

    const handlePointerLeave = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        on.over = false
        syncState()
      }
    }

    const handlePointerMove = (e: PointerEvent) => {
      if (!on.over && !on.press) return
      const [lx, ly] = localPt(e)
      ptr.x = lx
      ptr.y = ly
    }

    const handlePointerDown = (e: PointerEvent) => {
      const [lx, ly] = localPt(e)
      ptr.x = lx
      ptr.y = ly
      on.press = true
      syncState()
      addRipple(lx, ly)
    }

    const handlePointerUp = () => {
      on.press = false
      syncState()
    }

    const handleFocus = () => {
      on.focus = btn!.matches(':focus-visible')
      syncState()
    }

    const handleBlur = () => {
      on.focus = false
      syncState()
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      if (e.repeat) return
      on.press = true
      syncState()
      addRipple(0, 0)
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      on.press = false
      syncState()
    }

    btn.addEventListener('pointerenter', handlePointerEnter)
    btn.addEventListener('pointerleave', handlePointerLeave)
    btn.addEventListener('pointerdown', handlePointerDown)
    btn.addEventListener('focus', handleFocus)
    btn.addEventListener('blur', handleBlur)
    btn.addEventListener('keydown', handleKeyDown)
    btn.addEventListener('keyup', handleKeyUp)

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)

    let isVisible = true
    const intersectionObs = new IntersectionObserver((entries) => {
      isVisible = entries[0]?.isIntersecting ?? true
    })
    intersectionObs.observe(container)

    function frame(now: number) {
      if (isDestroyed) return

      if (!isVisible) {
        animationFrameId = requestAnimationFrame(frame)
        return
      }

      const dtRaw = (now - last) / 1000
      last = now
      const dt = Math.min(dtRaw, 1 / 20)
      if (!calm.matches) clock += dt

      const k = hoverTarget > hover ? 1 - Math.pow(0.0012, dt) : 1 - Math.pow(0.00012, dt)
      hover += (hoverTarget - hover) * k
      if (Math.abs(hoverTarget - hover) < 0.0008) hover = hoverTarget

      const pk = pressTarget > press ? 1 - Math.pow(1e-9, dt) : 1 - Math.pow(0.004, dt)
      press += (pressTarget - press) * pk
      if (Math.abs(pressTarget - press) < 0.002) press = pressTarget

      for (let i = 0; i < RIP.length; i++) {
        const r = RIP[i]
        if (r.on && clock - r.t > 4) r.on = 0
        ripArr[i * 4] = r.x
        ripArr[i * 4 + 1] = r.y
        ripArr[i * 4 + 2] = r.t
        ripArr[i * 4 + 3] = r.on
      }
      const ripLive = RIP.some(r => r.on)

      const lag = 1 - Math.pow(R.ptrLag, dt)
      const dx = (ptr.x - ptrS.x) * lag, dy = (ptr.y - ptrS.y) * lag
      ptrS.x += dx
      ptrS.y += dy
      const inst = Math.min(Math.hypot(dx, dy) / Math.max(dt, 1e-3) / R.ptrVref, 1)
      ptrSpeed += (inst - ptrSpeed) * (1 - Math.pow(inst > ptrSpeed ? 0.001 : 0.02, dt))
      const wantWell = (on.over || on.press) ? 1 : 0
      ptrAmt += (wantWell - ptrAmt) * (1 - Math.pow(0.004, dt))
      if (Math.abs(wantWell - ptrAmt) < 0.002) ptrAmt = wantWell

      if (needResize) resize()

      const sig = (calm.matches && !ripLive && ptrAmt < 0.002)
        ? `${hover}|${press}|${W}|${H}|${themeId}` : null
      if (sig !== null && sig === drawn) {
        animationFrameId = requestAnimationFrame(frame)
        return
      }
      drawn = sig

      for (let i = 0; i < uArr.length; i++) uArr[i] = (P as any)[PKEYS[i]]
      for (let i = 0; i < eArr.length; i++) eArr[i] = (E as any)[EKEYS[i]]
      const bw = Math.max(1.5, 3.2 * (BH / 516))

      // 1. Scene
      gl!.useProgram(pScene.p)
      gl!.uniform2f(pScene.u.uC, CX, CY)
      gl!.uniform2f(pScene.u.uHalf, BW / 2, BH / 2)
      gl!.uniform1f(pScene.u.uT, clock)
      gl!.uniform1f(pScene.u.uHover, hover)
      gl!.uniform1f(pScene.u.uPress, press)
      if (pScene.u.uThemeId) gl!.uniform1i(pScene.u.uThemeId, themeId)
      gl!.uniform4fv(pScene.u.uRip, ripArr)
      gl!.uniform4f(pScene.u.uRipK, R.speed, R.width, R.decay, R.amp)
      gl!.uniform4f(pScene.u.uRipK2, R.facet, R.lobes, R.sharp, R.emit)
      gl!.uniform4f(pScene.u.uPtr, ptrS.x, ptrS.y, ptrAmt, ptrSpeed)
      gl!.uniform4f(pScene.u.uPtrK, R.ptrRad, R.ptrAmp, R.ptrFast, R.ptrRim)
      gl!.uniform1fv(pScene.u.uP, uArr)
      drawTo(T_core)

      // 2. Rim
      gl!.useProgram(pRim.p)
      gl!.uniform2f(pRim.u.uC, CX, CY)
      gl!.uniform2f(pRim.u.uHalf, BW / 2, BH / 2)
      gl!.uniform1f(pRim.u.uT, clock)
      gl!.uniform1f(pRim.u.uBw, bw)
      gl!.uniform1f(pRim.u.uPress, press)
      if (pRim.u.uThemeId) gl!.uniform1i(pRim.u.uThemeId, themeId)
      gl!.uniform4fv(pRim.u.uRip, ripArr)
      gl!.uniform4f(pRim.u.uRipK, R.speed, R.width, R.decay, R.amp)
      gl!.uniform4f(pRim.u.uRipK2, R.facet, R.lobes, R.sharp, R.emit)
      gl!.uniform4f(pRim.u.uPtr, ptrS.x, ptrS.y, ptrAmt, ptrSpeed)
      gl!.uniform4f(pRim.u.uPtrK, R.ptrRad, R.ptrAmp, R.ptrFast, R.ptrRim)
      gl!.uniform1fv(pRim.u.uE, eArr)
      drawTo(T_rim)

      // 3. Soften
      gl!.useProgram(pDown.p)
      gl!.activeTexture(gl!.TEXTURE0)
      gl!.bindTexture(gl!.TEXTURE_2D, T_core.tex)
      gl!.uniform1i(pDown.u.uTex, 0)
      gl!.uniform1f(pDown.u.uAdd, 0)
      gl!.uniform2f(pDown.u.uDstTexel, 1 / T_s1.w, 1 / T_s1.h)
      gl!.uniform2f(pDown.u.uSrcTexel, 1 / W, 1 / H)
      drawTo(T_s1)

      gl!.useProgram(pBlur.p)
      gl!.uniform1i(pBlur.u.uTex, 0)
      gl!.uniform2f(pBlur.u.uTexel, 1 / T_s1.w, 1 / T_s1.h)
      const sigTex = C.soften * (BH * 0.5) * 0.95
      if (sigTex > 0.1) {
        const iters = Math.min(4, Math.max(1, Math.ceil(sigTex / 3.0)))
        gl!.uniform1f(pBlur.u.uR, sigTex / Math.sqrt(iters) / 1.95)
        for (let i = 0; i < iters; i++) {
          gl!.bindTexture(gl!.TEXTURE_2D, T_s1.tex)
          gl!.uniform2f(pBlur.u.uDir, 1, 0)
          drawTo(T_s2)
          gl!.bindTexture(gl!.TEXTURE_2D, T_s2.tex)
          gl!.uniform2f(pBlur.u.uDir, 0, 1)
          drawTo(T_s1)
        }
      }

      // 4. Bloom
      gl!.useProgram(pDown.p)
      gl!.activeTexture(gl!.TEXTURE0)
      gl!.bindTexture(gl!.TEXTURE_2D, T_s1.tex)
      gl!.activeTexture(gl!.TEXTURE1)
      gl!.bindTexture(gl!.TEXTURE_2D, T_rim.tex)
      gl!.uniform1i(pDown.u.uTex, 0)
      gl!.uniform1i(pDown.u.uTex2, 1)
      gl!.uniform1f(pDown.u.uAdd, 1)
      gl!.uniform2f(pDown.u.uDstTexel, 1 / T_a.w, 1 / T_a.h)
      gl!.uniform2f(pDown.u.uSrcTexel, 1 / T_s1.w, 1 / T_s1.h)
      drawTo(T_a)

      gl!.useProgram(pBlur.p)
      gl!.activeTexture(gl!.TEXTURE0)
      gl!.uniform1i(pBlur.u.uTex, 0)
      gl!.uniform2f(pBlur.u.uTexel, 1 / T_a.w, 1 / T_a.h)
      const rs = C.glowR * (BH / DOWN) / GLOW_TEX
      for (const r of [1.0, 2.3, 5.2, 9.0].map(v => v * rs)) {
        gl!.uniform1f(pBlur.u.uR, r)
        gl!.bindTexture(gl!.TEXTURE_2D, T_a.tex)
        gl!.uniform2f(pBlur.u.uDir, 1, 0)
        drawTo(T_b)
        gl!.bindTexture(gl!.TEXTURE_2D, T_b.tex)
        gl!.uniform2f(pBlur.u.uDir, 0, 1)
        drawTo(T_a)
      }

      // 5. Composite
      gl!.useProgram(pComp.p)
      gl!.activeTexture(gl!.TEXTURE0)
      gl!.bindTexture(gl!.TEXTURE_2D, T_s1.tex)
      gl!.uniform1i(pComp.u.uSoft, 0)
      gl!.activeTexture(gl!.TEXTURE1)
      gl!.bindTexture(gl!.TEXTURE_2D, T_rim.tex)
      gl!.uniform1i(pComp.u.uRim, 1)
      gl!.activeTexture(gl!.TEXTURE2)
      gl!.bindTexture(gl!.TEXTURE_2D, T_a.tex)
      gl!.uniform1i(pComp.u.uGlow, 2)
      gl!.uniform2f(pComp.u.uRes, W, H)
      gl!.uniform2f(pComp.u.uC, CX, CY)
      gl!.uniform2f(pComp.u.uHalf, BW / 2, BH / 2)
      gl!.uniform1f(pComp.u.uT, clock)
      if (pComp.u.uThemeId) gl!.uniform1i(pComp.u.uThemeId, themeId)
      gl!.uniform4fv(pComp.u.uRip, ripArr)
      gl!.uniform4f(pComp.u.uRipK, R.speed, R.width, R.decay, R.amp)
      gl!.uniform4f(pComp.u.uRipK2, R.facet, R.lobes, R.sharp, R.emit)
      gl!.uniform1f(pComp.u.uGlowGain, C.glow)
      gl!.uniform1f(pComp.u.uGlowIn, C.glowIn)
      gl!.uniform1f(pComp.u.uOccl, C.occl)
      gl!.uniform1f(pComp.u.uDim, P.dim)
      gl!.uniform1f(pComp.u.uPunch, C.punch)
      drawTo(null)

      animationFrameId = requestAnimationFrame(frame)
    }

    resize()
    animationFrameId = requestAnimationFrame(frame)

    return () => {
      isDestroyed = true
      if (animationFrameId !== null) cancelAnimationFrame(animationFrameId)
      resizeObs.disconnect()
      intersectionObs.disconnect()

      btn.removeEventListener('pointerenter', handlePointerEnter)
      btn.removeEventListener('pointerleave', handlePointerLeave)
      btn.removeEventListener('pointerdown', handlePointerDown)
      btn.removeEventListener('focus', handleFocus)
      btn.removeEventListener('blur', handleBlur)
      btn.removeEventListener('keydown', handleKeyDown)
      btn.removeEventListener('keyup', handleKeyUp)

      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerUp)

      const targets = [T_core, T_rim, T_s1, T_s2, T_a, T_b]
      for (const t of targets) {
        if (t.tex) gl?.deleteTexture(t.tex)
        if (t.fbo) gl?.deleteFramebuffer(t.fbo)
      }
      if (vbo) gl?.deleteBuffer(vbo)
      if (vao) gl?.deleteVertexArray(vao)
      const progs = [pScene, pRim, pDown, pBlur, pComp]
      for (const pr of progs) {
        if (pr?.p) gl?.deleteProgram(pr.p)
      }
    }
  }, [height, themeId])

  const getPlateStyles = () => {
    if (theme === 'burgundy') {
      return isPress
        ? 'bg-gradient-to-b from-[#24040e] to-[#140207] border border-rose-500/40 shadow-[0_2px_8px_rgba(225,29,72,0.35),0_6px_16px_rgba(24,2,8,0.8)]'
        : isHot
        ? 'bg-gradient-to-b from-[#4a091d] to-[#2e0512] border border-rose-400/60 shadow-[0_6px_22px_rgba(244,63,94,0.5),0_18px_42px_rgba(40,4,14,0.8),inset_0_1px_2px_rgba(255,255,255,0.3)]'
        : 'bg-gradient-to-b from-[#350715] to-[#1c030b] border border-rose-500/30 shadow-[0_4px_16px_rgba(225,29,72,0.3),0_12px_30px_rgba(28,3,11,0.7),inset_0_1px_1.5px_rgba(255,255,255,0.2)]'
    }
    if (theme === 'emerald') {
      return isPress
        ? 'bg-gradient-to-b from-[#031d15] to-[#01140e] border border-emerald-400/40 shadow-[0_2px_8px_rgba(16,185,129,0.35),0_6px_16px_rgba(2,28,20,0.8)]'
        : isHot
        ? 'bg-gradient-to-b from-[#063b2c] to-[#03241b] border border-emerald-400/60 shadow-[0_6px_22px_rgba(16,185,129,0.5),0_18px_42px_rgba(4,40,30,0.8),inset_0_1px_2px_rgba(255,255,255,0.3)]'
        : 'bg-gradient-to-b from-[#04281e] to-[#021812] border border-emerald-500/30 shadow-[0_4px_16px_rgba(16,185,129,0.3),0_12px_30px_rgba(2,24,18,0.7),inset_0_1px_1.5px_rgba(255,255,255,0.2)]'
    }
    if (theme === 'purple') {
      return isPress
        ? 'bg-gradient-to-b from-[#1b082e] to-[#10031c] border border-purple-400/40 shadow-[0_2px_8px_rgba(147,51,234,0.35),0_6px_16px_rgba(28,6,48,0.8)]'
        : isHot
        ? 'bg-gradient-to-b from-[#340f58] to-[#200838] border border-purple-400/60 shadow-[0_6px_22px_rgba(168,85,247,0.5),0_18px_42px_rgba(35,8,60,0.8),inset_0_1px_2px_rgba(255,255,255,0.3)]'
        : 'bg-gradient-to-b from-[#240a3d] to-[#140424] border border-purple-500/30 shadow-[0_4px_16px_rgba(147,51,234,0.3),0_12px_30px_rgba(24,5,40,0.7),inset_0_1px_1.5px_rgba(255,255,255,0.2)]'
    }
    if (theme === 'chrome') {
      return isPress
        ? 'bg-[#070809] border border-white/20 shadow-[0_2px_7px_rgba(0,0,0,0.85),0_8px_20px_rgba(0,0,0,0.7)]'
        : isHot
        ? 'bg-[#0a0c0f] border border-white/35 shadow-[0_6px_16px_rgba(0,0,0,0.85),0_20px_43px_rgba(0,0,0,0.72),inset_0_1px_2px_rgba(255,255,255,0.25)]'
        : 'bg-[#0b0c0e] border border-white/15 shadow-[0_5px_11px_rgba(0,0,0,0.72),0_15px_33px_rgba(0,0,0,0.62),inset_0_1px_1px_rgba(255,255,255,0.15)]'
    }
    // Default Sapphire (Brand Theme)
    return isPress
      ? 'bg-gradient-to-b from-[#0a1535] to-[#050b1d] border border-blue-400/40 shadow-[0_2px_8px_rgba(48,79,254,0.4),0_6px_16px_rgba(8,16,42,0.8)]'
      : isHot
      ? 'bg-gradient-to-b from-[#102354] to-[#081330] border border-blue-400/60 shadow-[0_6px_22px_rgba(59,130,246,0.55),0_18px_44px_rgba(10,20,55,0.8),inset_0_1px_2px_rgba(255,255,255,0.3)]'
      : 'bg-gradient-to-b from-[#0c1a40] to-[#060e24] border border-blue-500/30 shadow-[0_4px_16px_rgba(48,79,254,0.32),0_12px_30px_rgba(6,14,38,0.7),inset_0_1px_1.5px_rgba(255,255,255,0.2)]'
  }

  return (
    <div
      ref={containerRef}
      className={`relative select-none ${fullWidth ? 'w-full flex' : 'inline-flex'} items-center justify-center ${className}`}
      style={{
        height: `${height}px`,
        touchAction: 'manipulation'
      }}
    >
      {/* Theme-Harmonized Plate with Ambient Glow Undertones */}
      <div
        className={`absolute inset-0 rounded-full transition-all duration-300 pointer-events-none backdrop-blur-sm ${getPlateStyles()} ${plateClassName}`}
      />

      {/* WebGL2 Liquid Metal Canvas with outer bloom */}
      <canvas
        ref={canvasRef}
        className="absolute pointer-events-none block"
        style={{
          inset: `-${pad}px`,
          width: `calc(100% + ${pad * 2}px)`,
          height: `calc(100% + ${pad * 2}px)`,
          zIndex: 1
        }}
      />

      {/* Accessible Interactive Button with high-contrast text */}
      <button
        ref={setButtonRefs}
        type={type}
        disabled={disabled}
        onClick={onClick}
        className={`relative z-10 w-full h-full border-0 bg-transparent px-6 rounded-full flex items-center justify-center gap-2.5 text-white font-semibold text-xs sm:text-sm tracking-wide cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 transition-opacity drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)] ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'active:scale-[0.985]'
        }`}
        style={{
          WebkitTapHighlightColor: 'transparent'
        }}
        {...rest}
      >
        {icon && <span className="flex-none flex items-center justify-center drop-shadow-sm">{icon}</span>}
        {children && <span className="block transform translate-y-[0.5px] whitespace-nowrap">{children}</span>}
      </button>
    </div>
  )
})

LiquidMetalButton.displayName = 'LiquidMetalButton'

export default LiquidMetalButton
