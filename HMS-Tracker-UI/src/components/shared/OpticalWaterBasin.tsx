import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { OpticalWaterPalette } from '../../types/opticalTheme';

export interface OpticalWaterBasinHandle {
  triggerCenterSplash: () => void;
  triggerSplashAt: (normX: number, normY: number) => void;
}

export interface OpticalWaterBasinProps {
  className?: string;
  palette: OpticalWaterPalette;
  interactiveContainerRef?: React.RefObject<HTMLElement | null>;
}

// Fullscreen Quad Vertex Shader
const VS_SOURCE = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = (a_position + 1.0) * 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

// Unified 60fps WebGL Optical Shallow-Water & Cellular Caustics Fragment Shader
const FS_SOURCE = `
precision highp float;
varying vec2 v_uv;

uniform vec2 u_resolution;
uniform float u_time;

// Cursor dynamic hydrodynamics
uniform vec2 u_cursor;
uniform vec2 u_cursorVel;
uniform float u_cursorActive;

// 3-stage capillary droplet splash events
uniform vec2 u_splashes[3];
uniform float u_splashTimes[3];
uniform float u_splashIntensities[3];

// Theme-calibrated color uniforms (smoothly interpolated in JS)
uniform vec3 u_colorDeep;       // Cell centers / troughs
uniform vec3 u_colorMid;        // Mid-tones
uniform vec3 u_colorShallow;    // Glowing caustic ridges
uniform vec3 u_colorHighlight;  // Pinpoint glint highlights
uniform vec3 u_absorptionCoeff;

// High-speed 2D pseudo-random hash
vec2 hash22(vec2 p) {
  float n = sin(dot(p, vec2(127.1, 311.7)));
  float m = cos(dot(p, vec2(269.5, 183.3)));
  return fract(vec2(n, m) * 43758.5453123);
}

// 2D Cellular Voronoi Caustics (F1 nearest, F2 second nearest)
void voronoi(vec2 p, float t, out float f1, out float f2) {
  vec2 n = floor(p);
  vec2 f = fract(p);
  f1 = 8.0;
  f2 = 8.0;

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash22(n + g);
      // Continuous organic breathing of cells
      vec2 point = 0.5 + 0.38 * sin(t * 1.15 + 6.28318 * o);
      vec2 r = g + point - f;
      float d = length(r);

      if (d < f1) {
        f2 = f1;
        f1 = d;
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
}

// Shallow-Water Wave Heightfield Equation
float waveHeight(vec2 p, float t) {
  float h = 0.0;

  // Layered multi-octave directional Gerstner swells
  h += sin(p.x * 2.8 + p.y * 2.2 + t * 1.7) * 0.038;
  h += sin(-p.x * 4.2 + p.y * 3.5 + t * 2.2) * 0.024;
  h += cos(p.x * 8.6 + p.y * 7.4 + t * 3.4) * 0.012;
  // Surface-tension capillary shimmer
  h += sin(p.x * 19.0 - p.y * 17.0 + t * 4.6) * 0.005;

  // Continuous hydrodynamic cursor wake + V-shaped Kelvin wake
  if (u_cursorActive > 0.01) {
    vec2 d = p - u_cursor;
    float dist = length(d);
    float cursorSpeed = length(u_cursorVel);
    float wakeRadius = 0.52;
    float mFactor = smoothstep(wakeRadius, 0.0, dist) * u_cursorActive;

    vec2 velDir = cursorSpeed > 0.001 ? normalize(u_cursorVel) : vec2(0.0, 1.0);
    vec2 toDir = dist > 0.001 ? normalize(d) : vec2(0.0);
    float cosAngle = dot(toDir, -velDir);
    float vShape = smoothstep(-0.2, 0.8, cosAngle);

    float wake = mFactor * (0.042 + clamp(cursorSpeed * 0.38, 0.0, 0.08)) * (0.6 + 0.4 * vShape);
    h -= wake;
  }

  // 3-Stage Capillary Droplet Splash
  for (int i = 0; i < 3; i++) {
    float age = u_splashTimes[i];
    if (age >= 0.0 && age < 3.2) {
      vec2 sD = p - u_splashes[i];
      float sDist = length(sD);
      float propSpeed = 1.65;
      float ringRadius = age * propSpeed;
      float diff = sDist - ringRadius;

      // Primary cavity depression
      float cavity = -exp(-sDist * sDist * 20.0) * exp(-age * 4.6) * 0.095;
      // Primary expanding crown ring
      float crown = sin(diff * 14.0) * exp(-diff * diff * 14.0) * exp(-age * 1.25) * 0.085;
      // Delayed secondary rebound ring
      float rAge = age - 0.22;
      float rebound = 0.0;
      if (rAge > 0.0) {
        float rRadius = rAge * (propSpeed * 0.72);
        float rDiff = sDist - rRadius;
        rebound = sin(rDiff * 11.0) * exp(-rDiff * rDiff * 12.0) * exp(-rAge * 1.8) * 0.045;
      }
      h += (cavity + crown + rebound) * u_splashIntensities[i];
    }
  }

  return h;
}

// GGX Microfacet Specular Distribution
float D_GGX(float NdotH, float roughness) {
  float a = roughness * roughness;
  float a2 = a * a;
  float NdotH2 = NdotH * NdotH;
  float denom = (NdotH2 * (a2 - 1.0) + 1.0);
  return a2 / (3.14159265 * denom * denom + 1e-5);
}

void main() {
  float aspect = u_resolution.x / u_resolution.y;
  vec2 uv = v_uv;
  vec2 p = uv;
  p.x *= aspect;

  float t = u_time * 0.34;

  // Sample heightfield and calculate physical normal via finite differences
  float eps = 0.005;
  float h  = waveHeight(p, t);
  float hL = waveHeight(p - vec2(eps, 0.0), t);
  float hR = waveHeight(p + vec2(eps, 0.0), t);
  float hD = waveHeight(p - vec2(0.0, eps), t);
  float hU = waveHeight(p + vec2(0.0, eps), t);

  vec3 normal = normalize(vec3((hL - hR) * 4.2, (hD - hU) * 4.2, 0.16));

  // Second-derivative wave curvature focusing (-curvature * 14.5)
  float curvature = ((hL + hR + hD + hU) - 4.0 * h) * 45.0;
  float causticCurvature = clamp(-curvature * 14.5 * 0.35 + 0.65, 0.0, 2.5);

  vec3 V = vec3(0.0, 0.0, 1.0);

  // Snell's Law RGB Chromatic Dispersion: IORs Red=0.758, Green=0.748, Blue=0.738
  vec3 refrR = refract(-V, normal, 0.758);
  vec3 refrG = refract(-V, normal, 0.748);
  vec3 refrB = refract(-V, normal, 0.738);

  // Multi-harmonic domain warping for curved organic cellular caustics
  vec2 caustP = p * 4.8;
  vec2 warp = vec2(
    sin(caustP.y * 1.15 + t * 0.75) * 0.28 + cos(caustP.x * 0.90 - t * 0.55) * 0.18,
    cos(caustP.x * 1.10 - t * 0.65) * 0.28 + sin(caustP.y * 0.95 + t * 0.45) * 0.18
  );

  // Offset caustics by refracted view rays & surface normal
  vec2 caustPR = caustP + warp + refrR.xy * 0.65;
  vec2 caustPG = caustP + warp + refrG.xy * 0.65;
  vec2 caustPB = caustP + warp + refrB.xy * 0.65;

  float f1_r, f2_r;
  voronoi(caustPR, t, f1_r, f2_r);
  float ridge_r = f2_r - f1_r;

  float f1_g, f2_g;
  voronoi(caustPG, t, f1_g, f2_g);
  float ridge_g = f2_g - f1_g;

  float f1_b, f2_b;
  voronoi(caustPB, t, f1_b, f2_b);
  float ridge_b = f2_b - f1_b;

  // Luminous Caustic Light Web:
  // 1. Radiant luminous wall glow along cell boundaries
  float wallGlow = exp(-ridge_g * 4.6);
  // 2. Focused ruby/jewel filament core along the ridge
  float filament = exp(-ridge_g * ridge_g * 62.0);
  float causticIntensity = (wallGlow * 0.70 + filament * 0.58) * causticCurvature;

  // Chromatic dispersion fringe on caustics
  float caustDispR = exp(-ridge_r * ridge_r * 62.0);
  float caustDispB = exp(-ridge_b * ridge_b * 62.0);
  vec3 caustColor = vec3(caustDispR, filament, caustDispB) * 0.25;

  // Cell Interior Depth: distance to center of closest cell
  // Centers sink into deep velvet obsidian
  float centerTrough = smoothstep(0.08, 0.62, f1_g);

  // Optical Water Color Gradient: Trough -> Midtone -> Luminous Ridge
  vec3 col = mix(u_colorMid, u_colorDeep, centerTrough * 0.85);
  col = mix(col, u_colorShallow, clamp(causticIntensity, 0.0, 1.0));
  col += caustColor * u_colorShallow;

  // Translucent Crystal Subsurface Scattering (SSS) on thin wave crests
  float crestSSS = smoothstep(0.012, 0.085, h) * pow(1.0 - max(dot(normal, V), 0.0), 1.8);
  vec3 sssGlow = u_colorShallow * crestSSS * 1.45;
  col += sssGlow;

  // Beer-Lambert Absorption Transmission
  float opticalDist = 0.32 + abs(h) * 1.5;
  vec3 transmittance = exp(-u_absorptionCoeff * opticalDist * 1.35);
  col *= (transmittance * 0.65 + 0.35);

  // Schlick Fresnel Term
  float F0 = 0.025;
  float NdotV = max(dot(normal, V), 0.0);
  float fresnel = F0 + (1.0 - F0) * pow(1.0 - NdotV, 5.0);

  // Studio HDR Skylight Reflections & Secondary Rim Strip
  vec3 L1 = normalize(vec3(0.35, 0.75, 0.65));
  vec3 L2 = normalize(vec3(-0.65, -0.45, 0.55));

  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);

  float NdotH1 = max(dot(normal, H1), 0.0);
  float NdotH2 = max(dot(normal, H2), 0.0);

  // Dual-Lobe GGX Specular: Satin lobe (0.24) + Pinpoint glint lobe (0.055)
  float satinLobe = D_GGX(NdotH1, 0.24) * 0.32;
  float glintLobe = D_GGX(NdotH1, 0.055) * 1.20;
  float rimLobe   = D_GGX(NdotH2, 0.26) * 0.40;

  // Cursor-Tracking Specular Spotlight
  float spotGlint = 0.0;
  if (u_cursorActive > 0.01) {
    vec2 cursorDiff = p - u_cursor;
    float cursorDist = length(cursorDiff);
    float spotAtten = exp(-cursorDist * cursorDist * 20.0) * u_cursorActive;
    vec3 Lcursor = normalize(vec3(-cursorDiff, 0.35));
    vec3 Hcursor = normalize(Lcursor + V);
    spotGlint = D_GGX(max(dot(normal, Hcursor), 0.0), 0.065) * spotAtten * 0.85;
  }

  vec3 specular = u_colorHighlight * (satinLobe + glintLobe + rimLobe + spotGlint);

  vec3 skyColor = mix(u_colorHighlight * 0.75, vec3(1.0), 0.45);
  vec3 finalColor = mix(col, skyColor, fresnel * 0.65) + specular;

  // Inner Glass Meniscus Rim Vignette
  vec2 edgeDist = min(v_uv, 1.0 - v_uv);
  float edge = min(edgeDist.x, edgeDist.y);
  float meniscusVignette = smoothstep(0.0, 0.045, edge);
  float meniscusRim = (1.0 - smoothstep(0.002, 0.022, edge)) * 0.32;
  finalColor = finalColor * (0.80 + 0.20 * meniscusVignette) + u_colorHighlight * meniscusRim;

  gl_FragColor = vec4(finalColor, 1.0);
}
`;

