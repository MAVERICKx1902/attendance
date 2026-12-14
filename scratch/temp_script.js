// =========================================================================
      // 1. THREE CURATED OPTICAL WATER THEMES (RED, BLUE, GREEN)
      // =========================================================================
      const PRESET_THEMES = [
        {
          id: 'red',
          name: 'Velvet Wine Red',
          hex: '#be123c',
          deep: [0.18, 0.02, 0.06],
          mid: [0.78, 0.10, 0.25],
          shallow: [0.98, 0.28, 0.42],
          highlight: [1.0, 0.92, 0.94],
          absorption: [0.42, 2.42, 2.02],
          accentLight: '#f43f5e',
          accentDark: '#16050a',
          bgDark: '#080608',
          cardDark: '#0f0a0d',
          cardBorderDark: '#23181e',
          inputDark: '#160f13',
          inputBorderDark: '#2b1d24',
          bgLight: '#f3eef0',
          cardLight: '#ffffff',
          cardBorderLight: '#e4d8dd',
          btnLightTop: '#3a0916',
          btnLightBottom: '#1d040b',
          btnLightHoverTop: '#520d20',
          btnLightHoverBottom: '#2a0610',
          linkDark: '#fb7185',
          linkLight: '#9e1b32',
          fallbackBg: 'radial-gradient(circle at 35% 30%, #9e1b32 0%, #4c0918 65%, #1d040a 100%)',
        },
        {
          id: 'blue',
          name: 'Royal Cobalt Blue',
          hex: '#1d63dc',
          deep: [0.024, 0.095, 0.265],
          mid: [0.114, 0.388, 0.863],
          shallow: [0.302, 0.639, 1.0],
          highlight: [0.918, 0.957, 1.0],
          absorption: [2.25, 1.15, 0.35],
          accentLight: '#3b82f6',
          accentDark: '#081229',
          bgDark: '#060913',
          cardDark: '#0b1120',
          cardBorderDark: '#182238',
          inputDark: '#10182b',
          inputBorderDark: '#1e2b47',
          bgLight: '#eef2f8',
          cardLight: '#ffffff',
          cardBorderLight: '#dce3ee',
          btnLightTop: '#0b1e45',
          btnLightBottom: '#061026',
          btnLightHoverTop: '#122c63',
          btnLightHoverBottom: '#091836',
          linkDark: '#60a5fa',
          linkLight: '#1d63dc',
          fallbackBg: 'radial-gradient(circle at 35% 30%, #2563eb 0%, #10327a 65%, #061436 100%)',
        },
        {
          id: 'green',
          name: 'Imperial Emerald',
          hex: '#059669',
          deep: [0.012, 0.122, 0.090],
          mid: [0.020, 0.588, 0.412],
          shallow: [0.204, 0.827, 0.600],
          highlight: [0.902, 1.0, 0.965],
          absorption: [2.15, 0.38, 1.25],
          accentLight: '#10b981',
          accentDark: '#051a13',
          bgDark: '#050a08',
          cardDark: '#091310',
          cardBorderDark: '#152922',
          inputDark: '#0e1c17',
          inputBorderDark: '#1b352c',
          bgLight: '#edf5f2',
          cardLight: '#ffffff',
          cardBorderLight: '#d6e6df',
          btnLightTop: '#063729',
          btnLightBottom: '#031d15',
          btnLightHoverTop: '#0a4d3a',
          btnLightHoverBottom: '#05291e',
          linkDark: '#34d399',
          linkLight: '#059669',
          fallbackBg: 'radial-gradient(circle at 35% 30%, #059669 0%, #064e3b 65%, #02241b 100%)',
        },
      ];

      let currentThemeColors = { ...PRESET_THEMES[0] };
      let isDarkMode = true;
      let waveDamping = 0.994;
      let ambienceMode = 'calm'; // 'calm' (Mirror Still) | 'breeze' | 'rain'

      function hexToRgbNormalized(hex) {
        const clean = hex.replace('#', '');
        const num = parseInt(clean, 16);
        if (Number.isNaN(num)) return [0.62, 0.105, 0.196];
        return [
          ((num >> 16) & 255) / 255,
          ((num >> 8) & 255) / 255,
          (num & 255) / 255,
        ];
      }

      function buildWaterPaletteFromHex(hex) {
        const [r, g, b] = hexToRgbNormalized(hex);
        return {
          id: 'custom',
          name: 'Custom Liquid Tint',
          hex,
          deep: [r * 0.20, g * 0.18, b * 0.20],
          mid: [Math.min(1, r * 0.96), Math.min(1, g * 0.92), Math.min(1, b * 0.94)],
          shallow: [
            Math.min(1, r * 1.18 + 0.14),
            Math.min(1, g * 1.14 + 0.12),
            Math.min(1, b * 1.16 + 0.14),
          ],
          highlight: [
            Math.min(1, r * 0.35 + 0.68),
            Math.min(1, g * 0.35 + 0.68),
            Math.min(1, b * 0.35 + 0.68),
          ],
          absorption: [
            2.4 - r * 1.95,
            2.4 - g * 1.95,
            2.4 - b * 1.95,
          ],
          accentLight: hex,
          accentDark: `rgb(${Math.round(r * 28)}, ${Math.round(g * 24)}, ${Math.round(b * 28)})`,
          bgDark: '#070709',
          cardDark: '#0d0d11',
          cardBorderDark: '#1f1f27',
          inputDark: '#14141a',
          inputBorderDark: '#262630',
          bgLight: '#f1f2f5',
          cardLight: '#ffffff',
          cardBorderLight: '#dfe2e8',
          btnLightTop: `rgb(${Math.round(r * 75)}, ${Math.round(g * 65)}, ${Math.round(b * 75)})`,
          btnLightBottom: `rgb(${Math.round(r * 38)}, ${Math.round(g * 32)}, ${Math.round(b * 38)})`,
          btnLightHoverTop: `rgb(${Math.round(r * 98)}, ${Math.round(g * 85)}, ${Math.round(b * 98)})`,
          btnLightHoverBottom: `rgb(${Math.round(r * 52)}, ${Math.round(g * 44)}, ${Math.round(b * 52)})`,
          linkDark: hex,
          linkLight: hex,
          fallbackBg: `radial-gradient(circle at 35% 30%, ${hex} 0%, #16161c 100%)`,
        };
      }

      function applyColorPalette(palette, announce = false) {
        currentThemeColors = palette;
        const root = document.documentElement;
        const [r, g, b] = hexToRgbNormalized(palette.hex);
        const r255 = Math.round(r * 255);
        const g255 = Math.round(g * 255);
        const b255 = Math.round(b * 255);

        root.style.setProperty('--accent-primary', palette.hex);
        root.style.setProperty('--accent-light', palette.accentLight);
        root.style.setProperty('--accent-dark', palette.accentDark);
        root.style.setProperty('--accent-glow', `rgba(${r255}, ${g255}, ${b255}, 0.42)`);
        root.style.setProperty('--accent-border', `rgba(${r255}, ${g255}, ${b255}, 0.55)`);
        root.style.setProperty('--accent-shadow-light', `rgba(${Math.round(r255 * 0.48)}, ${Math.round(g255 * 0.48)}, ${Math.round(b255 * 0.48)}, 0.40)`);
        root.style.setProperty('--accent-rgb', `${r255}, ${g255}, ${b255}`);

        root.style.setProperty('--bg-dark', palette.bgDark);
        root.style.setProperty('--card-dark', palette.cardDark);
        root.style.setProperty('--card-border-dark', palette.cardBorderDark);
        root.style.setProperty('--input-dark', palette.inputDark);
        root.style.setProperty('--input-border-dark', palette.inputBorderDark);
        root.style.setProperty('--bg-light', palette.bgLight);
        root.style.setProperty('--card-light', palette.cardLight);
        root.style.setProperty('--card-border-light', palette.cardBorderLight);
        root.style.setProperty('--btn-light-top', palette.btnLightTop);
        root.style.setProperty('--btn-light-bottom', palette.btnLightBottom);
        root.style.setProperty('--btn-light-hover-top', palette.btnLightHoverTop);
        root.style.setProperty('--btn-light-hover-bottom', palette.btnLightHoverBottom);
        root.style.setProperty('--link-dark', palette.linkDark);
        root.style.setProperty('--link-light', palette.linkLight);
        root.style.setProperty('--panel-fallback-bg', palette.fallbackBg);

        document.getElementById('customColorPicker').value = palette.hex;
        document.getElementById('hexCodeLabel').textContent = palette.hex.toUpperCase();
        document.getElementById('activePaletteName').textContent = palette.name;
        document.getElementById('toastDot').style.backgroundColor = palette.accentLight;

        // Dynamic Blue & Green theme enhancements
        const pName = document.getElementById('activePaletteName');
        if (pName) pName.style.color = palette.accentLight;
        const dSlider = document.getElementById('dampingSlider');
        if (dSlider) dSlider.style.accentColor = palette.accentLight;
        const aFill = document.getElementById('autofillBtn');
        if (aFill) aFill.style.backgroundColor = palette.hex;
        const pRip = document.getElementById('pulseRippleBtn');
        if (pRip) {
          pRip.style.backgroundColor = palette.accentDark;
          pRip.style.borderColor = palette.accentLight + '55';
        }
        const cPicker = document.getElementById('customColorPicker');
        if (cPicker) cPicker.style.borderColor = palette.accentLight + '60';

        // Update active ambience button styling
        const curAmbience = document.querySelector('.ambience-btn.active');
        if (curAmbience) {
          curAmbience.style.borderColor = palette.accentLight;
          curAmbience.style.backgroundColor = palette.hex;
          curAmbience.style.color = '#ffffff';
        }

        if (palette.id) {
          localStorage.setItem('attendo-color-theme', palette.id);
        }

        if (announce) {
          triggerCapillarySplash(0.5, 0.5, 1.2);
          showToast(`Theme switched to ${palette.name}`);
        }
      }

      const swatchGrid = document.getElementById('swatchGrid');
      PRESET_THEMES.forEach((preset) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.title = `${preset.name} (cheat code: ${preset.id})`;
        btn.className = 'w-7 h-7 rounded-full border border-white/30 shadow-sm transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-white/60';
        btn.style.background = `radial-gradient(circle at 30% 30%, ${preset.accentLight}, ${preset.hex})`;
        btn.addEventListener('click', () => applyColorPalette(preset, true));
        swatchGrid.appendChild(btn);
      });

      // =========================================================================
      // 2. BULLETPROOF MULTI-TIER WEBGL SHALLOW-WATER WAVE ENGINE
      // =========================================================================
      const canvas = document.getElementById('liquidCanvas');
      const liquidPanel = document.getElementById('liquidPanel');
      const brandOverlay = document.getElementById('brandOverlay');
      const loginCard = document.getElementById('loginCard');

      const dropQueue = [];
      // Analytical ripple history ring-buffer for zero-FBO fallback mode
      const analyticalRipples = [];

      function enqueueWaterDrop(x, y, radius, strength) {
        const safeX = Math.min(0.98, Math.max(0.02, Number.isFinite(x) ? x : 0.5));
        const safeY = Math.min(0.98, Math.max(0.02, Number.isFinite(y) ? y : 0.5));
        const safeR = Math.min(0.16, Math.max(0.008, Number.isFinite(radius) ? radius : 0.04));
        const safeS = Math.min(0.80, Math.max(-0.80, Number.isFinite(strength) ? strength : -0.35));

        if (dropQueue.length > 28) dropQueue.shift();
        dropQueue.push({ x: safeX, y: safeY, radius: safeR, strength: safeS });

        if (analyticalRipples.length >= 16) analyticalRipples.shift();
        analyticalRipples.push({
          x: safeX,
          y: safeY,
          time: performance.now() * 0.001,
          amp: Math.abs(safeS),
        });
      }

      // Multi-ring capillary splash generator for realistic droplet impact
      function triggerCapillarySplash(x, y, intensity) {
        const scale = Math.min(1.4, Math.max(0.5, intensity || 1.0));
        // Primary cavity depression
        enqueueWaterDrop(x, y, 0.042 * scale, -0.52 * scale);
        // Secondary crown rebound & micro-capillary harmonic rings
        setTimeout(() => enqueueWaterDrop(x, y, 0.022 * scale, 0.30 * scale), 42);
        setTimeout(() => enqueueWaterDrop(x, y, 0.015 * scale, -0.18 * scale), 95);
      }

      let gl = null;
      let contextLost = false;
      let animationFrameId = null;
      let smoothCursorSpeed = 0.0;
      let cursorHeading = { x: 1.0, y: 0.0 };

      function initWebGLWaterEngine() {
        try {
          gl =
            canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }) ||
            canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) ||
            canvas.getContext('experimental-webgl', { antialias: true, alpha: false });
        } catch (err) {
          console.warn('WebGL context creation warning:', err);
          gl = null;
        }

        if (!gl) {
          console.warn('WebGL unavailable; CSS radial fallback active.');
          return;
        }

        const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;

        if (isWebGL2) {
          gl.getExtension('EXT_color_buffer_float');
          gl.getExtension('EXT_color_buffer_half_float');
        } else {
          gl.getExtension('WEBGL_color_buffer_float');
          gl.getExtension('EXT_color_buffer_half_float');
        }

        const extFloat = isWebGL2 ? true : gl.getExtension('OES_texture_float');
        const extFloatLinear = gl.getExtension('OES_texture_float_linear');
        const extHalfFloat = isWebGL2 ? true : gl.getExtension('OES_texture_half_float');
        const extHalfFloatLinear = gl.getExtension('OES_texture_half_float_linear');

        // Higher grid resolution for crisp capillary wave interference
        const SIM_WIDTH = 320;
        const SIM_HEIGHT = 384;

        function probeRenderTargetConfig(internalFormat, format, type, hasLinearFilter) {
          try {
            const tex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, tex);
            const filter = hasLinearFilter ? gl.LINEAR : gl.NEAREST;
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, 16, 16, 0, format, type, null);

            const fb = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

            const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
            const glErr = gl.getError();

            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.deleteFramebuffer(fb);
            gl.deleteTexture(tex);

            return status === gl.FRAMEBUFFER_COMPLETE && glErr === gl.NO_ERROR;
          } catch (e) {
            return false;
          }
        }

        // Determine highest-precision working FBO target
        let targetConfig = null;

        // Tier 1: Half-Float (16-bit per channel, fast and smooth on desktop & mobile)
        if (extHalfFloat) {
          const halfInternal = isWebGL2 ? gl.RGBA16F : gl.RGBA;
          const halfType = isWebGL2 ? gl.HALF_FLOAT : extHalfFloat.HALF_FLOAT_OES;
          if (probeRenderTargetConfig(halfInternal, gl.RGBA, halfType, Boolean(extHalfFloatLinear))) {
            targetConfig = {
              mode: 'float',
              internalFormat: halfInternal,
              format: gl.RGBA,
              type: halfType,
              linear: Boolean(extHalfFloatLinear),
            };
          }
        }

        // Tier 2: Full 32-bit Float
        if (!targetConfig && extFloat) {
          const floatInternal = isWebGL2 ? gl.RGBA32F : gl.RGBA;
          if (probeRenderTargetConfig(floatInternal, gl.RGBA, gl.FLOAT, Boolean(extFloatLinear))) {
            targetConfig = {
              mode: 'float',
              internalFormat: floatInternal,
              format: gl.RGBA,
              type: gl.FLOAT,
              linear: Boolean(extFloatLinear),
            };
          }
        }

        // Tier 3: Universal 16-bit fixed-point packed into RGBA8 (zero extensions needed, 100% compatible)
        if (!targetConfig && probeRenderTargetConfig(gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, false)) {
          targetConfig = {
            mode: 'packed8',
            internalFormat: gl.RGBA,
            format: gl.RGBA,
            type: gl.UNSIGNED_BYTE,
            linear: false,
          };
        }

        // Tier 4: Pure analytical water shader fallback if FBOs are blocked by environment
        const useFBO = Boolean(targetConfig);

        function createSimFBO() {
          const tex = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, tex);
          const filter = targetConfig.linear ? gl.LINEAR : gl.NEAREST;
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

          if (targetConfig.mode === 'float') {
            gl.texImage2D(
              gl.TEXTURE_2D,
              0,
              targetConfig.internalFormat,
              SIM_WIDTH,
              SIM_HEIGHT,
              0,
              targetConfig.format,
              targetConfig.type,
              null
            );
          } else {
            // 16-bit fixed-point zero height = 32768 -> hi=128, lo=0
            const initData = new Uint8Array(SIM_WIDTH * SIM_HEIGHT * 4);
            for (let i = 0; i < initData.length; i += 4) {
              initData[i] = 128;
              initData[i + 1] = 0;
              initData[i + 2] = 128;
              initData[i + 3] = 0;
            }
            gl.texImage2D(
              gl.TEXTURE_2D,
              0,
              gl.RGBA,
              SIM_WIDTH,
              SIM_HEIGHT,
              0,
              gl.RGBA,
              gl.UNSIGNED_BYTE,
              initData
            );
          }

          const fb = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          return { tex, fb };
        }

        let fboA = null;
        let fboB = null;
        let readFBO = null;
        let writeFBO = null;

        if (useFBO) {
          fboA = createSimFBO();
          fboB = createSimFBO();
          readFBO = fboA;
          writeFBO = fboB;
        }

        const baseVertexShader = `
          attribute vec2 a_position;
          varying vec2 v_uv;
          void main() {
            v_uv = a_position * 0.5 + 0.5;
            gl_Position = vec4(a_position, 0.0, 1.0);
          }
        `;

        // Safe GLSL heightfield encoder/decoder + manual bilinear sampler (eliminates NEAREST blockiness)
        const heightCodecGLSL =
          targetConfig && targetConfig.mode === 'float'
            ? `
            vec2 readStatePoint(sampler2D tex, vec2 uv) {
              vec2 safeUV = clamp(uv, vec2(0.002), vec2(0.998));
              vec2 s = texture2D(tex, safeUV).rg;
              return clamp(s, vec2(-1.2), vec2(1.2));
            }
            vec4 writeState(float hCurr, float hPrev) {
              return vec4(clamp(hCurr, -1.2, 1.2), clamp(hPrev, -1.2, 1.2), 0.0, 1.0);
            }
          `
            : `
            float decode16(vec2 rg) {
              float raw = rg.x * 255.0 + rg.y;
              return clamp((raw - 128.0) / 64.0, -1.2, 1.2);
            }
            vec2 encode16(float h) {
              float clamped = clamp(h, -1.2, 1.2);
              float scaled = clamp(clamped * 64.0 + 128.0, 0.0, 255.992);
              float hi = floor(scaled);
              float lo = fract(scaled);
              return vec2(hi / 255.0, lo);
            }
            vec2 readStatePoint(sampler2D tex, vec2 uv) {
              vec2 safeUV = clamp(uv, vec2(0.002), vec2(0.998));
              vec4 c = texture2D(tex, safeUV);
              return vec2(decode16(c.rg), decode16(c.ba));
            }
            vec4 writeState(float hCurr, float hPrev) {
              return vec4(encode16(hCurr), encode16(hPrev));
            }
          `;

        // Manual bilinear height lookup so ripples look silky-smooth on ALL GPUs even when using NEAREST FBOs
        const bilinearHeightGLSL = `
          ${heightCodecGLSL}
          float sampleHeightBilinear(sampler2D tex, vec2 uv, vec2 texelSize) {
            vec2 safeUV = clamp(uv, texelSize * 1.5, 1.0 - texelSize * 1.5);
            vec2 grid = safeUV / max(texelSize, vec2(1e-5)) - 0.5;
            vec2 f = fract(grid);
            vec2 base = (floor(grid) + 0.5) * texelSize;

            float h00 = readStatePoint(tex, base).x;
            float h10 = readStatePoint(tex, base + vec2(texelSize.x, 0.0)).x;
            float h01 = readStatePoint(tex, base + vec2(0.0, texelSize.y)).x;
            float h11 = readStatePoint(tex, base + texelSize).x;

            return mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y);
          }
        `;

        // 2A. Discrete 2D Shallow-Water Wave Equation Shader
        const waveStepFragmentShader = `
          precision highp float;
          varying vec2 v_uv;
          uniform sampler2D u_prevState;
          uniform vec2 u_texelSize;
          uniform float u_damping;

          ${heightCodecGLSL}

          void main() {
            vec2 center = readStatePoint(u_prevState, v_uv);
            float hCurr = center.x;
            float hPrev = center.y;

            // 8-neighbor isotropic Laplacian stencil
            float hL = readStatePoint(u_prevState, v_uv + vec2(-u_texelSize.x, 0.0)).x;
            float hR = readStatePoint(u_prevState, v_uv + vec2( u_texelSize.x, 0.0)).x;
            float hU = readStatePoint(u_prevState, v_uv + vec2(0.0,  u_texelSize.y)).x;
            float hD = readStatePoint(u_prevState, v_uv + vec2(0.0, -u_texelSize.y)).x;

            float hUL = readStatePoint(u_prevState, v_uv + vec2(-u_texelSize.x,  u_texelSize.y)).x;
            float hUR = readStatePoint(u_prevState, v_uv + vec2( u_texelSize.x,  u_texelSize.y)).x;
            float hDL = readStatePoint(u_prevState, v_uv + vec2(-u_texelSize.x, -u_texelSize.y)).x;
            float hDR = readStatePoint(u_prevState, v_uv + vec2( u_texelSize.x, -u_texelSize.y)).x;

            float avgNeighbors = ((hL + hR + hU + hD) * 0.20 + (hUL + hUR + hDL + hDR) * 0.05) * 2.0;
            float hNext = (avgNeighbors - hPrev) * u_damping;

            // Smooth boundary sponge to eliminate edge reflections/artifacts
            vec2 edgeDist = min(v_uv, 1.0 - v_uv);
            float edgeFade = smoothstep(0.0, 0.025, min(edgeDist.x, edgeDist.y));
            hNext *= mix(0.88, 1.0, edgeFade);

            gl_FragColor = writeState(hNext, hCurr);
          }
        `;

        // 2B. Water Droplet / Cursor Wake Impulse Shader
        const dropFragmentShader = `
          precision highp float;
          varying vec2 v_uv;
          uniform sampler2D u_prevState;
          uniform vec2 u_dropCenter;
          uniform vec2 u_dropDir;
          uniform float u_dropRadius;
          uniform float u_dropStrength;
          uniform float u_aspect;

          ${heightCodecGLSL}

          void main() {
            vec2 state = readStatePoint(u_prevState, v_uv);
            vec2 diff = (v_uv - u_dropCenter) * vec2(max(u_aspect, 0.1), 1.0);
            float dist = length(diff);
            float safeRadius = max(u_dropRadius, 0.005);

            if (dist < safeRadius) {
              float normDist = dist / safeRadius;
              float envelope = pow(cos(normDist * 1.5707963), 2.0);
              float dirLen = length(u_dropDir);

              if (dirLen > 0.001) {
                // Dragging stylus/finger through water: carves a central trough and pushes displaced water into side crests
                vec2 fwd = u_dropDir / dirLen;
                vec2 right = vec2(-fwd.y, fwd.x);
                float lateral = dot(diff, right) / safeRadius;
                float along = dot(diff, fwd) / safeRadius;

                // Mexican-hat profile: negative trough at center, positive displaced ridges on left/right sides, bow wave in front
                float furrow = (1.0 - 3.6 * lateral * lateral) * exp(-lateral * lateral * 3.2);
                float bowWave = smoothstep(-0.6, 0.7, along) * 0.35;
                float impulse = (furrow + bowWave * envelope) * envelope * abs(u_dropStrength);
                state.x = clamp(state.x - impulse, -1.15, 1.15);
              } else {
                // Stationary click/tap splash
                float phase = normDist * 3.14159265;
                float impulse = (0.5 + 0.5 * cos(phase)) * u_dropStrength;
                state.x = clamp(state.x + impulse, -1.15, 1.15);
              }
            }

            gl_FragColor = writeState(state.x, state.y);
          }
        `;

        // 2C. Ultra-Realistic Optical Water Surface & Refraction Shader
        const renderFragmentShader = `
          precision highp float;
          varying vec2 v_uv;

          uniform sampler2D u_waterState;
          uniform vec2 u_texelSize;
          uniform float u_aspect;
          uniform float u_time;
          uniform vec2 u_mouse;
          uniform vec2 u_mouseDir;
          uniform float u_mouseSpeed;
          uniform float u_ambience;
          uniform int u_useFBO;

          uniform vec3 u_colorDeep;
          uniform vec3 u_colorMid;
          uniform vec3 u_colorShallow;
          uniform vec3 u_colorHighlight;
          uniform vec3 u_absorptionCoeff;

          ${bilinearHeightGLSL}

          // Smooth procedural noise for organic micro-swells & floor texture
          float hash21(vec2 p) {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
          }

          float valueNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float a = hash21(i);
            float b = hash21(i + vec2(1.0, 0.0));
            float c = hash21(i + vec2(0.0, 1.0));
            float d = hash21(i + vec2(1.0, 1.0));
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
          }

          // Multi-octave micro-capillary & directional Gerstner swells (zero when u_ambience == 0.0)
          float ambientCapillaryField(vec2 p, float t, float amp) {
            if (amp <= 0.0001) return 0.0;
            float w1 = sin(dot(p, vec2(6.2, 4.1)) + t * 1.15) * 0.0022;
            float w2 = sin(dot(p, vec2(-5.4, 7.3)) - t * 0.92) * 0.0018;
            float w3 = sin(dot(p, vec2(11.5, -8.8)) + t * 1.65) * 0.0010;
            float w4 = (valueNoise(p * 6.5 + vec2(t * 0.25, -t * 0.2)) - 0.5) * 0.0024;
            return (w1 + w2 + w3 + w4) * amp;
          }

          // GGX Microfacet Specular Distribution for crisp studio light reflections
          float distributionGGX(vec3 N, vec3 H, float roughness) {
            float a = roughness * roughness;
            float a2 = a * a;
            float NdotH = max(dot(N, H), 0.0);
            float NdotH2 = NdotH * NdotH;
            float denom = (NdotH2 * (a2 - 1.0) + 1.0);
            denom = 3.14159265 * denom * denom;
            return a2 / max(denom, 0.0001);
          }

          float evaluateSurfaceHeight(vec2 uv) {
            float h = 0.0;
            if (u_useFBO == 1) {
              h = sampleHeightBilinear(u_waterState, uv, u_texelSize);
            }
            vec2 aspectUV = vec2(uv.x * max(u_aspect, 0.1), uv.y);
            h += ambientCapillaryField(aspectUV, u_time, u_ambience);
            return h;
          }

          void main() {
            vec2 eps = vec2(max(u_texelSize.x, 0.0025), max(u_texelSize.y, 0.0025));

            float hC = evaluateSurfaceHeight(v_uv);
            float hL = evaluateSurfaceHeight(v_uv - vec2(eps.x, 0.0));
            float hR = evaluateSurfaceHeight(v_uv + vec2(eps.x, 0.0));
            float hD = evaluateSurfaceHeight(v_uv - vec2(0.0, eps.y));
            float hU = evaluateSurfaceHeight(v_uv + vec2(0.0, eps.y));

            float slopeScale = 4.65;
            float dx = (hR - hL) * slopeScale;
            float dy = (hU - hD) * slopeScale;
            vec3 normal = normalize(vec3(-dx, -dy, 1.0));

            // Second-derivative wave curvature for smooth light focusing
            float curvature = (hL + hR + hD + hU - 4.0 * hC);

            vec3 viewDir = vec3(0.0, 0.0, 1.0);

            // 1. RGB Chromatic Dispersion & Snell's Law Refraction
            float depth = clamp(0.46 - hC * 0.65, 0.10, 0.95);
            vec3 refractR = refract(-viewDir, normal, 0.758);
            vec3 refractG = refract(-viewDir, normal, 0.748);
            vec3 refractB = refract(-viewDir, normal, 0.738);

            vec2 floorUV_R = v_uv + refractR.xy * depth * 0.24;
            vec2 floorUV_G = v_uv + refractG.xy * depth * 0.24;
            vec2 floorUV_B = v_uv + refractB.xy * depth * 0.24;

            // Subtle silk-textured basin floor (no cellular grid lines)
            float grainR = valueNoise(floorUV_R * 16.0 + u_time * 0.04);
            float grainG = valueNoise(floorUV_G * 16.0 + u_time * 0.04);
            float grainB = valueNoise(floorUV_B * 16.0 + u_time * 0.04);

            // Smooth wave-curvature light focusing on ripples only
            float waveCaustic = pow(clamp(-curvature * 14.5 + 0.08, 0.0, 2.0), 2.2);

            vec3 floorBase = mix(u_colorDeep * 0.74, u_colorMid * 0.94, vec3(grainR, grainG, grainB) * 0.45 + 0.30);
            vec3 causticLight = vec3(
              waveCaustic * 0.55,
              waveCaustic * 0.46,
              waveCaustic * 0.50
            ) * u_colorShallow * 1.35;

            vec3 floorColor = floorBase + causticLight;

            // 2. Beer-Lambert Optical Depth Absorption
            vec3 transmittance = exp(-u_absorptionCoeff * depth * 1.32);
            vec3 waterBodyColor = floorColor * transmittance;

            // Backlit internal scatter & subsurface scattering (SSS) on wave crests
            float centerGlow = smoothstep(0.95, 0.05, length((v_uv - vec2(0.46, 0.50)) * vec2(0.95, 0.85)));
            float crestThickness = smoothstep(-0.02, 0.14, hC);
            vec3 sssGlow = mix(u_colorMid, u_colorShallow, 0.55 + 0.35 * crestThickness) * (0.36 + 0.48 * centerGlow + 0.32 * crestThickness);
            waterBodyColor += sssGlow * (1.0 - transmittance * 0.52);

            // 3. Schlick Fresnel & Smooth Studio Environment Reflection
            float NdotV = clamp(dot(normal, viewDir), 0.0, 1.0);
            float fresnel = 0.022 + 0.978 * pow(1.0 - NdotV, 5.0);

            vec3 reflDir = reflect(-viewDir, normal);
            float archLight = smoothstep(0.05, 0.88, reflDir.y * 0.65 + 0.45);
            vec3 envReflection = mix(u_colorDeep * 0.45, u_colorHighlight * 0.78, archLight * 0.68);

            // 4. Dual-Lobe GGX Specular Highlights
            vec3 keyLightDir = normalize(vec3(-0.36, 0.44, 0.82));
            vec3 H1 = normalize(keyLightDir + viewDir);
            float specBroad = distributionGGX(normal, H1, 0.24) * 0.075;
            float specSharp = distributionGGX(normal, H1, 0.055) * 0.18;

            vec3 rimLightDir = normalize(vec3(0.48, -0.34, 0.81));
            vec3 H2 = normalize(rimLightDir + viewDir);
            float rimSpec = distributionGGX(normal, H2, 0.14) * 0.085;

            // Interactive cursor-tracking specular spotlight
            vec2 cursorVec = vec2((u_mouse.x - v_uv.x) * max(u_aspect, 0.1), u_mouse.y - v_uv.y);
            vec3 cursorLightDir = normalize(vec3(cursorVec * 1.85, 0.62));
            vec3 H3 = normalize(cursorLightDir + viewDir);
            float cursorProximity = exp(-dot(cursorVec, cursorVec) * 4.5);
            float cursorSpec = distributionGGX(normal, H3, 0.11) * cursorProximity * 0.14;

            vec3 specularTotal = u_colorHighlight * clamp(specBroad + specSharp + cursorSpec, 0.0, 1.8) +
                                 mix(u_colorShallow, u_colorHighlight, 0.65) * clamp(rimSpec, 0.0, 0.9);

            // Combine refracted liquid volume + Fresnel reflection + GGX highlights
            vec3 finalColor = mix(waterBodyColor, envReflection, clamp(fresnel * 0.86, 0.0, 0.92)) + specularTotal;

            // Delicate basin meniscus edge vignette
            vec2 edgeUV = v_uv * (1.0 - v_uv);
            float meniscus = pow(clamp(edgeUV.x * edgeUV.y * 18.0, 0.0, 1.0), 0.20);
            finalColor *= mix(0.68, 1.0, meniscus);

            // ACES-inspired filmic highlight compression
            finalColor = (finalColor * (2.51 * finalColor + 0.03)) / (finalColor * (2.43 * finalColor + 0.59) + 0.14);

            gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), 1.0);
          }
        `;

        function compileShader(type, source) {
          const shader = gl.createShader(type);
          gl.shaderSource(shader, source);
          gl.compileShader(shader);
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.warn('Shader compile warning:', gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
          }
          return shader;
        }

        function createProgram(vsSource, fsSource) {
          const vs = compileShader(gl.VERTEX_SHADER, vsSource);
          const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
          if (!vs || !fs) return null;
          const program = gl.createProgram();
          gl.attachShader(program, vs);
          gl.attachShader(program, fs);
          gl.linkProgram(program);
          if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.warn('Program link warning:', gl.getProgramInfoLog(program));
            gl.deleteProgram(program);
            return null;
          }
          return program;
        }

        const stepProgram = useFBO ? createProgram(baseVertexShader, waveStepFragmentShader) : null;
        const dropProgram = useFBO ? createProgram(baseVertexShader, dropFragmentShader) : null;
        const renderProgram = createProgram(baseVertexShader, renderFragmentShader);

        if (!renderProgram) {
          console.warn('Render shader unavailable; CSS fallback active.');
          return;
        }

        const fboSimulationActive = Boolean(useFBO && stepProgram && dropProgram && readFBO && writeFBO);

        // Fullscreen Quad Geometry
        const quadBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          gl.STATIC_DRAW
        );

        function bindQuadToProgram(program) {
          const posLoc = gl.getAttribLocation(program, 'a_position');
          if (posLoc >= 0) {
            gl.enableVertexAttribArray(posLoc);
            gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
          }
        }

        function swapFBOs() {
          const temp = readFBO;
          readFBO = writeFBO;
          writeFBO = temp;
        }

        // Uniform Locations
        const stepUniforms = fboSimulationActive
          ? {
              prevState: gl.getUniformLocation(stepProgram, 'u_prevState'),
              texelSize: gl.getUniformLocation(stepProgram, 'u_texelSize'),
              damping: gl.getUniformLocation(stepProgram, 'u_damping'),
            }
          : null;

        const dropUniforms = fboSimulationActive
          ? {
              prevState: gl.getUniformLocation(dropProgram, 'u_prevState'),
              dropCenter: gl.getUniformLocation(dropProgram, 'u_dropCenter'),
              dropDir: gl.getUniformLocation(dropProgram, 'u_dropDir'),
              dropRadius: gl.getUniformLocation(dropProgram, 'u_dropRadius'),
              dropStrength: gl.getUniformLocation(dropProgram, 'u_dropStrength'),
              aspect: gl.getUniformLocation(dropProgram, 'u_aspect'),
            }
          : null;

        const renderUniforms = {
          waterState: gl.getUniformLocation(renderProgram, 'u_waterState'),
          texelSize: gl.getUniformLocation(renderProgram, 'u_texelSize'),
          aspect: gl.getUniformLocation(renderProgram, 'u_aspect'),
          time: gl.getUniformLocation(renderProgram, 'u_time'),
          mouse: gl.getUniformLocation(renderProgram, 'u_mouse'),
          mouseDir: gl.getUniformLocation(renderProgram, 'u_mouseDir'),
          mouseSpeed: gl.getUniformLocation(renderProgram, 'u_mouseSpeed'),
          ambience: gl.getUniformLocation(renderProgram, 'u_ambience'),
          useFBO: gl.getUniformLocation(renderProgram, 'u_useFBO'),
          colorDeep: gl.getUniformLocation(renderProgram, 'u_colorDeep'),
          colorMid: gl.getUniformLocation(renderProgram, 'u_colorMid'),
          colorShallow: gl.getUniformLocation(renderProgram, 'u_colorShallow'),
          colorHighlight: gl.getUniformLocation(renderProgram, 'u_colorHighlight'),
          absorptionCoeff: gl.getUniformLocation(renderProgram, 'u_absorptionCoeff'),
        };

        // Responsive Canvas Sizing
        function resizeCanvas() {
          const rect = liquidPanel.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const targetW = Math.max(1, Math.floor(rect.width * dpr));
          const targetH = Math.max(1, Math.floor(rect.height * dpr));
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
        }

        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        // Pointer & Touch Water Interaction
        const mouse = { x: 0.5, y: 0.5 };
        let lastMouse = null;
        let isPointerDown = false;

        function updatePointerCoords(clientX, clientY, isClick) {
          const rect = liquidPanel.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;

          const nx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
          const ny = Math.min(1, Math.max(0, 1.0 - (clientY - rect.top) / rect.height));

          mouse.x = nx;
          mouse.y = ny;

          const offsetX = (nx - 0.5) * -7;
          const offsetY = (0.5 - ny) * -7;
          brandOverlay.style.transform = `translate3d(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0)`;

          if (isClick) {
            triggerCapillarySplash(nx, ny, 1.15);
          } else if (lastMouse) {
            const dx = nx - lastMouse.x;
            const dy = ny - lastMouse.y;
            const speed = Math.hypot(dx, dy);
            if (speed > 0.0012) {
              cursorHeading.x = cursorHeading.x * 0.55 + (dx / speed) * 0.45;
              cursorHeading.y = cursorHeading.y * 0.55 + (dy / speed) * 0.45;
              smoothCursorSpeed = Math.min(1.0, smoothCursorSpeed + speed * 8.5);

              const steps = Math.min(12, Math.ceil(speed / 0.005));
              const wakeStrength = isPointerDown
                ? -Math.min(0.62, 0.25 + speed * 5.8)
                : -Math.min(0.45, 0.16 + speed * 4.4);
              const wakeRadius = isPointerDown ? 0.052 : 0.042;

              for (let s = 1; s <= steps; s++) {
                const t = s / steps;
                if (dropQueue.length > 36) dropQueue.shift();
                dropQueue.push({
                  x: lastMouse.x + dx * t,
                  y: lastMouse.y + dy * t,
                  dirX: cursorHeading.x,
                  dirY: cursorHeading.y,
                  radius: wakeRadius,
                  strength: wakeStrength / Math.pow(steps, 0.65),
                });
              }
            }
          }

          lastMouse = { x: nx, y: ny };
        }

        liquidPanel.addEventListener('pointerdown', (e) => {
          isPointerDown = true;
          lastMouse = null;
          updatePointerCoords(e.clientX, e.clientY, true);
        });

        window.addEventListener('pointerup', () => {
          isPointerDown = false;
        });

        liquidPanel.addEventListener('pointermove', (e) => {
          updatePointerCoords(e.clientX, e.clientY, false);
        });

        liquidPanel.addEventListener('pointerleave', () => {
          lastMouse = null;
          brandOverlay.style.transform = 'translate3d(0px, 0px, 0)';
        });

        // Main 60fps Shallow-Water Physics & Optical Render Loop
        let lastRainTime = 0;

        function renderWaterSimulation(nowMs) {
          if (contextLost) return;

          const nowSec = nowMs * 0.001;
          const aspect = canvas.width / Math.max(1, canvas.height);

          // Smoothly decay cursor Kelvin wake energy
          smoothCursorSpeed *= 0.90;

          // Ambience Mode Raindrops (Calm = Mirror Still, Breeze = 0.45, Rain = 0.95)
          const ambienceScalar = ambienceMode === 'calm' ? 0.0 : ambienceMode === 'breeze' ? 0.45 : 0.95;

          if (ambienceMode === 'rain' && nowSec - lastRainTime > 0.36) {
            lastRainTime = nowSec;
            triggerCapillarySplash(
              0.12 + Math.random() * 0.76,
              0.12 + Math.random() * 0.76,
              0.55 + Math.random() * 0.45
            );
          } else if (ambienceMode === 'breeze' && nowSec - lastRainTime > 2.6) {
            lastRainTime = nowSec;
            enqueueWaterDrop(
              0.18 + Math.random() * 0.64,
              0.18 + Math.random() * 0.64,
              0.032,
              -0.14
            );
          }

          if (fboSimulationActive && readFBO && writeFBO) {
            gl.viewport(0, 0, SIM_WIDTH, SIM_HEIGHT);
            gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);

            // Step 1: Inject queued splashes / hydrodynamic cursor wakes
            if (dropQueue.length > 0) {
              gl.useProgram(dropProgram);
              bindQuadToProgram(dropProgram);
              gl.uniform1f(dropUniforms.aspect, aspect);

              while (dropQueue.length > 0) {
                const drop = dropQueue.shift();
                gl.bindFramebuffer(gl.FRAMEBUFFER, writeFBO.fb);
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, readFBO.tex);
                gl.uniform1i(dropUniforms.prevState, 0);
                gl.uniform2f(dropUniforms.dropCenter, drop.x, drop.y);
                gl.uniform2f(dropUniforms.dropDir, drop.dirX || 0.0, drop.dirY || 0.0);
                gl.uniform1f(dropUniforms.dropRadius, drop.radius);
                gl.uniform1f(dropUniforms.dropStrength, drop.strength);
                gl.drawArrays(gl.TRIANGLES, 0, 6);
                swapFBOs();
              }
            }

            // Step 2: Advance 2D Shallow-Water Wave Equation (2 sub-steps for crisp wave propagation)
            gl.useProgram(stepProgram);
            bindQuadToProgram(stepProgram);
            gl.uniform2f(stepUniforms.texelSize, 1.0 / SIM_WIDTH, 1.0 / SIM_HEIGHT);
            gl.uniform1f(stepUniforms.damping, waveDamping);

            for (let i = 0; i < 2; i++) {
              gl.bindFramebuffer(gl.FRAMEBUFFER, writeFBO.fb);
              gl.activeTexture(gl.TEXTURE0);
              gl.bindTexture(gl.TEXTURE_2D, readFBO.tex);
              gl.uniform1i(stepUniforms.prevState, 0);
              gl.drawArrays(gl.TRIANGLES, 0, 6);
              swapFBOs();
            }
          }

          // Step 3: Render Optical Water Surface to Main Screen
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.useProgram(renderProgram);
          gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
          bindQuadToProgram(renderProgram);

          if (fboSimulationActive && readFBO) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, readFBO.tex);
            gl.uniform1i(renderUniforms.waterState, 0);
            gl.uniform1i(renderUniforms.useFBO, 1);
          } else {
            gl.uniform1i(renderUniforms.useFBO, 0);
          }

          gl.uniform2f(renderUniforms.texelSize, 1.0 / SIM_WIDTH, 1.0 / SIM_HEIGHT);
          gl.uniform1f(renderUniforms.aspect, aspect);
          gl.uniform1f(renderUniforms.time, nowSec);
          gl.uniform2f(renderUniforms.mouse, mouse.x, mouse.y);
          gl.uniform2f(renderUniforms.mouseDir, cursorHeading.x, cursorHeading.y);
          gl.uniform1f(renderUniforms.mouseSpeed, smoothCursorSpeed);
          gl.uniform1f(renderUniforms.ambience, ambienceScalar);

          gl.uniform3fv(renderUniforms.colorDeep, currentThemeColors.deep);
          gl.uniform3fv(renderUniforms.colorMid, currentThemeColors.mid);
          gl.uniform3fv(renderUniforms.colorShallow, currentThemeColors.shallow);
          gl.uniform3fv(renderUniforms.colorHighlight, currentThemeColors.highlight);
          gl.uniform3fv(renderUniforms.absorptionCoeff, currentThemeColors.absorption);

          gl.drawArrays(gl.TRIANGLES, 0, 6);

          animationFrameId = requestAnimationFrame(renderWaterSimulation);
        }

        // Handle WebGL Context Loss/Restore Gracefully
        canvas.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          contextLost = true;
          if (animationFrameId) cancelAnimationFrame(animationFrameId);
        });

        canvas.addEventListener('webglcontextrestored', () => {
          contextLost = false;
          initWebGLWaterEngine();
        });

        // Start mirror-still liquid glass surface at rest
        animationFrameId = requestAnimationFrame(renderWaterSimulation);
      }

      // =========================================================================
      // 3. PLAYABLE ARCADE GAMES INSIDE LEFT PANEL ('pac123' & 'dino123')
      // =========================================================================
      const arcadeCanvas = document.getElementById('arcadeCanvas');
      const arcadeHud = document.getElementById('arcadeHud');
      const arcadeBadge = document.getElementById('arcadeBadge');
      const exitArcadeBtn = document.getElementById('exitArcadeBtn');
      const arcadeCtx = arcadeCanvas.getContext('2d');

      let activeArcadeGame = null; // null | 'pacman' | 'dino'
      let arcadeLoopId = null;

      // Retro Web Audio Synthesizer (zero external audio files)
      let audioCtx = null;
      function playArcadeTone(freq, duration, type = 'square', volume = 0.04) {
        try {
          if (!audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) audioCtx = new AudioContextClass();
          }
          if (!audioCtx) return;
          if (audioCtx.state === 'suspended') audioCtx.resume();
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
          gain.gain.setValueAtTime(volume, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start();
          osc.stop(audioCtx.currentTime + duration);
        } catch (e) {
          // Ignore audio autoplay blocks
        }
      }

      // --- 3A. GOOGLE DOODLE PAC-MAN ENGINE ---
      const PAC_ROWS = 21;
      const PAC_COLS = 19;
      // 1 = Wall, 0 = Dot, 2 = Power Pellet, 3 = Empty/Ghost House
      const PAC_BASE_MAP = [
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        [1,2,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,2,1],
        [1,0,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,0,1],
        [1,0,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [1,0,1,1,0,1,0,1,1,1,1,1,0,1,0,1,1,0,1],
        [1,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,0,1],
        [1,1,1,1,0,1,1,1,3,1,3,1,1,1,0,1,1,1,1],
        [3,3,3,1,0,1,3,3,3,3,3,3,3,1,0,1,3,3,3],
        [1,1,1,1,0,1,3,1,1,3,1,1,3,1,0,1,1,1,1],
        [3,3,3,3,0,3,3,1,3,3,3,1,3,3,0,3,3,3,3],
        [1,1,1,1,0,1,3,1,1,1,1,1,3,1,0,1,1,1,1],
        [3,3,3,1,0,1,3,3,3,3,3,3,3,1,0,1,3,3,3],
        [1,1,1,1,0,1,3,1,1,1,1,1,3,1,0,1,1,1,1],
        [1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
        [1,0,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,0,1],
        [1,2,0,1,0,0,0,0,0,3,0,0,0,0,0,1,0,2,1],
        [1,1,0,1,0,1,0,1,1,1,1,1,0,1,0,1,0,1,1],
        [1,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,0,1],
        [1,0,1,1,1,1,1,1,0,1,0,1,1,1,1,1,1,0,1],
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      ];

      let pacState = null;

      function resetPacManGame(keepScore = false) {
        const grid = PAC_BASE_MAP.map((row) => [...row]);
        let totalDots = 0;
        for (let r = 0; r < PAC_ROWS; r++) {
          for (let c = 0; c < PAC_COLS; c++) {
            if (grid[r][c] === 0 || grid[r][c] === 2) totalDots++;
          }
        }
        pacState = {
          grid,
          dotsLeft: totalDots,
          score: keepScore && pacState ? pacState.score : 0,
          lives: keepScore && pacState ? pacState.lives : 3,
          frightTimer: 0,
          wakaToggle: false,
          gameOver: false,
          pacman: { x: 9, y: 16, dir: { x: 0, y: 0 }, nextDir: { x: -1, y: 0 }, mouth: 0.2 },
          ghosts: [
            { name: 'Blinky', color: '#FF0000', x: 9, y: 8, dir: { x: 1, y: 0 }, homeX: 9, homeY: 9 },
            { name: 'Pinky', color: '#FFB8FF', x: 8, y: 10, dir: { x: 0, y: -1 }, homeX: 8, homeY: 10 },
            { name: 'Inky', color: '#00FFFF', x: 9, y: 10, dir: { x: 0, y: -1 }, homeX: 9, homeY: 10 },
            { name: 'Clyde', color: '#FFB852', x: 10, y: 10, dir: { x: 0, y: -1 }, homeX: 10, homeY: 10 },
          ],
        };
      }

      function canPacMove(grid, col, row) {
        if (row === 10 && (col < 0 || col >= PAC_COLS)) return true; // Wrap-around tunnel
        if (row < 0 || row >= PAC_ROWS || col < 0 || col >= PAC_COLS) return false;
        return grid[row][col] !== 1;
      }

      function stepPacMan(dt, nowSec) {
        if (!pacState || pacState.gameOver) return;
        const p = pacState.pacman;
        const speed = 5.4 * dt;

        if (pacState.frightTimer > 0) {
          pacState.frightTimer = Math.max(0, pacState.frightTimer - dt);
        }

        // Check tile center alignment for smooth turning
        const cx = Math.round(p.x);
        const cy = Math.round(p.y);
        const nearCenter = Math.hypot(p.x - cx, p.y - cy) < 0.16;

        if (nearCenter) {
          if (
            (p.nextDir.x !== 0 || p.nextDir.y !== 0) &&
            canPacMove(pacState.grid, cx + p.nextDir.x, cy + p.nextDir.y)
          ) {
            p.x = cx;
            p.y = cy;
            p.dir = { ...p.nextDir };
          } else if (!canPacMove(pacState.grid, cx + p.dir.x, cy + p.dir.y)) {
            p.x = cx;
            p.y = cy;
            p.dir = { x: 0, y: 0 };
          }
        }

        p.x += p.dir.x * speed;
        p.y += p.dir.y * speed;

        // Horizontal wrap-around tunnel
        if (p.x < -0.5) p.x = PAC_COLS - 0.5;
        if (p.x > PAC_COLS - 0.5) p.x = -0.5;

        // Mouth animation
        if (p.dir.x !== 0 || p.dir.y !== 0) {
          p.mouth = 0.05 + Math.abs(Math.sin(nowSec * 14)) * 0.34;
        }

        // Eat dots & power pellets
        const tileC = Math.max(0, Math.min(PAC_COLS - 1, Math.round(p.x)));
        const tileR = Math.max(0, Math.min(PAC_ROWS - 1, Math.round(p.y)));
        const cell = pacState.grid[tileR][tileC];

        if (cell === 0 || cell === 2) {
          pacState.grid[tileR][tileC] = 3;
          pacState.dotsLeft--;
          if (cell === 2) {
            pacState.score += 50;
            pacState.frightTimer = 7.5;
            playArcadeTone(520, 0.16, 'triangle', 0.05);
          } else {
            pacState.score += 10;
            pacState.wakaToggle = !pacState.wakaToggle;
            playArcadeTone(pacState.wakaToggle ? 330 : 260, 0.05, 'triangle', 0.03);
          }

          if (pacState.dotsLeft <= 0) {
            playArcadeTone(660, 0.25, 'square', 0.05);
            resetPacManGame(true);
            return;
          }
        }

        // Move Ghosts
        const ghostSpeed = (pacState.frightTimer > 0 ? 3.1 : 4.2) * dt;
        const dirs = [
          { x: 1, y: 0 },
          { x: -1, y: 0 },
          { x: 0, y: 1 },
          { x: 0, y: -1 },
        ];

        pacState.ghosts.forEach((g, idx) => {
          const gcx = Math.round(g.x);
          const gcy = Math.round(g.y);
          const gCenter = Math.hypot(g.x - gcx, g.y - gcy) < 0.14;

          if (gCenter) {
            const validDirs = dirs.filter((d) => {
              if (d.x === -g.dir.x && d.y === -g.dir.y) return false;
              return canPacMove(pacState.grid, gcx + d.x, gcy + d.y);
            });

            const choices = validDirs.length > 0 ? validDirs : dirs.filter((d) => canPacMove(pacState.grid, gcx + d.x, gcy + d.y));
            if (choices.length > 0) {
              if (pacState.frightTimer > 0 || idx === 3) {
                g.dir = choices[Math.floor(Math.random() * choices.length)];
              } else {
                // Chase Pac-Man with slight personality offset
                const targetX = p.x + (idx === 1 ? p.dir.x * 3 : 0);
                const targetY = p.y + (idx === 1 ? p.dir.y * 3 : 0);
                choices.sort((a, b) => {
                  const da = Math.hypot(gcx + a.x - targetX, gcy + a.y - targetY);
                  const db = Math.hypot(gcx + b.x - targetX, gcy + b.y - targetY);
                  return da - db;
                });
                g.dir = Math.random() < 0.8 ? choices[0] : choices[Math.floor(Math.random() * choices.length)];
              }
              g.x = gcx;
              g.y = gcy;
            }
          }

          g.x += g.dir.x * ghostSpeed;
          g.y += g.dir.y * ghostSpeed;
          if (g.x < -0.5) g.x = PAC_COLS - 0.5;
          if (g.x > PAC_COLS - 0.5) g.x = -0.5;

          // Ghost Collision
          if (Math.hypot(g.x - p.x, g.y - p.y) < 0.62) {
            if (pacState.frightTimer > 0) {
              pacState.score += 200;
              g.x = g.homeX;
              g.y = g.homeY;
              playArcadeTone(740, 0.18, 'square', 0.05);
            } else {
              pacState.lives--;
              playArcadeTone(150, 0.3, 'sawtooth', 0.05);
              if (pacState.lives <= 0) {
                pacState.gameOver = true;
              } else {
                p.x = 9;
                p.y = 16;
                p.dir = { x: 0, y: 0 };
                p.nextDir = { x: 0, y: 0 };
              }
            }
          }
        });
      }

      function drawPacMan(w, h, nowSec) {
        arcadeCtx.fillStyle = '#000000';
        arcadeCtx.fillRect(0, 0, w, h);
        if (!pacState) return;

        const topPad = 42;
        const botPad = 24;
        const cellSize = Math.floor(Math.min((w - 24) / PAC_COLS, (h - topPad - botPad) / PAC_ROWS));
        const boardW = cellSize * PAC_COLS;
        const boardH = cellSize * PAC_ROWS;
        const ox = Math.floor((w - boardW) / 2);
        const oy = Math.floor((h - boardH) / 2) + 8;

        // Top HUD (Google Doodle Arcade Style)
        arcadeCtx.fillStyle = '#FFFFFF';
        arcadeCtx.font = 'bold 12px monospace';
        arcadeCtx.textAlign = 'left';
        arcadeCtx.fillText(`1UP  ${String(pacState.score).padStart(5, '0')}`, ox, oy - 12);

        // Draw Maze Walls & Pellets
        for (let r = 0; r < PAC_ROWS; r++) {
          for (let c = 0; c < PAC_COLS; c++) {
            const val = pacState.grid[r][c];
            const px = ox + c * cellSize;
            const py = oy + r * cellSize;

            if (val === 1) {
              arcadeCtx.fillStyle = '#061547';
              arcadeCtx.fillRect(px + 1, py + 1, cellSize - 2, cellSize - 2);
              arcadeCtx.strokeStyle = '#2121FF';
              arcadeCtx.lineWidth = 1.6;
              arcadeCtx.strokeRect(px + 2, py + 2, cellSize - 4, cellSize - 4);
            } else if (val === 0) {
              arcadeCtx.fillStyle = '#FFB897';
              arcadeCtx.beginPath();
              arcadeCtx.arc(px + cellSize / 2, py + cellSize / 2, Math.max(1.8, cellSize * 0.11), 0, Math.PI * 2);
              arcadeCtx.fill();
            } else if (val === 2 && Math.sin(nowSec * 8) > -0.2) {
              arcadeCtx.fillStyle = '#FFB897';
              arcadeCtx.beginPath();
              arcadeCtx.arc(px + cellSize / 2, py + cellSize / 2, Math.max(3.6, cellSize * 0.26), 0, Math.PI * 2);
              arcadeCtx.fill();
            }
          }
        }

        // Draw Pac-Man
        const p = pacState.pacman;
        const pacPx = ox + (p.x + 0.5) * cellSize;
        const pacPy = oy + (p.y + 0.5) * cellSize;
        const pacR = cellSize * 0.42;
        let angle = 0;
        if (p.dir.x === -1) angle = Math.PI;
        else if (p.dir.y === -1) angle = -Math.PI / 2;
        else if (p.dir.y === 1) angle = Math.PI / 2;

        arcadeCtx.fillStyle = '#FFFF00';
        arcadeCtx.beginPath();
        arcadeCtx.moveTo(pacPx, pacPy);
        arcadeCtx.arc(pacPx, pacPy, pacR, angle + p.mouth * Math.PI, angle + (2 - p.mouth) * Math.PI);
        arcadeCtx.closePath();
        arcadeCtx.fill();

        // Draw Ghosts
        pacState.ghosts.forEach((g) => {
          const gx = ox + (g.x + 0.5) * cellSize;
          const gy = oy + (g.y + 0.5) * cellSize;
          const gr = cellSize * 0.41;
          const frightened = pacState.frightTimer > 0;
          const blinkWhite = frightened && pacState.frightTimer < 2.2 && Math.floor(nowSec * 8) % 2 === 0;

          arcadeCtx.fillStyle = frightened ? (blinkWhite ? '#FFFFFF' : '#2121FF') : g.color;
          arcadeCtx.beginPath();
          arcadeCtx.arc(gx, gy - gr * 0.12, gr, Math.PI, 0, false);
          arcadeCtx.lineTo(gx + gr, gy + gr * 0.85);
          arcadeCtx.lineTo(gx + gr * 0.33, gy + gr * 0.55);
          arcadeCtx.lineTo(gx, gy + gr * 0.85);
          arcadeCtx.lineTo(gx - gr * 0.33, gy + gr * 0.55);
          arcadeCtx.lineTo(gx - gr, gy + gr * 0.85);
          arcadeCtx.closePath();
          arcadeCtx.fill();

          // Eyes
          arcadeCtx.fillStyle = '#FFFFFF';
          arcadeCtx.beginPath();
          arcadeCtx.arc(gx - gr * 0.34, gy - gr * 0.18, gr * 0.24, 0, Math.PI * 2);
          arcadeCtx.arc(gx + gr * 0.34, gy - gr * 0.18, gr * 0.24, 0, Math.PI * 2);
          arcadeCtx.fill();

          arcadeCtx.fillStyle = frightened ? '#FF0000' : '#0B1D78';
          arcadeCtx.beginPath();
          arcadeCtx.arc(gx - gr * 0.34 + g.dir.x * 1.4, gy - gr * 0.18 + g.dir.y * 1.4, gr * 0.12, 0, Math.PI * 2);
          arcadeCtx.arc(gx + gr * 0.34 + g.dir.x * 1.4, gy - gr * 0.18 + g.dir.y * 1.4, gr * 0.12, 0, Math.PI * 2);
          arcadeCtx.fill();
        });

        // Bottom Lives & Controls Hint
        for (let i = 0; i < pacState.lives; i++) {
          const lx = ox + 10 + i * 18;
          const ly = oy + boardH + 12;
          arcadeCtx.fillStyle = '#FFFF00';
          arcadeCtx.beginPath();
          arcadeCtx.moveTo(lx, ly);
          arcadeCtx.arc(lx, ly, 6, 0.25 * Math.PI, 1.75 * Math.PI);
          arcadeCtx.closePath();
          arcadeCtx.fill();
        }

        arcadeCtx.fillStyle = 'rgba(255,255,255,0.55)';
        arcadeCtx.font = '10px monospace';
        arcadeCtx.textAlign = 'right';
        arcadeCtx.fillText('Arrows / WASD / Swipe', ox + boardW, oy + boardH + 15);

        if (pacState.gameOver) {
          arcadeCtx.fillStyle = 'rgba(0, 0, 0, 0.78)';
          arcadeCtx.fillRect(ox, oy + boardH * 0.38, boardW, boardH * 0.24);
          arcadeCtx.fillStyle = '#FF0000';
          arcadeCtx.font = 'bold 18px monospace';
          arcadeCtx.textAlign = 'center';
          arcadeCtx.fillText('GAME OVER', ox + boardW / 2, oy + boardH * 0.49);
          arcadeCtx.fillStyle = '#FFFF00';
          arcadeCtx.font = '11px monospace';
          arcadeCtx.fillText('Press Space or Tap to Retry', ox + boardW / 2, oy + boardH * 0.57);
        }
      }

      // --- 3B. CHROME DINO RUNNER ENGINE ('dino123') ---
      let dinoState = null;

      function resetDinoGame() {
        const prevHi = dinoState ? dinoState.hiScore : 0;
        dinoState = {
          hiScore: prevHi,
          score: 0,
          speed: 320,
          dinoY: 0,
          dinoVy: 0,
          isDucking: false,
          obstacles: [],
          spawnTimer: 0.9,
          clouds: [
            { x: 110, y: 65, speed: 24 },
            { x: 290, y: 45, speed: 18 },
            { x: 430, y: 80, speed: 28 },
          ],
          groundOffset: 0,
          gameOver: false,
        };
      }

      function dinoJump() {
        if (!dinoState) return;
        if (dinoState.gameOver) {
          resetDinoGame();
          return;
        }
        if (dinoState.dinoY <= 0.5) {
          dinoState.dinoVy = 540;
          dinoState.isDucking = false;
          playArcadeTone(480, 0.08, 'square', 0.04);
        }
      }

      function stepDino(dt, width) {
        if (!dinoState || dinoState.gameOver) return;

        dinoState.score += dt * 14;
        dinoState.speed = Math.min(680, 320 + dinoState.score * 0.28);
        dinoState.groundOffset = (dinoState.groundOffset + dinoState.speed * dt) % 24;

        // Clouds
        dinoState.clouds.forEach((c) => {
          c.x -= c.speed * dt;
          if (c.x < -50) c.x = width + 40;
        });

        // Dino Vertical Jump Physics
        if (dinoState.dinoY > 0 || dinoState.dinoVy > 0) {
          dinoState.dinoY += dinoState.dinoVy * dt;
          dinoState.dinoVy -= 1580 * dt;
          if (dinoState.dinoY <= 0) {
            dinoState.dinoY = 0;
            dinoState.dinoVy = 0;
          }
        }

        // Spawn Cacti & Pterodactyls
        dinoState.spawnTimer -= dt;
        if (dinoState.spawnTimer <= 0) {
          const isBird = dinoState.score > 160 && Math.random() < 0.28;
          if (isBird) {
            dinoState.obstacles.push({
              type: 'bird',
              x: width + 30,
              yOffset: Math.random() < 0.5 ? 26 : 52,
              w: 32,
              h: 20,
            });
          } else {
            const count = Math.random() < 0.35 ? 2 : 1;
            dinoState.obstacles.push({
              type: 'cactus',
              x: width + 30,
              yOffset: 0,
              w: count === 2 ? 28 : 16,
              h: Math.random() < 0.5 ? 36 : 28,
              count,
            });
          }
          dinoState.spawnTimer = Math.max(0.72, 1.55 - dinoState.score * 0.0012 + Math.random() * 0.45);
        }

        // Move Obstacles & Hitbox Check
        const dinoX = 48;
        const dinoW = dinoState.isDucking && dinoState.dinoY === 0 ? 34 : 24;
        const dinoH = dinoState.isDucking && dinoState.dinoY === 0 ? 22 : 38;

        for (let i = dinoState.obstacles.length - 1; i >= 0; i--) {
          const ob = dinoState.obstacles[i];
          ob.x -= dinoState.speed * dt;
          if (ob.x + ob.w < -20) {
            dinoState.obstacles.splice(i, 1);
            continue;
          }

          // Forgiving AABB collision box
          const hitX = dinoX + 5 < ob.x + ob.w - 4 && dinoX + dinoW - 5 > ob.x + 4;
          const hitY = dinoState.dinoY + 4 < ob.yOffset + ob.h - 4 && dinoState.dinoY + dinoH - 4 > ob.yOffset + 4;
          if (hitX && hitY) {
            dinoState.gameOver = true;
            dinoState.hiScore = Math.max(dinoState.hiScore, Math.floor(dinoState.score));
            playArcadeTone(140, 0.25, 'sawtooth', 0.05);
          }
        }
      }

      function drawDino(w, h, nowSec) {
        const dark = isDarkMode;
        arcadeCtx.fillStyle = dark ? '#121316' : '#F7F7F7';
        arcadeCtx.fillRect(0, 0, w, h);
        if (!dinoState) return;

        const fg = dark ? '#E4E4E7' : '#535353';
        const groundY = Math.floor(h * 0.74);

        // Score & HI Header
        arcadeCtx.fillStyle = fg;
        arcadeCtx.font = 'bold 13px monospace';
        arcadeCtx.textAlign = 'right';
        const sc = String(Math.floor(dinoState.score)).padStart(5, '0');
        const hi = String(Math.floor(dinoState.hiScore)).padStart(5, '0');
        arcadeCtx.fillText(`HI ${hi}  ${sc}`, w - 20, 44);

        // Clouds
        arcadeCtx.fillStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(83,83,83,0.18)';
        dinoState.clouds.forEach((c) => {
          arcadeCtx.fillRect(c.x, c.y, 34, 8);
          arcadeCtx.fillRect(c.x + 8, c.y - 5, 18, 6);
        });

        // Horizon Line & Pebbles
        arcadeCtx.strokeStyle = fg;
        arcadeCtx.lineWidth = 1.5;
        arcadeCtx.beginPath();
        arcadeCtx.moveTo(16, groundY);
        arcadeCtx.lineTo(w - 16, groundY);
        arcadeCtx.stroke();

        arcadeCtx.fillStyle = fg;
        for (let gx = 20 - dinoState.groundOffset; gx < w - 20; gx += 24) {
          arcadeCtx.fillRect(gx, groundY + 4, 4, 1.5);
          arcadeCtx.fillRect(gx + 11, groundY + 8, 2, 1.5);
        }

        // Draw T-Rex
        const dx = 48;
        const dy = groundY - dinoState.dinoY;
        const ducking = dinoState.isDucking && dinoState.dinoY === 0;
        const legFrame = Math.floor(nowSec * 16) % 2;

        arcadeCtx.fillStyle = fg;
        if (ducking) {
          arcadeCtx.fillRect(dx, dy - 20, 34, 14);
          arcadeCtx.fillRect(dx + 24, dy - 23, 14, 12);
          arcadeCtx.fillStyle = dark ? '#121316' : '#F7F7F7';
          arcadeCtx.fillRect(dx + 31, dy - 20, 3, 3);
        } else {
          // Head & Snout
          arcadeCtx.fillRect(dx + 10, dy - 38, 18, 13);
          arcadeCtx.fillRect(dx + 10, dy - 28, 12, 4);
          // Eye
          arcadeCtx.fillStyle = dark ? '#121316' : '#F7F7F7';
          arcadeCtx.fillRect(dx + 14, dy - 35, 3, 3);
          arcadeCtx.fillStyle = fg;
          // Torso & Tail
          arcadeCtx.fillRect(dx + 4, dy - 25, 15, 16);
          arcadeCtx.fillRect(dx - 3, dy - 22, 7, 9);
          arcadeCtx.fillRect(dx + 19, dy - 21, 5, 3);
          // Running Legs
          if (dinoState.dinoY > 0) {
            arcadeCtx.fillRect(dx + 6, dy - 9, 4, 9);
            arcadeCtx.fillRect(dx + 14, dy - 9, 4, 9);
          } else if (legFrame === 0) {
            arcadeCtx.fillRect(dx + 6, dy - 9, 4, 9);
            arcadeCtx.fillRect(dx + 14, dy - 9, 4, 5);
          } else {
            arcadeCtx.fillRect(dx + 6, dy - 9, 4, 5);
            arcadeCtx.fillRect(dx + 14, dy - 9, 4, 9);
          }
        }

        // Draw Obstacles (Cacti & Pterodactyls)
        dinoState.obstacles.forEach((ob) => {
          const oy = groundY - ob.yOffset;
          if (ob.type === 'cactus') {
            for (let c = 0; c < ob.count; c++) {
              const cx = ob.x + c * 14;
              arcadeCtx.fillRect(cx + 4, oy - ob.h, 6, ob.h);
              arcadeCtx.fillRect(cx, oy - ob.h * 0.65, 4, 3);
              arcadeCtx.fillRect(cx, oy - ob.h * 0.8, 3, ob.h * 0.18);
              arcadeCtx.fillRect(cx + 10, oy - ob.h * 0.55, 4, 3);
              arcadeCtx.fillRect(cx + 11, oy - ob.h * 0.72, 3, ob.h * 0.2);
            }
          } else {
            const wingUp = Math.floor(nowSec * 10) % 2 === 0;
            arcadeCtx.fillRect(ob.x, oy - 12, 28, 7);
            arcadeCtx.fillRect(ob.x - 4, oy - 10, 6, 4);
            if (wingUp) {
              arcadeCtx.fillRect(ob.x + 8, oy - 22, 10, 10);
            } else {
              arcadeCtx.fillRect(ob.x + 8, oy - 5, 10, 8);
            }
          }
        });

        arcadeCtx.fillStyle = dark ? 'rgba(255,255,255,0.45)' : 'rgba(83,83,83,0.6)';
        arcadeCtx.font = '10px monospace';
        arcadeCtx.textAlign = 'center';
        arcadeCtx.fillText('Space / Up / Tap = Jump   |   Down = Duck', w / 2, h - 16);

        if (dinoState.gameOver) {
          arcadeCtx.fillStyle = fg;
          arcadeCtx.font = 'bold 16px monospace';
          arcadeCtx.fillText('G A M E   O V E R', w / 2, groundY - 68);
          arcadeCtx.font = '11px monospace';
          arcadeCtx.fillText('Press Space or Tap to Restart', w / 2, groundY - 48);
        }
      }

      let lastArcadeFrameTime = 0;
      function runArcadeLoop(nowMs) {
        if (!activeArcadeGame) return;
        const dt = Math.min(0.05, (nowMs - (lastArcadeFrameTime || nowMs)) * 0.001);
        lastArcadeFrameTime = nowMs;
        const nowSec = nowMs * 0.001;

        const rect = liquidPanel.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.max(1, Math.floor(rect.width * dpr));
        const targetH = Math.max(1, Math.floor(rect.height * dpr));
        if (arcadeCanvas.width !== targetW || arcadeCanvas.height !== targetH) {
          arcadeCanvas.width = targetW;
          arcadeCanvas.height = targetH;
        }

        arcadeCtx.save();
        arcadeCtx.scale(dpr, dpr);

        if (activeArcadeGame === 'pacman') {
          stepPacMan(dt, nowSec);
          drawPacMan(rect.width, rect.height, nowSec);
        } else if (activeArcadeGame === 'dino') {
          stepDino(dt, rect.width);
          drawDino(rect.width, rect.height, nowSec);
        }

        arcadeCtx.restore();
        arcadeLoopId = requestAnimationFrame(runArcadeLoop);
      }

      function activateArcadeMode(mode) {
        activeArcadeGame = mode;
        lastArcadeFrameTime = performance.now();
        liquidPanel.classList.add('arcade-active');
        brandOverlay.classList.add('hidden');
        arcadeCanvas.classList.remove('hidden');
        arcadeHud.classList.remove('hidden');

        if (mode === 'pacman') {
          arcadeBadge.textContent = 'GOOGLE PAC-MAN';
          resetPacManGame(false);
          showToast('Cheat code pac123: Google Pac-Man activated!');
        } else if (mode === 'dino') {
          arcadeBadge.textContent = 'CHROME DINO';
          resetDinoGame();
          showToast('Cheat code dino123: Chrome Dino Runner activated!');
        }

        if (arcadeLoopId) cancelAnimationFrame(arcadeLoopId);
        arcadeLoopId = requestAnimationFrame(runArcadeLoop);
      }

      function exitArcadeMode() {
        if (!activeArcadeGame) return;
        activeArcadeGame = null;
        if (arcadeLoopId) cancelAnimationFrame(arcadeLoopId);
        liquidPanel.classList.remove('arcade-active');
        arcadeCanvas.classList.add('hidden');
        arcadeHud.classList.add('hidden');
        brandOverlay.classList.remove('hidden');
        triggerCapillarySplash(0.5, 0.5, 1.2);
        showToast('Returned to optical liquid surface');
      }

      exitArcadeBtn.addEventListener('click', exitArcadeMode);

      // Touch / Tap Controls on Arcade Canvas
      let touchStart = null;
      arcadeCanvas.addEventListener('pointerdown', (e) => {
        touchStart = { x: e.clientX, y: e.clientY };
        if (activeArcadeGame === 'pacman' && pacState && pacState.gameOver) {
          resetPacManGame(false);
        } else if (activeArcadeGame === 'dino') {
          dinoJump();
        }
      });

      arcadeCanvas.addEventListener('pointerup', (e) => {
        if (activeArcadeGame === 'pacman' && pacState && touchStart) {
          const dx = e.clientX - touchStart.x;
          const dy = e.clientY - touchStart.y;
          if (Math.hypot(dx, dy) > 18) {
            if (Math.abs(dx) > Math.abs(dy)) {
              pacState.pacman.nextDir = { x: dx > 0 ? 1 : -1, y: 0 };
            } else {
              pacState.pacman.nextDir = { x: 0, y: dy > 0 ? 1 : -1 };
            }
          }
        }
        touchStart = null;
      });

      // =========================================================================
      // 4. KEYBOARD CHEAT-CODE LISTENER ('red', 'blue', 'green', 'pac123', 'dino123')
      // =========================================================================
      let cheatBuffer = '';

      window.addEventListener('keydown', (e) => {
        const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
        const isTypingInInput = activeTag === 'input' || activeTag === 'textarea';

        // Arcade gameplay controls when an Easter-egg game is running
        if (activeArcadeGame && !isTypingInInput) {
          if (e.key === 'Escape') {
            exitArcadeMode();
            return;
          }
          if (activeArcadeGame === 'pacman' && pacState) {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
              e.preventDefault();
            }
            if (pacState.gameOver && e.key === ' ') {
              resetPacManGame(false);
              return;
            }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') pacState.pacman.nextDir = { x: 0, y: -1 };
            else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') pacState.pacman.nextDir = { x: 0, y: 1 };
            else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') pacState.pacman.nextDir = { x: -1, y: 0 };
            else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') pacState.pacman.nextDir = { x: 1, y: 0 };
          } else if (activeArcadeGame === 'dino' && dinoState) {
            if (['ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
              e.preventDefault();
            }
            if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
              dinoJump();
            } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
              dinoState.isDucking = true;
            }
          }
        }

        // Ignore cheat codes while user is typing email or password
        if (isTypingInInput) return;

        if (e.key.length === 1 && /[a-zA-Z0-9]/.test(e.key)) {
          cheatBuffer = (cheatBuffer + e.key.toLowerCase()).slice(-16);

          if (cheatBuffer.endsWith('blue')) {
            applyColorPalette(PRESET_THEMES[1], true);
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('red') || cheatBuffer.endsWith('wine')) {
            applyColorPalette(PRESET_THEMES[0], true);
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('green') || cheatBuffer.endsWith('emerald')) {
            applyColorPalette(PRESET_THEMES[2], true);
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('pac123')) {
            activateArcadeMode('pacman');
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('dino123')) {
            activateArcadeMode('dino');
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('water') || cheatBuffer.endsWith('liquid')) {
            exitArcadeMode();
            cheatBuffer = '';
          }
        }
      });

      window.addEventListener('keyup', (e) => {
        if (activeArcadeGame === 'dino' && dinoState && (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S')) {
          dinoState.isDucking = false;
        }
      });

      // =========================================================================
      // 5. UI CONTROLS, DARK/LIGHT THEME & CUSTOMIZER WIRING
      // =========================================================================
      const body = document.body;
      const htmlEl = document.documentElement;
      const themeToggleBtn = document.getElementById('themeToggleBtn');
      const passwordInput = document.getElementById('passwordInput');
      const togglePasswordBtn = document.getElementById('togglePasswordBtn');
      const eyeIconOpen = document.getElementById('eyeIconOpen');
      const eyeIconClosed = document.getElementById('eyeIconClosed');
      const loginForm = document.getElementById('loginForm');
      const emailInput = document.getElementById('emailInput');
      const forgotPasswordBtn = document.getElementById('forgotPasswordBtn');

      const floatingKeyBtn = document.getElementById('floatingKeyBtn');
      const colorPalettePopover = document.getElementById('colorPalettePopover');
      const closePaletteBtn = document.getElementById('closePaletteBtn');
      const customColorPicker = document.getElementById('customColorPicker');
      const dampingSlider = document.getElementById('dampingSlider');
      const dampingValueLabel = document.getElementById('dampingValueLabel');
      const ambienceLabel = document.getElementById('ambienceLabel');
      const pulseRippleBtn = document.getElementById('pulseRippleBtn');
      const autofillBtn = document.getElementById('autofillBtn');
      const statusToast = document.getElementById('statusToast');
      const toastMessage = document.getElementById('toastMessage');

      let toastTimeout = null;
      function showToast(message) {
        toastMessage.textContent = message;
        statusToast.classList.remove('toast-hidden');
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
          statusToast.classList.add('toast-hidden');
        }, 2800);
      }

      // Dark / Light Theme Toggle
      themeToggleBtn.addEventListener('click', () => {
        isDarkMode = !isDarkMode;
        if (isDarkMode) {
          body.classList.remove('theme-light');
          body.classList.add('theme-dark');
          htmlEl.classList.add('dark');
          showToast(`Dark Mode (${currentThemeColors.name})`);
        } else {
          body.classList.remove('theme-dark');
          body.classList.add('theme-light');
          htmlEl.classList.remove('dark');
          showToast(`Light Mode (${currentThemeColors.name})`);
        }
        if (!activeArcadeGame) {
          triggerCapillarySplash(0.5, 0.5, 0.9);
        }
      });

      // Show / Hide Password Toggle
      togglePasswordBtn.addEventListener('click', () => {
        const isPassword = passwordInput.type === 'password';
        passwordInput.type = isPassword ? 'text' : 'password';
        if (isPassword) {
          passwordInput.classList.remove('password-masked');
          eyeIconOpen.classList.add('hidden');
          eyeIconClosed.classList.remove('hidden');
          if (passwordInput.value === '••••••••••••') {
            passwordInput.value = 'Attendo@2026';
          }
        } else {
          passwordInput.classList.add('password-masked');
          eyeIconOpen.classList.remove('hidden');
          eyeIconClosed.classList.add('hidden');
        }
      });

      // Forgot Password Action
      forgotPasswordBtn.addEventListener('click', () => {
        const email = emailInput.value.trim() || 'workmail@gmail.com';
        showToast(`Password reset link sent to ${email}`);
      });

      // Synchronize input fields into React props state
      if (emailInput) {
        emailInput.addEventListener('input', (e) => {
          if (props.setLoginForm) {
            props.setLoginForm(prev => ({ ...prev, email: e.target.value }));
          }
        });
      }

      if (passwordInput) {
        passwordInput.addEventListener('input', (e) => {
          if (props.setLoginForm) {
            props.setLoginForm(prev => ({ ...prev, password: e.target.value }));
          }
        });
      }

      // Real Sign In Button Authentication Execution
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = emailInput ? emailInput.value.trim() : '';
        const password = passwordInput ? passwordInput.value.trim() : '';

        if (!email || !password) {
          showToast('Please enter your work email / ID and password.');
          return;
        }

        if (!activeArcadeGame) {
          triggerCapillarySplash(0.5, 0.5, 1.25);
        }

        if (props.setLoginForm) {
          props.setLoginForm({ email, password });
        }

        if (props.handleLogin) {
          props.handleLogin({ email, password });
        } else {
          showToast(`Welcome back to Attendo, ${email}`);
        }
      });

      // Bottom-Right Gold Key Customizer Popover
      floatingKeyBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        colorPalettePopover.classList.toggle('hidden-popover');
      });

      closePaletteBtn.addEventListener('click', () => {
        colorPalettePopover.classList.add('hidden-popover');
      });

      document.addEventListener('click', (e) => {
        if (!colorPalettePopover.contains(e.target) && !floatingKeyBtn.contains(e.target)) {
          colorPalettePopover.classList.add('hidden-popover');
        }
      });

      customColorPicker.addEventListener('input', (e) => {
        applyColorPalette(buildWaterPaletteFromHex(e.target.value), false);
      });

      // Cheat-code buttons inside popover
      document.querySelectorAll('.cheat-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          const code = chip.dataset.cheat;
          if (code === 'red') applyColorPalette(PRESET_THEMES[0], true);
          else if (code === 'blue') applyColorPalette(PRESET_THEMES[1], true);
          else if (code === 'green') applyColorPalette(PRESET_THEMES[2], true);
          else if (code === 'pac123') activateArcadeMode('pacman');
          else if (code === 'dino123') activateArcadeMode('dino');
        });
      });

      // Ambience Mode Selector (Still, Breeze, Rain)
      const ambienceButtons = document.querySelectorAll('.ambience-btn');
      ambienceButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          ambienceMode = btn.dataset.ambience;
          ambienceButtons.forEach((b) => {
            b.classList.remove('active', 'border-rose-500/60', 'bg-rose-900/80', 'text-white', '[.theme-light_&]:bg-rose-800', '[.theme-light_&]:text-white', '[.theme-light_&]:border-rose-800');
            b.classList.add('border-rose-900/50', 'bg-rose-950/40', 'text-rose-200/75', '[.theme-light_&]:bg-stone-100', '[.theme-light_&]:text-stone-600', '[.theme-light_&]:border-stone-200');
          });
          btn.classList.add('active');
          btn.style.borderColor = currentThemeColors.accentLight;
          btn.style.backgroundColor = currentThemeColors.hex;
          btn.style.color = '#ffffff';

          ambienceLabel.textContent =
            ambienceMode === 'calm' ? 'Mirror Still' : ambienceMode === 'breeze' ? 'Gentle Breeze' : 'Soft Rain';
          if (ambienceMode !== 'calm') {
            triggerCapillarySplash(0.5, 0.5, 0.95);
          }
        });
      });

      dampingSlider.addEventListener('input', (e) => {
        waveDamping = parseFloat(e.target.value);
        if (waveDamping >= 0.992) {
          dampingValueLabel.textContent = 'Glassy Glide';
        } else if (waveDamping >= 0.985) {
          dampingValueLabel.textContent = 'Silky';
        } else {
          dampingValueLabel.textContent = 'Crisp';
        }
      });

      pulseRippleBtn.addEventListener('click', () => {
        if (activeArcadeGame) exitArcadeMode();
        triggerCapillarySplash(0.28 + Math.random() * 0.44, 0.28 + Math.random() * 0.44, 1.2);
      });

      autofillBtn.addEventListener('click', () => {
        emailInput.value = 'engineer@autocrat.io';
        passwordInput.value = 'Attendo@2026';
        showToast('Demo credentials populated');
      });

      // Initialize theme from localStorage ('red', 'blue', 'green')
      const savedThemeId = localStorage.getItem('attendo-color-theme');
      let initialPreset = PRESET_THEMES[0];
      if (savedThemeId === 'blue') initialPreset = PRESET_THEMES[1];
      else if (savedThemeId === 'green') initialPreset = PRESET_THEMES[2];

      applyColorPalette(initialPreset, false);
      initWebGLWaterEngine();

      // =========================================================================
      // TAB CONTROLS: PROFILES VS THEMES
      // =========================================================================
      const tabProfilesBtn = document.getElementById('tabProfilesBtn');
      const tabThemesBtn = document.getElementById('tabThemesBtn');
      const profilesView = document.getElementById('profilesView');
      const themesView = document.getElementById('themesView');

      if (tabProfilesBtn && tabThemesBtn && profilesView && themesView) {
        tabProfilesBtn.addEventListener('click', () => {
          tabProfilesBtn.classList.add('active');
          tabThemesBtn.classList.remove('active');
          profilesView.classList.remove('hidden');
          themesView.classList.add('hidden');
        });

        tabThemesBtn.addEventListener('click', () => {
          tabThemesBtn.classList.add('active');
          tabProfilesBtn.classList.remove('active');
          themesView.classList.remove('hidden');
          profilesView.classList.add('hidden');
        });
      }

      // Quick Profile Selection: Auto-fills email & password and sets React state
      document.querySelectorAll('.profile-card-item').forEach((item) => {
        item.addEventListener('click', () => {
          const email = item.getAttribute('data-email') || '';
          const pass = item.getAttribute('data-pass') || '';
          const name = item.getAttribute('data-name') || '';

          if (emailInput) emailInput.value = email;
          if (passwordInput) {
            passwordInput.value = pass;
            passwordInput.classList.remove('password-masked');
          }

          if (props.setLoginForm) {
            props.setLoginForm({ email, password: pass });
          }
          if (props.setLoginError) {
            props.setLoginError('');
          }

          triggerCapillarySplash(0.5, 0.5, 1.15);
          showToast(`Profile selected: ${name}. Click Sign In to enter!`);
          if (colorPalettePopover) {
            colorPalettePopover.classList.add('hidden-popover');
          }
        });
      });
