'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { SGR_BACKDROP_COLORS, SGR_COLORS } from '@/lib/tokens';

const RENDER_SCALE = 0.5;
const FRAME_MS = 1000 / 30;
const POINTER_SMOOTH = 0.035;

const VERTEX_SRC = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

const FRAGMENT_SRC = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform vec3 uBase, uA, uB, uC, uD;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
    return v;
}

void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    float aspect = uRes.x / uRes.y;
    vec2 p = vec2(uv.x * aspect, uv.y);
    vec2 m = vec2(uPointer.x * aspect, uPointer.y);
    float t = uTime * 0.035;

    vec2 d = p - m;
    p += d * 0.12 * exp(-dot(d, d) * 3.0);

    vec2 q = vec2(fbm(p * 1.1 + t), fbm(p * 1.1 + vec2(5.2, 1.3) - t));
    vec2 r = vec2(fbm(p * 1.3 + 2.2 * q + vec2(1.7, 9.2) + t * 0.6), fbm(p * 1.3 + 2.2 * q + vec2(8.3, 2.8) - t * 0.5));
    float f = fbm(p * 1.05 + 2.4 * r);

    vec3 col = uBase;
    col = mix(col, uA, smoothstep(0.30, 0.78, q.x));
    col = mix(col, uB, smoothstep(0.32, 0.82, r.y) * 0.95);
    col = mix(col, uC, smoothstep(0.38, 0.86, f) * 0.9);
    col = mix(col, uD, smoothstep(0.42, 0.90, r.x * 0.6 + f * 0.6) * 0.9);

    col = mix(col, vec3(1.0), 0.32 * smoothstep(0.75, 0.0, length((uv - 0.5) * vec2(1.0, 1.1))));

    float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    col += (dither - 0.5) * (1.5 / 255.0);
    gl_FragColor = vec4(col, 1.0);
}`;

export function parseCssRgb(
  color: string,
  ctx: CanvasRenderingContext2D | null
): [number, number, number] {
  if (!ctx) return [0, 0, 0];
  ctx.fillStyle = '#000';
  ctx.fillStyle = color;
  const resolved = String(ctx.fillStyle);
  if (resolved.startsWith('#')) {
    const hex = parseInt(resolved.slice(1, 7), 16);
    return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
  }
  const parts = resolved.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
  return [parts[0] / 255, parts[1] / 255, parts[2] / 255];
}

interface SgrBackdropProps {
  background?: string;
  colors?: readonly [string, string, string, string];
  style?: CSSProperties;
}

export function SgrBackdrop({
  background = SGR_COLORS.lilac,
  colors = SGR_BACKDROP_COLORS,
  style,
}: SgrBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });
    if (!gl) {
      queueMicrotask(() => setFallbackMode(true));
      return;
    }

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SRC);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SRC);
    const program = gl.createProgram();
    if (!vs || !fs || !program) {
      queueMicrotask(() => setFallbackMode(true));
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      queueMicrotask(() => setFallbackMode(true));
      return;
    }

    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const uRes = u('uRes');
    const uTime = u('uTime');
    const uPointer = u('uPointer');
    const colorCtx = document.createElement('canvas').getContext('2d');

    (['uBase', 'uA', 'uB', 'uC', 'uD'] as const).forEach((name, idx) => {
      const value = idx === 0 ? background : colors[idx - 1];
      gl.uniform3fv(u(name), parseCssRgb(value, colorCtx));
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.round((rect.width > 2 ? rect.width : window.innerWidth) * RENDER_SCALE);
      const h = Math.round((rect.height > 2 ? rect.height : window.innerHeight) * RENDER_SCALE);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(uRes, w, h);
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const startMs = performance.now() - 40000;

    const draw = (now: number) => {
      pointer.x += (pointer.tx - pointer.x) * POINTER_SMOOTH;
      pointer.y += (pointer.ty - pointer.y) * POINTER_SMOOTH;
      gl.uniform1f(uTime, (now - startMs) / 1000);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let rafId = 0;
    let lastFrame = 0;
    let inView = true;

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      if (now - lastFrame < FRAME_MS) return;
      lastFrame = now;
      draw(now);
    };

    const syncLoop = () => {
      cancelAnimationFrame(rafId);
      if (!reducedMotion && inView && !document.hidden) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = e.clientX / window.innerWidth;
      pointer.ty = 1 - e.clientY / window.innerHeight;
    };

    const onResize = () => {
      resize();
      if (reducedMotion) draw(performance.now());
    };

    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncLoop();
    });
    const ro = new ResizeObserver(onResize);

    resize();
    draw(performance.now());
    canvas.style.opacity = '1';
    syncLoop();

    io.observe(canvas);
    ro.observe(canvas);
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', syncLoop);
    if (!reducedMotion) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', syncLoop);
      window.removeEventListener('pointermove', onPointerMove);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [background, colors]);

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        ...style,
        overflow: 'hidden',
        background,
        pointerEvents: 'none',
      }}
    >
      {!fallbackMode ? (
        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            display: 'block',
            opacity: 0,
            transition: 'opacity 0.8s ease',
          }}
        />
      ) : (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(60% 70% at 15% 20%, ${colors[0]}, transparent), radial-gradient(55% 65% at 85% 15%, ${colors[1]}, transparent), radial-gradient(60% 70% at 20% 85%, ${colors[2]}, transparent), radial-gradient(55% 65% at 85% 85%, ${colors[3]}, transparent)`,
          }}
        />
      )}
    </div>
  );
}
