'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { SGR_COLORS } from '@/lib/tokens';
import { parseCssRgb } from '@/components/SgrBackdrop';

const CYLINDER_RADIUS = 32;
const HALF_HEIGHT = 23;
const GRID_COLUMNS = 72;
const GRID_ROWS = 18;
const ROTATION_RATIO = 0.1;
const GRID_OPACITY = 0.12;
const PARALLAX_OFFSET_X = 90;
const PARALLAX_OFFSET_Y = 60;
const MAX_PIXEL_RATIO = 1.5;

export interface SgrGridMotionState {
  parallaxX: number;
  parallaxY: number;
  rotation: number;
}

const VERTEX_SRC = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

const FRAGMENT_SRC = `
#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uRadius;
uniform float uHalfHeight;
uniform float uColumns;
uniform float uRows;
uniform float uRotation;
uniform vec2 uShift;
uniform float uOpacity;
uniform float uPixelRatio;
uniform vec3 uColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 ndc = uv * 2.0 - 1.0;
  float aspect = uRes.x / max(uRes.y, 1.0);
  float tanHalfFov = 0.4663;

  vec3 rd = normalize(vec3(ndc.x * aspect * tanHalfFov + uShift.x, ndc.y * tanHalfFov + uShift.y, -1.0));
  vec3 ro = vec3(uShift.x * 2.2, uShift.y * 1.4, 0.0);

  float a = dot(rd.xz, rd.xz);
  float b = 2.0 * dot(ro.xz, rd.xz);
  float c = dot(ro.xz, ro.xz) - uRadius * uRadius;
  float disc = max(0.0, b * b - 4.0 * a * c);
  float t = (-b + sqrt(disc)) / max(2.0 * a, 0.0001);

  vec3 hit = ro + rd * t;
  if (abs(hit.y) > uHalfHeight) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float angle = atan(hit.x, -hit.z) + uRotation;
  float u = (angle / 6.28318530718) * uColumns;
  float v = ((hit.y + uHalfHeight) / (2.0 * uHalfHeight)) * uRows;

  vec2 coord = vec2(u, v);
  vec2 dist = abs(fract(coord - 0.5) - 0.5);

#ifdef GL_OES_standard_derivatives
  vec2 fw = max(fwidth(coord), vec2(0.0001));
  vec2 lines = dist / (fw * max(1.0, 1.15 * uPixelRatio));
#else
  vec2 lines = dist / vec2(0.025);
#endif

  float d = min(lines.x, lines.y);
  float lineMask = 1.0 - min(d, 1.0);
  float edgeFade = smoothstep(uHalfHeight, uHalfHeight * 0.68, abs(hit.y));
  float alpha = lineMask * uOpacity * edgeFade;

  gl_FragColor = vec4(uColor * alpha, alpha);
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

export function SgrPerspectiveGrid({ motionRef }: { motionRef: RefObject<SgrGridMotionState> }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      antialias: true,
      alpha: true,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
    });
    if (!gl) return;

    gl.getExtension('OES_standard_derivatives');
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

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, 'p');
    const uRes = gl.getUniformLocation(program, 'uRes');
    const uRadius = gl.getUniformLocation(program, 'uRadius');
    const uHalfHeight = gl.getUniformLocation(program, 'uHalfHeight');
    const uColumns = gl.getUniformLocation(program, 'uColumns');
    const uRows = gl.getUniformLocation(program, 'uRows');
    const uRotation = gl.getUniformLocation(program, 'uRotation');
    const uShift = gl.getUniformLocation(program, 'uShift');
    const uOpacity = gl.getUniformLocation(program, 'uOpacity');
    const uPixelRatio = gl.getUniformLocation(program, 'uPixelRatio');
    const uColor = gl.getUniformLocation(program, 'uColor');

    const colorCtx = document.createElement('canvas').getContext('2d');
    const inkColor = parseCssRgb(SGR_COLORS.ink, colorCtx);

    let pixelRatio = 1;
    let scaledHalfHeight = HALF_HEIGHT;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(1, rect.width || window.innerWidth);
      const cssH = Math.max(1, rect.height || window.innerHeight);
      pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);

      const portraitAspect = cssH / cssW;
      const portraitMult =
        portraitAspect > 1 ? Math.min(1.35 + (portraitAspect - 1) * 0.9, 2.3) : 1;
      scaledHalfHeight = HALF_HEIGHT * portraitMult;

      const w = Math.max(1, Math.round(cssW * pixelRatio));
      const h = Math.max(1, Math.round(cssH * pixelRatio));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);

    let rafId = 0;
    const render = () => {
      rafId = requestAnimationFrame(render);
      if (document.hidden) return;

      const motion = motionRef.current;
      const w = Math.max(canvas.width, 1);
      const h = Math.max(canvas.height, 1);
      const shiftX = (motion.parallaxX * PARALLAX_OFFSET_X) / w;
      const shiftY = (motion.parallaxY * PARALLAX_OFFSET_Y) / h;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uRadius, CYLINDER_RADIUS);
      gl.uniform1f(uHalfHeight, scaledHalfHeight);
      gl.uniform1f(uColumns, GRID_COLUMNS);
      gl.uniform1f(uRows, GRID_ROWS);
      gl.uniform1f(uRotation, motion.rotation * ROTATION_RATIO);
      gl.uniform2f(uShift, shiftX, shiftY);
      gl.uniform1f(uOpacity, GRID_OPACITY);
      gl.uniform1f(uPixelRatio, pixelRatio);
      gl.uniform3fv(uColor, inkColor);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [motionRef]);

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
        zIndex: 0,
      }}
    />
  );
}
