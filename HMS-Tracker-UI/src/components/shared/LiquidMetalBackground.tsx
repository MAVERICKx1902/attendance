import React, { useEffect, useRef } from 'react'

export type LiquidMetalTheme = 'burgundy' | 'sapphire' | 'emerald' | 'purple'

interface LiquidMetalBackgroundProps {
  className?: string
  intensity?: number
  speed?: number
  interactiveContainerRef?: React.RefObject<HTMLElement | null>
  theme?: LiquidMetalTheme
}

export function LiquidMetalBackground({
  className = '',
  intensity = 1.0,
  speed = 1.0,
  interactiveContainerRef,
  theme = 'sapphire'
}: LiquidMetalBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false
    })

    if (!gl) {
      console.warn('WebGL not supported for LiquidMetalBackground')
      return
    }

    // Vertex Shader: Fullscreen Quad
    const vsSource = `
      attribute vec2 a_position;
      varying vec2 v_uv;
      void main() {
        v_uv = (a_position + 1.0) * 0.5;
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `

    // Fragment Shader: Ultra-Smooth Molten Liquid Metal with Dynamic Wake & Wave Ripples
    const fsSource = `
      precision highp float;
      varying vec2 v_uv;
      uniform vec2 u_resolution;
      uniform float u_time;
      uniform vec2 u_mouse;
      uniform vec2 u_mouse_vel;
      uniform float u_hover;
      uniform float u_intensity;
      uniform vec2 u_clicks[3];
      uniform float u_click_times[3];
      uniform float u_theme;

      // Smooth 2D rotation
      mat2 rot(float a) {
        float c = cos(a), s = sin(a);
        return mat2(c, -s, s, c);
      }

      // Continuous, ultra-silky fluid field with organic folds and subtle wave ripples
      float fluidField(vec2 p, float t, vec2 m, vec2 mVel, float hover) {
        // Distance to cursor in shader UV coordinates
        vec2 dM = p - m;
        float dist = length(dM);

        // Responsive cursor displacement & fluid wake
        float mRadius = 0.65;
        float mFactor = smoothstep(mRadius, 0.0, dist) * hover;
        float velSpeed = clamp(length(mVel) * 1.5, 0.0, 1.0);
        
        vec2 mDisplacement = normalize(dM + vec2(0.0001)) * mFactor * (0.07 + velSpeed * 0.14);
        vec2 mSwirl = vec2(-dM.y, dM.x) * mFactor * (0.16 + velSpeed * 0.5);

        vec2 pos = p * 1.85 + mDisplacement + mSwirl;

        // Organic multi-harmonic domain warping for molten sapphire silk folds
        for (int i = 1; i <= 4; i++) {
          float fi = float(i);
          pos += vec2(
            sin(pos.y * 1.18 + t * 0.34 * fi + fi * 1.4) * (0.42 / fi),
            cos(pos.x * 1.14 - t * 0.29 * fi + fi * 1.0) * (0.42 / fi)
          );
        }

        float v = sin(pos.x * 1.25 + pos.y * 1.05 + t * 0.28) * 0.68;
        v += cos(length(pos) * 1.15 - t * 0.38) * 0.28;

        // Subtle, physical click ripple wave (delicate propagating wave crest)
        for (int i = 0; i < 3; i++) {
          float ct = u_click_times[i];
          if (ct >= 0.0 && ct < 2.4) {
            vec2 cDiff = p - u_clicks[i];
            float cDist = length(cDiff);
            float speed = 1.75;
            float waveRadius = ct * speed;
            float waveDist = cDist - waveRadius;
            
            // Tight gaussian envelope around the expanding wave front
            float envelope = exp(-waveDist * waveDist * 36.0) * exp(-ct * 1.7);
            
            // Subtle wave distortion on the metallic surface
            float ripple = sin(waveDist * 18.0) * envelope * 0.12;
            v += ripple;
          }
        }

        return v * u_intensity;
      }

      void main() {
        // High-precision aspect-ratio correction
        vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
        vec2 mouse = (u_mouse - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);

        float t = u_time * 0.32;

        // Central-difference sampling for ultra-smooth, artifact-free surface normals
        float eps = 0.005;
        float h  = fluidField(uv, t, mouse, u_mouse_vel, u_hover);
        float hR = fluidField(uv + vec2(eps, 0.0), t, mouse, u_mouse_vel, u_hover);
        float hL = fluidField(uv - vec2(eps, 0.0), t, mouse, u_mouse_vel, u_hover);
        float hU = fluidField(uv + vec2(0.0, eps), t, mouse, u_mouse_vel, u_hover);
        float hD = fluidField(uv - vec2(0.0, eps), t, mouse, u_mouse_vel, u_hover);

        // Smooth surface normal vector with rich, silky curvature
        vec3 normal = normalize(vec3((hL - hR) / (2.0 * eps), (hD - hU) / (2.0 * eps), 0.70));

        // Two cinematic studio key lights + interactive mouse light source
        vec3 light1 = normalize(vec3(0.55, 0.85, 1.0));
        vec3 light2 = normalize(vec3(-0.75, -0.5, 0.7));
        
        // Interactive light following cursor
        vec3 mouseLightPos = vec3(mouse, 0.35);
        vec3 lightMouse = normalize(mouseLightPos - vec3(uv, h * 0.08));
        float distMouseLight = length(mouseLightPos - vec3(uv, h * 0.08));
        float mouseAtten = 1.0 / (1.0 + distMouseLight * distMouseLight * 6.0);

        vec3 eye = vec3(0.0, 0.0, 1.0);

        // Diffuse components
        float diff1 = max(dot(normal, light1), 0.0);
        float diff2 = max(dot(normal, light2), 0.0);
        float diffMouse = max(dot(normal, lightMouse), 0.0) * mouseAtten * u_hover;

        // Specular reflections
        vec3 refl1 = reflect(-light1, normal);
        vec3 refl2 = reflect(-light2, normal);
        vec3 reflMouse = reflect(-lightMouse, normal);

        // Multi-lobe metallic specular highlights
        float specSharp = pow(max(dot(refl1, eye), 0.0), 52.0);
        float specBroad = pow(max(dot(refl1, eye), 0.0), 14.0);
        float specRim   = pow(max(dot(refl2, eye), 0.0), 22.0);
        float specMouse = pow(max(dot(reflMouse, eye), 0.0), 38.0) * mouseAtten * u_hover;

        // Luxurious Fresnel glow on fluid silhouette ridges
        float fresnel = pow(1.0 - max(dot(normal, eye), 0.0), 2.8);

        // Theme-Harmonized Molten Fluid Palette
        vec3 colDeepTone;
        vec3 colRichMid;
        vec3 colVividHighlight;
        vec3 colSheen;
        vec3 colLiquidChrome;

        if (u_theme < 0.5) {
          // Curated Molten Burgundy & Deep Bordeaux Velvet Wine Palette
          colDeepTone       = vec3(0.09,  0.010, 0.028);  // Deep velvet wine depth (#180309)
          colRichMid        = vec3(0.48,  0.045, 0.155);  // Rich Bordeaux burgundy (#7a0c28)
          colVividHighlight = vec3(0.85,  0.110, 0.280);  // Radiant ruby garnet (#d91c47)
          colSheen          = vec3(1.00,  0.420, 0.580);  // Iridescent rose wine fold sheen
          colLiquidChrome   = vec3(1.00,  0.940, 0.960);  // Rose-platinum specular highlight
        } else if (u_theme < 1.5) {
          // Molten Sapphire & Royal Velvet Palette
          colDeepTone       = vec3(0.012, 0.035, 0.20);
          colRichMid        = vec3(0.055, 0.210, 0.76);
          colVividHighlight = vec3(0.180, 0.480, 0.98);
          colSheen          = vec3(0.380, 0.820, 1.00);
          colLiquidChrome   = vec3(0.940, 0.970, 1.00);
        } else if (u_theme < 2.5) {
          // Emerald
          colDeepTone       = vec3(0.008, 0.045, 0.028);
          colRichMid        = vec3(0.035, 0.380, 0.22);
          colVividHighlight = vec3(0.080, 0.780, 0.48);
          colSheen          = vec3(0.420, 0.940, 0.72);
          colLiquidChrome   = vec3(0.920, 0.980, 0.95);
        } else {
          // Purple
          colDeepTone       = vec3(0.045, 0.012, 0.065);
          colRichMid        = vec3(0.380, 0.080, 0.65);
          colVividHighlight = vec3(0.680, 0.220, 0.98);
          colSheen          = vec3(0.850, 0.520, 1.00);
          colLiquidChrome   = vec3(0.970, 0.940, 1.00);
        }

        // Depth & curvature gradient blending
        float depth = clamp(h * 0.45 + 0.5, 0.0, 1.0);
        vec3 col = mix(colDeepTone, colRichMid, depth);
        col = mix(col, colVividHighlight, diff1 * 0.65 + diffMouse * 0.45);

        // Add iridescent fold sheen on grazing angles & secondary illumination
        col += colSheen * (fresnel * 0.62 + diff2 * 0.38 + diffMouse * 0.25);

        // Liquid chrome metallic reflections
        col += colLiquidChrome * (
          specSharp * 0.92 +
          specBroad * 0.28 +
          specRim * 0.32 +
          specMouse * 0.85
        );

        gl_FragColor = vec4(col, 1.0);
      }
    `

    const compileShader = (type: number, src: string) => {
      const shader = gl.createShader(type)
      if (!shader) return null
      gl.shaderSource(shader, src)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('Shader compile error:', gl.getShaderInfoLog(shader))
        gl.deleteShader(shader)
        return null
      }
      return shader
    }

    const vertexShader = compileShader(gl.VERTEX_SHADER, vsSource)
    const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fsSource)
    if (!vertexShader || !fragmentShader) return

    const program = gl.createProgram()
    if (!program) return
    gl.attachShader(program, vertexShader)
    gl.attachShader(program, fragmentShader)
    gl.linkProgram(program)

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(program))
      return
    }

    gl.useProgram(program)

    const positionBuffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([
        -1.0, -1.0,
         1.0, -1.0,
        -1.0,  1.0,
        -1.0,  1.0,
         1.0, -1.0,
         1.0,  1.0
      ]),
      gl.STATIC_DRAW
    )

    const aPosition = gl.getAttribLocation(program, 'a_position')
    gl.enableVertexAttribArray(aPosition)
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0)

    // Uniform locations
    const uResolution = gl.getUniformLocation(program, 'u_resolution')
    const uTime = gl.getUniformLocation(program, 'u_time')
    const uMouse = gl.getUniformLocation(program, 'u_mouse')
    const uMouseVel = gl.getUniformLocation(program, 'u_mouse_vel')
    const uHover = gl.getUniformLocation(program, 'u_hover')
    const uIntensity = gl.getUniformLocation(program, 'u_intensity')
    const uClicks = gl.getUniformLocation(program, 'u_clicks')
    const uClickTimes = gl.getUniformLocation(program, 'u_click_times')
    const uTheme = gl.getUniformLocation(program, 'u_theme')

    // Mouse & interaction state
    let currentMouse = { x: 0, y: 0 }
    let targetMouse = { x: 0, y: 0 }
    let prevMouse = { x: 0, y: 0 }
    let mouseVel = { x: 0, y: 0 }
    let currentHover = 0.4
    let targetHover = 0.4
    let animationFrameId: number
    let startTime = performance.now()

    // Ring buffer for up to 3 simultaneous click ripples
    const clickPositions = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 }
    ]
    const clickTimestamps = [-999, -999, -999]
    let clickPointer = 0

    const updateSize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const rect = parent.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.max(Math.floor(rect.width * dpr), 200)
      const h = Math.max(Math.floor(rect.height * dpr), 200)

      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
        if (targetMouse.x === 0 && targetMouse.y === 0) {
          targetMouse.x = w * 0.5
          targetMouse.y = h * 0.5
          currentMouse.x = targetMouse.x
          currentMouse.y = targetMouse.y
          prevMouse.x = targetMouse.x
          prevMouse.y = targetMouse.y
        }
      }
    }

    // Trigger an expanding liquid ripple from a page coordinate (clientX, clientY)
    const triggerRipple = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const canvasX = (clientX - rect.left) * dpr
      const canvasY = (rect.height - (clientY - rect.top)) * dpr

      const minDim = Math.min(canvas.width, canvas.height)
      const uvX = (canvasX - 0.5 * canvas.width) / minDim
      const uvY = (canvasY - 0.5 * canvas.height) / minDim

      clickPositions[clickPointer] = { x: uvX, y: uvY }
      clickTimestamps[clickPointer] = performance.now()
      clickPointer = (clickPointer + 1) % 3

      // Boost hover and wake effect briefly on click
      targetHover = 1.0
    }

    const handlePointerMove = (e: MouseEvent | PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      
      // Calculate coordinates relative to canvas
      targetMouse.x = (e.clientX - rect.left) * dpr
      targetMouse.y = (rect.height - (e.clientY - rect.top)) * dpr
      targetHover = 1.0
    }

    const handlePointerDown = (e: MouseEvent | PointerEvent) => {
      triggerRipple(e.clientX, e.clientY)
    }

    const handlePointerLeave = () => {
      targetHover = 0.35
    }

    // Listeners on the canvas parent (hero panel)
    const parent = canvas.parentElement
    if (parent) {
      parent.addEventListener('mousemove', handlePointerMove, { passive: true })
      parent.addEventListener('mousedown', handlePointerDown, { passive: true })
      parent.addEventListener('mouseleave', handlePointerLeave, { passive: true })
    }

    // Also attach to the wider card container if provided
    const cardEl = interactiveContainerRef?.current || canvas.closest('.rounded-\\[28px\\], .rounded-\\[36px\\], .shadow-2xl') as HTMLElement | null
    if (cardEl && cardEl !== parent) {
      cardEl.addEventListener('mousemove', handlePointerMove, { passive: true })
      cardEl.addEventListener('mousedown', handlePointerDown, { passive: true })
      cardEl.addEventListener('mouseleave', handlePointerLeave, { passive: true })
    }

    window.addEventListener('resize', updateSize)

    const resizeObserver = new ResizeObserver(() => {
      updateSize()
    })
    if (parent) {
      resizeObserver.observe(parent)
    }

    updateSize()
    requestAnimationFrame(updateSize)

    // Render loop
    const render = (now: number) => {
      const elapsedTime = ((now - startTime) / 1000) * speed

      // Smooth mouse follow with spring damping
      const dx = targetMouse.x - currentMouse.x
      const dy = targetMouse.y - currentMouse.y
      
      currentMouse.x += dx * 0.08
      currentMouse.y += dy * 0.08

      // Track velocity for fluid wake
      const velX = (currentMouse.x - prevMouse.x) / Math.max(canvas.width, 1)
      const velY = (currentMouse.y - prevMouse.y) / Math.max(canvas.height, 1)
      mouseVel.x += (velX - mouseVel.x) * 0.15
      mouseVel.y += (velY - mouseVel.y) * 0.15
      prevMouse.x = currentMouse.x
      prevMouse.y = currentMouse.y

      // Smooth hover easing
      currentHover += (targetHover - currentHover) * 0.06

      // Idle breathing orbit when not actively hovering
      if (currentHover < 0.6) {
        const orbitRadiusX = canvas.width * 0.18
        const orbitRadiusY = canvas.height * 0.14
        const orbitX = canvas.width * 0.5 + Math.cos(elapsedTime * 0.8) * orbitRadiusX
        const orbitY = canvas.height * 0.5 + Math.sin(elapsedTime * 0.95) * orbitRadiusY
        targetMouse.x += (orbitX - targetMouse.x) * 0.02
        targetMouse.y += (orbitY - targetMouse.y) * 0.02
      }

      // Format click uniforms
      const flatClicks = new Float32Array(6)
      const flatClickTimes = new Float32Array(3)
      for (let i = 0; i < 3; i++) {
        flatClicks[i * 2] = clickPositions[i].x
        flatClicks[i * 2 + 1] = clickPositions[i].y
        if (clickTimestamps[i] > 0) {
          flatClickTimes[i] = (now - clickTimestamps[i]) / 1000.0
        } else {
          flatClickTimes[i] = -999.0
        }
      }

      gl.useProgram(program)
      gl.uniform2f(uResolution, canvas.width, canvas.height)
      gl.uniform1f(uTime, elapsedTime)
      gl.uniform2f(uMouse, currentMouse.x, currentMouse.y)
      gl.uniform2f(uMouseVel, mouseVel.x * 20.0, mouseVel.y * 20.0)
      gl.uniform1f(uHover, currentHover)
      gl.uniform1f(uIntensity, intensity)
      gl.uniform2fv(uClicks, flatClicks)
      gl.uniform1fv(uClickTimes, flatClickTimes)
      const themeVal = theme === 'sapphire' ? 1.0 : theme === 'emerald' ? 2.0 : theme === 'purple' ? 3.0 : 0.0
      gl.uniform1f(uTheme, themeVal)

      gl.drawArrays(gl.TRIANGLES, 0, 6)
      animationFrameId = requestAnimationFrame(render)
    }

    animationFrameId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', updateSize)
      resizeObserver.disconnect()
      if (parent) {
        parent.removeEventListener('mousemove', handlePointerMove)
        parent.removeEventListener('mousedown', handlePointerDown)
        parent.removeEventListener('mouseleave', handlePointerLeave)
      }
      if (cardEl && cardEl !== parent) {
        cardEl.removeEventListener('mousemove', handlePointerMove)
        cardEl.removeEventListener('mousedown', handlePointerDown)
        cardEl.removeEventListener('mouseleave', handlePointerLeave)
      }
      gl.deleteProgram(program)
      gl.deleteShader(vertexShader)
      gl.deleteShader(fragmentShader)
      gl.deleteBuffer(positionBuffer)
    }
  }, [intensity, speed, interactiveContainerRef, theme])

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 w-full h-full pointer-events-none block ${className}`}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        objectFit: 'cover'
      }}
    />
  )
}

export default LiquidMetalBackground

