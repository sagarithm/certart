'use client';

import { useEffect, useRef } from 'react';
import { SGR_AURA_COLORS } from '@/lib/tokens';
import { parseCssRgb } from '@/components/SgrBackdrop';

const RENDER_SCALE = 0.5;
const FRAME_MS = 1000 / 30;
const FADE_IN_SECONDS = 1.2;
const CORNER_SOFTNESS = 150;
const COMPACT_WIDTH = 1024;
const COMPACT_FACTOR = 0.6;
const DEFAULT_STRENGTH = 1.7;
const DEFAULT_WIDTH = 66;

const VERTEX_SRC = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

const FRAGMENT_SRC = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;
uniform float uLevel;
uniform float uStrength;
uniform float uWidth;
uniform float uCorner;
uniform vec3 uColor0;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 d = min(px, uRes - px);
  float edge = max(-uCorner * log(exp(-d.x / uCorner) + exp(-d.y / uCorner)), 0.0);

  vec2 c = uRes * 0.5;
  float a = atan(px.y - c.y, px.x - c.x);
  float t = uTime * 0.3;

  float swell = noise(vec2(cos(a) * 1.6 + t, sin(a) * 1.6 - t * 0.7)) * 0.35;
  float x = edge / max(uWidth * (0.65 + swell), 1.0);
  float glow = exp(-x * x) * 0.7 + exp(-x * 1.2) * 0.3;

  float s = a / 1.5707963;
  vec3 color =
    mix(uColor2, uColor1, smoothstep(-1.6, -0.4, s)) * step(s, 0.0) +
    mix(uColor1, uColor0, smoothstep(0.4, 1.6, s)) * step(0.0, s);
  color = mix(color, uColor3, smoothstep(-1.0, -1.7, s) + smoothstep(1.0, 1.7, s));
  color *= 0.8 + 0.4 * noise(vec2(cos(a * 2.0) * 2.0 - t, sin(a * 2.0) * 2.0 + t));

  vec3 light = 1.0 - exp(-color * glow * uStrength * uLevel);
  gl_FragColor = vec4(light, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function SgrEdgeAura({
  colors = SGR_AURA_COLORS,
  strength = DEFAULT_STRENGTH,
  width = DEFAULT_WIDTH,
}: {
  colors?: readonly [string, string, string, string];
  strength?: number;
  width?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      antialias: false,
      alpha: true,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SRC);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    const quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, 'p');
    const uRes = gl.getUniformLocation(program, 'uRes');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uLevel = gl.getUniformLocation(program, 'uLevel');
    const uStrength = gl.getUniformLocation(program, 'uStrength');
    const uWidth = gl.getUniformLocation(program, 'uWidth');
    const uCorner = gl.getUniformLocation(program, 'uCorner');
    const uColor0 = gl.getUniformLocation(program, 'uColor0');
    const uColor1 = gl.getUniformLocation(program, 'uColor1');
    const uColor2 = gl.getUniformLocation(program, 'uColor2');
    const uColor3 = gl.getUniformLocation(program, 'uColor3');

    const colorCtx = document.createElement('canvas').getContext('2d');
    const parsedColors = colors.map((c) => parseCssRgb(c, colorCtx));

    let viewFactor = 1;
    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const cssWidth = Math.max(1, rect.width || window.innerWidth);
      const cssHeight = Math.max(1, rect.height || window.innerHeight);
      viewFactor = cssWidth < COMPACT_WIDTH ? COMPACT_FACTOR : 1;
      const w = Math.max(1, Math.round(cssWidth * RENDER_SCALE));
      const h = Math.max(1, Math.round(cssHeight * RENDER_SCALE));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastDraw = 0;
    let startAt = performance.now();

    const drawFrame = (now: number) => {
      const elapsedSec = (now - startAt) * 0.001;
      const level = reducedMotion ? 1 : Math.min(1, elapsedSec / FADE_IN_SECONDS);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, reducedMotion ? 0 : elapsedSec);
      gl.uniform1f(uLevel, level);
      gl.uniform1f(uStrength, strength);
      gl.uniform1f(uWidth, width * RENDER_SCALE * viewFactor);
      gl.uniform1f(uCorner, CORNER_SOFTNESS * RENDER_SCALE * viewFactor);
      gl.uniform3fv(uColor0, parsedColors[0]);
      gl.uniform3fv(uColor1, parsedColors[1]);
      gl.uniform3fv(uColor2, parsedColors[2]);
      gl.uniform3fv(uColor3, parsedColors[3]);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    if (reducedMotion) {
      drawFrame(startAt);
    } else {
      const tick = (now: number) => {
        rafId = requestAnimationFrame(tick);
        if (document.hidden || now - lastDraw < FRAME_MS) return;
        lastDraw = now;
        drawFrame(now);
      };
      rafId = requestAnimationFrame(tick);
    }

    const onVisibility = () => {
      if (!document.hidden) {
        startAt = performance.now() - FADE_IN_SECONDS * 1000;
        lastDraw = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      gl.deleteBuffer(quadBuffer);
      gl.deleteProgram(program);
    };
  }, [colors, strength, width]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        mixBlendMode: 'screen',
        zIndex: 4,
      }}
    />
  );
}