export const OpticalWaterBasin = forwardRef<OpticalWaterBasinHandle, OpticalWaterBasinProps>(
  function OpticalWaterBasin({ className = '', palette, interactiveContainerRef }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    // Splashes state ref
    const splashesRef = useRef<Array<{ x: number; y: number; time: number; intensity: number }>>([
      { x: -1, y: -1, time: 99, intensity: 0 },
      { x: -1, y: -1, time: 99, intensity: 0 },
      { x: -1, y: -1, time: 99, intensity: 0 }
    ]);

    // Current interpolated colors (for smooth ~400ms transition)
    const currentColorsRef = useRef<{
      deep: [number, number, number];
      mid: [number, number, number];
      shallow: [number, number, number];
      highlight: [number, number, number];
      absorption: [number, number, number];
    }>({
      deep: [...palette.trough],
      mid: [...palette.midTone],
      shallow: [...palette.crest],
      highlight: [...palette.highlight],
      absorption: [...palette.absorption]
    });

    const targetColorsRef = useRef<{
      deep: [number, number, number];
      mid: [number, number, number];
      shallow: [number, number, number];
      highlight: [number, number, number];
      absorption: [number, number, number];
    }>({
      deep: [...palette.trough],
      mid: [...palette.midTone],
      shallow: [...palette.crest],
      highlight: [...palette.highlight],
      absorption: [...palette.absorption]
    });

    useEffect(() => {
      targetColorsRef.current = {
        deep: [...palette.trough],
        mid: [...palette.midTone],
        shallow: [...palette.crest],
        highlight: [...palette.highlight],
        absorption: [...palette.absorption]
      };
    }, [palette]);

    const addSplash = (normX: number, normY: number, intensity = 1.0) => {
      let oldestIdx = 0;
      let maxTime = -1;
      for (let i = 0; i < 3; i++) {
        if (splashesRef.current[i].time > maxTime) {
          maxTime = splashesRef.current[i].time;
          oldestIdx = i;
        }
      }
      splashesRef.current[oldestIdx] = {
        x: normX,
        y: normY,
        time: 0.0,
        intensity
      };
    };

    useImperativeHandle(ref, () => ({
      triggerCenterSplash: () => {
        addSplash(0.5, 0.5, 1.4);
      },
      triggerSplashAt: (normX: number, normY: number) => {
        addSplash(normX, normY, 1.15);
      }
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const gl = (canvas.getContext('webgl2', {
        alpha: false,
        depth: false,
        stencil: false,
        antialias: true,
        powerPreference: 'high-performance'
      }) ||
        canvas.getContext('webgl', {
          alpha: false,
          depth: false,
          stencil: false,
          antialias: true,
          powerPreference: 'high-performance'
        })) as WebGLRenderingContext | WebGL2RenderingContext | null;

      if (!gl) {
        console.warn('WebGL is not supported.');
        return;
      }

      const compileShader = (type: number, source: string) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          console.error('Shader compilation error:', gl.getShaderInfoLog(shader));
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const vs = compileShader(gl.VERTEX_SHADER, VS_SOURCE);
      const fs = compileShader(gl.FRAGMENT_SHADER, FS_SOURCE);
      if (!vs || !fs) return;

      const prog = gl.createProgram();
      if (!prog) return;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error('Program link error:', gl.getProgramInfoLog(prog));
        return;
      }

      const quadVertices = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
      const quadBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, quadVertices, gl.STATIC_DRAW);

      const uniforms = {
        resolution: gl.getUniformLocation(prog, 'u_resolution'),
        time: gl.getUniformLocation(prog, 'u_time'),
        cursor: gl.getUniformLocation(prog, 'u_cursor'),
        cursorVel: gl.getUniformLocation(prog, 'u_cursorVel'),
        cursorActive: gl.getUniformLocation(prog, 'u_cursorActive'),
        splashes: gl.getUniformLocation(prog, 'u_splashes'),
        splashTimes: gl.getUniformLocation(prog, 'u_splashTimes'),
        splashIntensities: gl.getUniformLocation(prog, 'u_splashIntensities'),
        colorDeep: gl.getUniformLocation(prog, 'u_colorDeep'),
        colorMid: gl.getUniformLocation(prog, 'u_colorMid'),
        colorShallow: gl.getUniformLocation(prog, 'u_colorShallow'),
        colorHighlight: gl.getUniformLocation(prog, 'u_colorHighlight'),
        absorptionCoeff: gl.getUniformLocation(prog, 'u_absorptionCoeff')
      };

      let cursorNormX = 0.5;
      let cursorNormY = 0.5;
      let cursorVelX = 0.0;
      let cursorVelY = 0.0;
      let cursorActive = 0.0;
      let lastMoveTime = performance.now();

      const container = interactiveContainerRef?.current || canvas;

      const handlePointerMove = (e: MouseEvent | TouchEvent) => {
        const rect = canvas.getBoundingClientRect();
        let clientX = 0;
        let clientY = 0;
        if ('touches' in e && e.touches.length > 0) {
          clientX = e.touches[0].clientX;
          clientY = e.touches[0].clientY;
        } else if ('clientX' in e) {
          clientX = (e as MouseEvent).clientX;
          clientY = (e as MouseEvent).clientY;
        }

        const now = performance.now();
        const dt = Math.max((now - lastMoveTime) / 1000.0, 0.001);
        lastMoveTime = now;

        const nextX = Math.max(0.0, Math.min(1.0, (clientX - rect.left) / rect.width));
        // WebGL Y is inverted (0 at bottom)
        const nextY = Math.max(0.0, Math.min(1.0, 1.0 - (clientY - rect.top) / rect.height));

        cursorVelX = ((nextX - cursorNormX) / dt) * 0.05;
        cursorVelY = ((nextY - cursorNormY) / dt) * 0.05;
        cursorNormX = nextX;
        cursorNormY = nextY;
        cursorActive = 1.0;
      };

      const handlePointerDown = (e: MouseEvent | TouchEvent) => {
        const rect = canvas.getBoundingClientRect();
        let clientX = 0;
        let clientY = 0;
        if ('touches' in e && e.touches.length > 0) {
          clientX = e.touches[0].clientX;
          clientY = e.touches[0].clientY;
        } else if ('clientX' in e) {
          clientX = (e as MouseEvent).clientX;
          clientY = (e as MouseEvent).clientY;
        }
        const normX = Math.max(0.0, Math.min(1.0, (clientX - rect.left) / rect.width));
        const normY = Math.max(0.0, Math.min(1.0, 1.0 - (clientY - rect.top) / rect.height));
        addSplash(normX, normY, 1.25);
      };

      const handlePointerLeave = () => {
        cursorActive = 0.0;
        cursorVelX = 0.0;
        cursorVelY = 0.0;
      };

      container.addEventListener('mousemove', handlePointerMove as EventListener);
      container.addEventListener('mousedown', handlePointerDown as EventListener);
      container.addEventListener('mouseleave', handlePointerLeave);
      container.addEventListener('touchmove', handlePointerMove as EventListener, { passive: true });
      container.addEventListener('touchstart', handlePointerDown as EventListener, { passive: true });
      container.addEventListener('touchend', handlePointerLeave);

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.floor(canvas.clientWidth * dpr);
        const h = Math.floor(canvas.clientHeight * dpr);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = Math.max(1, w);
          canvas.height = Math.max(1, h);
        }
      };

      const ro = new ResizeObserver(resize);
      ro.observe(canvas);
      resize();

      const lerpVec3 = (
        curr: [number, number, number],
        target: [number, number, number],
        t: number
      ): [number, number, number] => {
        return [
          curr[0] + (target[0] - curr[0]) * t,
          curr[1] + (target[1] - curr[1]) * t,
          curr[2] + (target[2] - curr[2]) * t
        ];
      };

      let animId: number;
      let lastTime = performance.now();
      const startTime = performance.now();

      const render = () => {
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000.0, 0.033);
        lastTime = now;
        const totalTime = (now - startTime) / 1000.0;

        // Smooth uniform color transition (~400ms lerp)
        const lerpFactor = Math.min(1.0, 8.5 * dt);
        const curColors = currentColorsRef.current;
        const tgtColors = targetColorsRef.current;
        curColors.deep = lerpVec3(curColors.deep, tgtColors.deep, lerpFactor);
        curColors.mid = lerpVec3(curColors.mid, tgtColors.mid, lerpFactor);
        curColors.shallow = lerpVec3(curColors.shallow, tgtColors.shallow, lerpFactor);
        curColors.highlight = lerpVec3(curColors.highlight, tgtColors.highlight, lerpFactor);
        curColors.absorption = lerpVec3(curColors.absorption, tgtColors.absorption, lerpFactor);

        for (let i = 0; i < 3; i++) {
          if (splashesRef.current[i].time < 10) {
            splashesRef.current[i].time += dt;
          }
        }

        cursorVelX *= Math.pow(0.88, dt * 60);
        cursorVelY *= Math.pow(0.88, dt * 60);
        cursorActive *= Math.pow(0.94, dt * 60);

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(prog);

        gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
        gl.uniform1f(uniforms.time, totalTime);

        // Aspect-ratio corrected cursor position for shader
        const aspect = canvas.width / canvas.height;
        gl.uniform2f(uniforms.cursor, cursorNormX * aspect, cursorNormY);
        gl.uniform2f(uniforms.cursorVel, cursorVelX * aspect, cursorVelY);
        gl.uniform1f(uniforms.cursorActive, cursorActive);

        const splashPos = new Float32Array([
          splashesRef.current[0].x * aspect, splashesRef.current[0].y,
          splashesRef.current[1].x * aspect, splashesRef.current[1].y,
          splashesRef.current[2].x * aspect, splashesRef.current[2].y
        ]);
        const splashTimes = new Float32Array([
          splashesRef.current[0].time,
          splashesRef.current[1].time,
          splashesRef.current[2].time
        ]);
        const splashIntensities = new Float32Array([
          splashesRef.current[0].intensity,
          splashesRef.current[1].intensity,
          splashesRef.current[2].intensity
        ]);

        gl.uniform2fv(uniforms.splashes, splashPos);
        gl.uniform1fv(uniforms.splashTimes, splashTimes);
        gl.uniform1fv(uniforms.splashIntensities, splashIntensities);

        gl.uniform3fv(uniforms.colorDeep, curColors.deep);
        gl.uniform3fv(uniforms.colorMid, curColors.mid);
        gl.uniform3fv(uniforms.colorShallow, curColors.shallow);
        gl.uniform3fv(uniforms.colorHighlight, curColors.highlight);
        gl.uniform3fv(uniforms.absorptionCoeff, curColors.absorption);

        const posAttr = gl.getAttribLocation(prog, 'a_position');
        gl.enableVertexAttribArray(posAttr);
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
        gl.vertexAttribPointer(posAttr, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);

        animId = requestAnimationFrame(render);
      };

      animId = requestAnimationFrame(render);

      return () => {
        cancelAnimationFrame(animId);
        ro.disconnect();
        container.removeEventListener('mousemove', handlePointerMove as EventListener);
        container.removeEventListener('mousedown', handlePointerDown as EventListener);
        container.removeEventListener('mouseleave', handlePointerLeave);
        container.removeEventListener('touchmove', handlePointerMove as EventListener);
        container.removeEventListener('touchstart', handlePointerDown as EventListener);
        container.removeEventListener('touchend', handlePointerLeave);

        gl.deleteProgram(prog);
        gl.deleteBuffer(quadBuffer);
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        className={`w-full h-full block ${className}`}
        style={{ touchAction: 'none' }}
      />
    );
  }
);

export default OpticalWaterBasin;
