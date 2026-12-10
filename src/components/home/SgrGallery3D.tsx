'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { CERT_GALLERY_ITEMS } from '@/data/showcase';
import { SGR_COLORS, SGR_SITE } from '@/lib/tokens';
import { clamp, lerp, mulberry32, wrapMod } from '@/lib/prng';
import { SgrBackdrop } from '@/components/SgrBackdrop';
import { SgrDecodeLink, SgrDecodeText } from '@/components/SgrDecodeText';
import { SgrPerspectiveGrid, type SgrGridMotionState } from '@/components/home/SgrPerspectiveGrid';
import { SgrEdgeAura } from '@/components/home/SgrEdgeAura';
import { SgrPixelReveal } from '@/components/home/SgrPixelReveal';
import { SgrAboutCard } from '@/components/home/SgrAboutCard';
import { SgrMenuCard } from '@/components/home/SgrMenuCard';
import { SgrViewCursor } from '@/components/home/SgrViewCursor';
import { SgrViewerModal } from '@/components/home/SgrViewerModal';

type CarouselMode = 'spiral' | 'orbit';

interface RigConfig {
  fov: number;
  cameraDistance: number;
  ringRadius: number;
  rowSpacing: number;
  cardSize: number;
}

interface CardSlot {
  row: number;
  slot: number;
  globeY: number;
  globeRadius: number;
  globeAngle: number;
  spiralAngle: number;
  spiralOffsetY: number;
  sourceIndex: number;
  depth: number;
  floatDuration: number;
  floatDelay: number;
  floatTilt: number;
}

const ROWS = 5;
const PER_RING = 12;
const SPIRAL_RATIO = 0.72;
const SPIRAL_CARD_SCALE = 1.26;
const ORBIT_RATIO = 0.8;
const ZOOM_MIN = -0.45;
const ZOOM_MAX = 0.85;
const ZOOM_INIT = -0.3;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const FRONT_RES_SCALE = 2;
const DEPTH_JITTER = 0.22;
const FLOAT_AMP_RATIO = 0.05;
const AUTO_ROTATE_DEG = 4.6;
const HOVER_SPEED_FACTOR = 0.35;
const HOVER_SCALE = 1.06;
const DRAG_THRESHOLD = 8;
const FOG_MAX = 0.55;
const FOG_STEPS = 12;
const PERSP_OFFSET_X = 90;
const PERSP_OFFSET_Y = 60;
const BACKDROP_PARALLAX = 18;
const HERO_PARALLAX = 6;
const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=<>/';
const HERO_GLITCH_BARS = [0.1, 0.46, 0.8] as const;

function getRig(width: number): RigConfig {
  if (width < 640) {
    return { fov: 70, cameraDistance: 7.5, ringRadius: 4.5, rowSpacing: 5.5, cardSize: 1.15 };
  }
  if (width < 1024) {
    return { fov: 60, cameraDistance: 11, ringRadius: 6.5, rowSpacing: 5, cardSize: 1.5 };
  }
  return { fov: 50, cameraDistance: 13, ringRadius: 7.8, rowSpacing: 7, cardSize: 1.7 };
}

interface LayoutMetrics {
  config: RigConfig;
  perspective: number;
  unit: number;
  cardSize: number;
  ringRadius: number;
  spiralRadius: number;
  orbitRadius: number;
  cardsPerRing: number;
  totalHeight: number;
  ringBaseY: number[];
  cards: CardSlot[];
  initialRotation: number;
}

function buildMetrics(width: number, height: number): LayoutMetrics {
  const config = getRig(width);
  const perspective = height / 2 / Math.tan((config.fov * Math.PI) / 360);
  const unit = perspective / config.cameraDistance;
  const cardSize = config.cardSize;
  const ringRadius = config.ringRadius;
  const spiralRadius = ringRadius * SPIRAL_RATIO;
  const orbitRadius = ringRadius * ORBIT_RATIO;
  const totalHeight = ROWS * config.rowSpacing;
  const ringBaseY = Array.from({ length: ROWS }, (_, row) => (row - 2) * config.rowSpacing);

  const count = CERT_GALLERY_ITEMS.length;
  const shuffled = Array.from({ length: count }, (_, idx) => idx);
  const deckRand = mulberry32(7919);
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(deckRand() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }

  const total = ROWS * PER_RING;
  const cards: CardSlot[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let slot = 0; slot < PER_RING; slot++) {
      const rnd = mulberry32(row * 131 + slot * 977 + 5);
      const idx = row * PER_RING + slot;
      const globeY = 1 - (2 * (idx + 0.5)) / total;
      cards.push({
        row,
        slot,
        globeY,
        globeRadius: Math.sqrt(Math.max(0, 1 - globeY * globeY)),
        globeAngle: idx * GOLDEN_ANGLE,
        spiralAngle: (slot / PER_RING) * Math.PI * 2,
        spiralOffsetY: (slot / PER_RING - 0.5) * config.rowSpacing,
        sourceIndex: shuffled[idx % count],
        depth: (rnd() * 2 - 1) * DEPTH_JITTER * cardSize,
        floatDuration: 6 + rnd() * 4,
        floatDelay: rnd() * 10,
        floatTilt: (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.9),
      });
    }
  }

  return {
    config,
    perspective,
    unit,
    cardSize,
    ringRadius,
    spiralRadius,
    orbitRadius,
    cardsPerRing: PER_RING,
    totalHeight,
    ringBaseY,
    cards,
    initialRotation: Math.PI / PER_RING,
  };
}

function computeCardPos(
  card: CardSlot,
  metrics: LayoutMetrics,
  rotation: number,
  modeBlend: number,
  zoom: number
) {
  const sAngle = card.spiralAngle + rotation;
  const sRad = (metrics.spiralRadius + card.depth) * metrics.unit;
  const gAngle = card.globeAngle + rotation;
  const oRad = (metrics.orbitRadius + card.depth) * metrics.unit;

  const x = lerp(Math.sin(gAngle) * card.globeRadius * oRad, Math.sin(sAngle) * sRad, modeBlend);
  const y = lerp(-card.globeY * oRad, -card.spiralOffsetY * metrics.unit, modeBlend);
  const depth = lerp(Math.cos(gAngle) * card.globeRadius * oRad, Math.cos(sAngle) * sRad, modeBlend);

  return {
    x,
    y,
    z: depth + zoom * metrics.perspective * (1 - modeBlend),
    depth,
    reach: lerp(oRad, sRad, modeBlend),
  };
}

function formatCardTransform(
  pos: { x: number; y: number; z: number },
  layer: 'back' | 'front',
  modeBlend: number
): string {
  const resDiv = layer === 'front' ? FRONT_RES_SCALE : 1;
  const scale = lerp(1, SPIRAL_CARD_SCALE, modeBlend) / resDiv;
  return `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, ${pos.z.toFixed(2)}px) scale(${scale.toFixed(4)})`;
}

function computeCardFog(
  pos: { depth: number; reach: number },
  modeBlend: number,
  zoom: number
): number {
  const depthFrac = clamp((1 - pos.depth / Math.max(pos.reach, 1)) / 2, 0, 1);
  const zoomFade =
    1 - clamp((zoom - ZOOM_INIT) / (ZOOM_MAX * 0.6 - ZOOM_INIT), 0, 1) * (1 - modeBlend);
  return Math.round(FOG_MAX * zoomFade * Math.pow(depthFrac, 1.5) * FOG_STEPS) / FOG_STEPS;
}

export function SgrGallery3D() {
  const galleryRef = useRef<HTMLDivElement | null>(null);
  const backdropShiftRef = useRef<HTMLDivElement | null>(null);
  const heroShiftRef = useRef<HTMLDivElement | null>(null);
  const gridMotionRef = useRef<SgrGridMotionState>({ parallaxX: 0, parallaxY: 0, rotation: 0 });
  const layerRefs = useRef<{ back: HTMLDivElement | null; front: HTMLDivElement | null }>({
    back: null,
    front: null,
  });
  const ringRefs = useRef<{ back: (HTMLDivElement | null)[]; front: (HTMLDivElement | null)[] }>({
    back: [],
    front: [],
  });
  const cardRefs = useRef<{ back: (HTMLDivElement | null)[]; front: (HTMLDivElement | null)[] }>({
    back: [],
    front: [],
  });
  const glitchWrapRef = useRef<HTMLSpanElement | null>(null);
  const glitchBarRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const [viewport, setViewport] = useState({ width: 1200, height: 800 });
  const [mode, setMode] = useState<CarouselMode>('spiral');
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [heroVisible, setHeroVisible] = useState(false);

  const metrics = useMemo(() => buildMetrics(viewport.width, viewport.height), [viewport]);

  const modeBlendRef = useRef<number>(mode === 'spiral' ? 1 : 0);
  const targetBlendRef = useRef<number>(mode === 'spiral' ? 1 : 0);
  const motionRef = useRef({
    rotation: metrics.initialRotation,
    spinBoost: 0,
    scroll: 0,
    scrollTarget: 0,
    zoom: ZOOM_INIT,
    zoomTarget: ZOOM_INIT,
    speedFactor: 1,
    pointerX: 0,
    pointerY: 0,
    parallaxX: 0,
    parallaxY: 0,
    hoveredCard: null as HTMLElement | null,
    touchY: null as number | null,
    viewerOpen: false,
  });
  const pointerDownPosRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    targetBlendRef.current = mode === 'spiral' ? 1 : 0;
  }, [mode]);

  useEffect(() => {
    motionRef.current.viewerOpen = viewerIndex !== null;
  }, [viewerIndex]);

  useEffect(() => {
    const el = galleryRef.current;
    if (!el) return;
    const updateSize = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w > 0 && h > 0) {
        setViewport((prev) =>
          prev.width === w && prev.height === h ? prev : { width: w, height: h }
        );
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const triggerIntroSweep = useCallback(() => {
    const m = motionRef.current;
    m.scroll = -10;
    m.scrollTarget = 0;
    m.spinBoost = 1.4;
  }, []);

  const handleReveal = useCallback(() => {
    setHeroVisible(true);
    triggerIntroSweep();
  }, [triggerIntroSweep]);

  const handleStepModal = useCallback((delta: number) => {
    setViewerIndex((prev) => {
      if (prev === null) return null;
      return wrapMod(prev + delta, CERT_GALLERY_ITEMS.length);
    });
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const baseSpeed = reducedMotion ? 0 : (AUTO_ROTATE_DEG * Math.PI) / 180;
    motionRef.current.rotation = metrics.initialRotation;

    const lastFog: number[] = [];
    const lastVis: { back: boolean[]; front: boolean[] } = { back: [], front: [] };
    const lastOpacity: number[] = [];
    let lastParallaxX = Number.NaN;
    let lastParallaxY = Number.NaN;
    let rafId = 0;
    let lastNow = performance.now();

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      if (document.hidden) {
        lastNow = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0, (now - lastNow) * 0.001));
      lastNow = now;

      const m = motionRef.current;
      const scrollLerp = 1 - Math.exp(-10 * dt);
      const parallaxLerp = 1 - Math.exp(-4 * dt);

      m.parallaxX += (m.pointerX - m.parallaxX) * parallaxLerp;
      m.parallaxY += (m.pointerY - m.parallaxY) * parallaxLerp;

      if (
        Number.isNaN(lastParallaxX) ||
        Math.abs(m.parallaxX - lastParallaxX) > 0.0004 ||
        Math.abs(m.parallaxY - lastParallaxY) > 0.0004
      ) {
        lastParallaxX = m.parallaxX;
        lastParallaxY = m.parallaxY;
        const perspOrigin = `calc(50% + ${(-m.parallaxX * PERSP_OFFSET_X).toFixed(2)}px) calc(50% + ${(-m.parallaxY * PERSP_OFFSET_Y).toFixed(2)}px)`;
        if (layerRefs.current.back) layerRefs.current.back.style.perspectiveOrigin = perspOrigin;
        if (layerRefs.current.front) layerRefs.current.front.style.perspectiveOrigin = perspOrigin;

        if (backdropShiftRef.current) {
          backdropShiftRef.current.style.transform = `translate3d(${(-m.parallaxX * BACKDROP_PARALLAX).toFixed(2)}px, ${(-m.parallaxY * BACKDROP_PARALLAX).toFixed(2)}px, 0)`;
        }
        if (heroShiftRef.current) {
          heroShiftRef.current.style.transform = `translate3d(${(m.parallaxX * HERO_PARALLAX).toFixed(2)}px, ${(m.parallaxY * HERO_PARALLAX).toFixed(2)}px, 0)`;
        }
      }

      const targetSpeed = m.hoveredCard ? HOVER_SPEED_FACTOR : 1;
      m.speedFactor += (targetSpeed - m.speedFactor) * (1 - Math.exp(-2.5 * dt));

      if (!m.viewerOpen) {
        m.rotation += (baseSpeed + m.spinBoost) * m.speedFactor * dt;
      }
      m.scroll += (m.scrollTarget - m.scroll) * scrollLerp;
      m.zoom += (m.zoomTarget - m.zoom) * parallaxLerp;
      m.spinBoost *= Math.pow(0.92, dt * 60);

      const targetBlend = targetBlendRef.current;
      if (modeBlendRef.current !== targetBlend) {
        const nextBlend =
          modeBlendRef.current + (targetBlend - modeBlendRef.current) * (1 - Math.exp(-3.2 * dt));
        modeBlendRef.current = Math.abs(nextBlend - targetBlend) < 0.001 ? targetBlend : nextBlend;
      }

      const blend = modeBlendRef.current;
      gridMotionRef.current.parallaxX = m.parallaxX;
      gridMotionRef.current.parallaxY = m.parallaxY;
      gridMotionRef.current.rotation = m.rotation;

      for (let r = 0; r < ROWS; r++) {
        const wrappedY =
          wrapMod(metrics.ringBaseY[r] + m.scroll + metrics.totalHeight / 2, metrics.totalHeight) -
          metrics.totalHeight / 2;
        const ringTransform = `translate3d(0, ${(wrappedY * blend * metrics.unit).toFixed(2)}px, 0)`;
        const backRing = ringRefs.current.back[r];
        const frontRing = ringRefs.current.front[r];
        if (backRing) backRing.style.transform = ringTransform;
        if (frontRing) frontRing.style.transform = ringTransform;
      }

      for (let i = 0; i < metrics.cards.length; i++) {
        const card = metrics.cards[i];
        const pos = computeCardPos(card, metrics, m.rotation, blend, m.zoom);
        const isFront = pos.depth >= 0;
        const distUnits = (metrics.perspective - pos.z) / metrics.unit;
        const opacity = Math.round(clamp((distUnits - 1.2) / 2.3, 0, 1) * 20) / 20;

        for (const layer of ['back', 'front'] as const) {
          const el = cardRefs.current[layer][i];
          if (!el) continue;
          const visible = (layer === 'front') === isFront && opacity > 0;
          if (lastVis[layer][i] !== visible) {
            lastVis[layer][i] = visible;
            el.style.visibility = visible ? 'visible' : 'hidden';
          }
          if (lastOpacity[i] !== opacity) {
            el.style.opacity = String(opacity);
          }
          if (visible) {
            el.style.transform = formatCardTransform(pos, layer, blend);
          }
        }
        lastOpacity[i] = opacity;

        if (opacity > 0) {
          const fog = computeCardFog(pos, blend, m.zoom);
          if (lastFog[i] !== fog) {
            lastFog[i] = fog;
            cardRefs.current.back[i]?.style.setProperty('--fog', String(fog));
            cardRefs.current.front[i]?.style.setProperty('--fog', String(fog));
          }
        }
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [metrics]);

  useEffect(() => {
    const el = galleryRef.current;
    if (!el) return;

    const applyImpulse = (delta: number) => {
      const m = motionRef.current;
      if (m.viewerOpen) return;
      if (targetBlendRef.current === 0) {
        m.zoomTarget = clamp(m.zoomTarget + delta * 0.0011, ZOOM_MIN, ZOOM_MAX);
      } else {
        m.scrollTarget -= delta * 0.0048;
      }
      m.spinBoost = clamp(m.spinBoost + delta * 0.0036, -2, 2);
    };

    const onWheel = (e: WheelEvent) => {
      if (motionRef.current.viewerOpen) return;
      e.preventDefault();
      applyImpulse(e.deltaY + e.deltaX);
    };

    const onTouchStart = (e: TouchEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('a, button, [role="dialog"]')) {
        motionRef.current.touchY = null;
        return;
      }
      motionRef.current.touchY = e.touches[0]?.clientY ?? null;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (motionRef.current.viewerOpen) return;
      const m = motionRef.current;
      const touch = e.touches[0];
      if (touch && m.touchY !== null) {
        if (e.cancelable) e.preventDefault();
        applyImpulse((m.touchY - touch.clientY) * 2.2);
        m.touchY = touch.clientY;
      }
    };

    const onTouchEnd = () => {
      motionRef.current.touchY = null;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') {
        motionRef.current.pointerX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
        motionRef.current.pointerY = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, []);

  useEffect(() => {
    const wrap = glitchWrapRef.current;
    if (!heroVisible || !wrap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const letters = Array.from(wrap.querySelectorAll<HTMLElement>('[data-letter]'));
    const originals = letters.map((el) => el.textContent || '');
    const bars = glitchBarRefs.current;

    const measureWidths = () => {
      letters.forEach((el, idx) => {
        el.textContent = originals[idx];
        el.style.fontFamily = '';
        el.style.width = '';
        el.style.width = `${el.getBoundingClientRect().width}px`;
      });
    };

    let rafId = 0;
    let gapTimer = 0;
    let resizeTimer = 0;

    const runGlitch = () => {
      const start = performance.now();
      const duration = 560;
      const trail = 6;

      const step = (now: number) => {
        const s = Math.min(1, (now - start) / duration);
        const cutoff = Math.floor(s * (letters.length + trail)) - trail;
        const tick = Math.floor(now / 45);

        letters.forEach((el, idx) => {
          const settled = s >= 1 || idx < cutoff;
          el.textContent = settled
            ? originals[idx]
            : SCRAMBLE_CHARS[(idx * 7 + tick * 13) % SCRAMBLE_CHARS.length];
          el.style.fontFamily = settled ? '' : 'var(--sgr-mono)';
        });

        bars.forEach((bar, idx) => {
          if (!bar) return;
          bar.style.opacity = s < 0.8 && (tick + idx) % 2 === 0 ? '0.95' : '0';
          bar.style.left = `${((tick + idx * 3) % 5) * 12}%`;
          bar.style.width = `${18 + ((tick * (idx + 2)) % 4) * 14}%`;
          bar.style.height = `${0.07 + ((tick + idx) % 3) * 0.06}em`;
        });

        if (s < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          gapTimer = window.setTimeout(runGlitch, 3500 + Math.random() * 4000);
        }
      };

      rafId = requestAnimationFrame(step);
    };

    const scheduleFirst = () => {
      clearTimeout(gapTimer);
      gapTimer = window.setTimeout(runGlitch, 2200);
    };

    document.fonts?.ready.then(measureWidths);
    measureWidths();
    scheduleFirst();

    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(measureWidths, 150);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(gapTimer);
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      letters.forEach((el, idx) => {
        el.textContent = originals[idx];
        el.style.fontFamily = '';
      });
      bars.forEach((bar) => {
        if (bar) bar.style.opacity = '0';
      });
    };
  }, [heroVisible]);

  const baseCardPx = metrics.cardSize * metrics.unit;
  const cardRadius = (8 / 120) * baseCardPx;
  const cardShadow = `0 ${(6 * baseCardPx) / 120}px ${(22 * baseCardPx) / 120}px rgba(17, 17, 17, 0.16)`;
  const sizesAttr = `${Math.round(baseCardPx * 2.2)}px`;
  const initialRingOffsets = metrics.ringBaseY;

  const renderLayer = (layer: 'back' | 'front') => {
    const resMult = layer === 'front' ? FRONT_RES_SCALE : 1;
    const boxSize = baseCardPx * resMult;
    const initialBlend = 1;

    return (
      <div
        ref={(node) => {
          layerRefs.current[layer] = node;
        }}
        className={`sgr-gallery-layer ${layer}`}
        aria-hidden={layer === 'back' || undefined}
        style={{ perspective: metrics.perspective }}
      >
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 0,
            height: 0,
            transformStyle: 'preserve-3d',
          }}
        >
          {metrics.ringBaseY.map((_, rowIdx) => (
            <div
              key={`${layer}-r-${rowIdx}`}
              ref={(node) => {
                ringRefs.current[layer][rowIdx] = node;
              }}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transformStyle: 'preserve-3d',
                transform: `translate3d(0, ${(initialRingOffsets[rowIdx] * initialBlend * metrics.unit).toFixed(2)}px, 0)`,
              }}
            >
              {metrics.cards.map((card, cardIdx) => {
                if (card.row !== rowIdx) return null;
                const item = CERT_GALLERY_ITEMS[card.sourceIndex];
                const pos = computeCardPos(
                  card,
                  metrics,
                  metrics.initialRotation,
                  initialBlend,
                  ZOOM_INIT
                );
                const visible = (layer === 'front') === (pos.depth >= 0);

                return (
                  <div
                    key={`${layer}-c-${card.slot}`}
                    ref={(node) => {
                      cardRefs.current[layer][cardIdx] = node;
                    }}
                    data-sgr-index={layer === 'front' ? card.sourceIndex : undefined}
                    data-sgr-slot={layer === 'front' ? cardIdx : undefined}
                    role={layer === 'front' ? 'button' : undefined}
                    tabIndex={layer === 'front' ? 0 : undefined}
                    aria-label={layer === 'front' ? `View ${item.artwork}` : undefined}
                    onKeyDown={
                      layer === 'front'
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setViewerIndex(card.sourceIndex);
                            }
                          }
                        : undefined
                    }
                    style={
                      {
                        position: 'absolute',
                        left: -boxSize / 2,
                        top: -boxSize / 2,
                        width: boxSize,
                        height: boxSize,
                        transformStyle: 'preserve-3d',
                        transform: formatCardTransform(pos, layer, initialBlend),
                        visibility: visible ? 'visible' : 'hidden',
                        '--fog': computeCardFog(pos, initialBlend, ZOOM_INIT),
                        transition: 'opacity 0.3s linear',
                        pointerEvents: layer === 'front' ? 'auto' : 'none',
                      } as React.CSSProperties
                    }
                  >
                    <div
                      className="sgr-gallery-float"
                      style={
                        {
                          position: 'absolute',
                          inset: 0,
                          transformStyle: 'preserve-3d',
                          '--sgr-float-amp': `${boxSize * FLOAT_AMP_RATIO}px`,
                          '--sgr-float-tilt': `${card.floatTilt}deg`,
                          animation: `sgrGalleryFloat ${card.floatDuration.toFixed(2)}s ease-in-out ${(-card.floatDelay).toFixed(2)}s infinite`,
                        } as React.CSSProperties
                      }
                    >
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          borderRadius: cardRadius * resMult,
                          overflow: 'hidden',
                          background: '#ffffff',
                          boxShadow: cardShadow,
                          transform: 'scale(var(--hover, 1))',
                          transition: 'transform 0.9s cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.src}
                          srcSet={item.srcSet}
                          sizes={sizesAttr}
                          alt={
                            layer === 'front'
                              ? `${item.artwork} certificate design by ${item.artist}`
                              : ''
                          }
                          draggable={false}
                          loading="eager"
                          decoding="async"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                            pointerEvents: 'none',
                            userSelect: 'none',
                          }}
                        />
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            background: SGR_COLORS.lilac,
                            opacity: 'var(--fog, 0)',
                            transition: 'opacity 0.9s linear',
                            pointerEvents: 'none',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div ref={galleryRef} className="sgr-gallery-wrap">
      <div
        className="sgr-gallery"
        onPointerOver={(e) => {
          const cardEl =
            (e.target as Element | null)?.closest<HTMLElement>('[data-sgr-index]') ?? null;
          if (cardEl !== motionRef.current.hoveredCard) {
            motionRef.current.hoveredCard?.style.setProperty('--hover', '1');
            cardEl?.style.setProperty('--hover', String(HOVER_SCALE));
            motionRef.current.hoveredCard = cardEl;
          }
        }}
        onPointerDown={(e) => {
          pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
        }}
        onClick={(e) => {
          if (
            Math.hypot(
              e.clientX - pointerDownPosRef.current.x,
              e.clientY - pointerDownPosRef.current.y
            ) > DRAG_THRESHOLD
          ) {
            return;
          }
          const cardEl = (e.target as Element | null)?.closest<HTMLElement>('[data-sgr-index]');
          if (cardEl) {
            const idx = Number(cardEl.getAttribute('data-sgr-index'));
            if (!Number.isNaN(idx)) setViewerIndex(idx);
          }
        }}
        onPointerLeave={() => {
          motionRef.current.hoveredCard?.style.setProperty('--hover', '1');
          motionRef.current.hoveredCard = null;
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: SGR_COLORS.lilac,
            animation: 'sgrGalleryIntro 1.4s cubic-bezier(0.2, 0.8, 0.2, 1) both',
          }}
        >
          <div
            ref={backdropShiftRef}
            aria-hidden="true"
            style={{ position: 'absolute', inset: -18, overflow: 'hidden', pointerEvents: 'none' }}
          >
            <SgrBackdrop style={{ position: 'absolute', inset: 0 }} />
          </div>

          <SgrPerspectiveGrid motionRef={gridMotionRef} />

          {renderLayer('back')}

          <div ref={heroShiftRef} className="sgr-hero">
            <h1 className="sgr-hero-title" aria-label="Turn one design into thousands.">
              Turn one design into{' '}
              <span ref={glitchWrapRef} className="sgr-hero-glitch">
                {Array.from('thousands').map((ch, idx) => (
                  <span
                    key={idx}
                    data-letter=""
                    style={{ display: 'inline-block', textAlign: 'center' }}
                  >
                    {ch}
                  </span>
                ))}
                {HERO_GLITCH_BARS.map((topRatio, idx) => (
                  <span
                    key={topRatio}
                    ref={(el) => {
                      glitchBarRefs.current[idx] = el;
                    }}
                    className="sgr-hero-bar"
                    style={{ top: `${topRatio * 100}%` }}
                    aria-hidden="true"
                  />
                ))}
              </span>
              .
            </h1>
          </div>

          {renderLayer('front')}
        </div>

        <SgrEdgeAura />

        <div className="sgr-top-bar">
          <Link href="/">
            <SgrDecodeLink className="sgr-mono">{SGR_SITE.name.toUpperCase()}</SgrDecodeLink>
          </Link>

          <Link href="/studio" className="sgr-make-btn sgr-mono">
            MAKE YOURS
          </Link>
        </div>

        <div className="sgr-mode-switch" role="group" aria-label="Gallery layout mode">
          <button
            type="button"
            className="sgr-mode-btn sgr-mono"
            aria-pressed={mode === 'spiral'}
            onClick={() => setMode('spiral')}
          >
            SPIRAL
          </button>
          <button
            type="button"
            className="sgr-mode-btn sgr-mono"
            aria-pressed={mode === 'orbit'}
            onClick={() => setMode('orbit')}
          >
            ORBIT
          </button>
        </div>

        <div className="sgr-bottom-bar">
          <div className="sgr-menu-slot">
            <SgrMenuCard />
          </div>

          <div className="sgr-scroll-hint">
            <SgrDecodeText className="sgr-mono">SCROLL TO EXPLORE</SgrDecodeText>
          </div>

          <div className="sgr-about-slot">
            <SgrAboutCard />
          </div>
        </div>

        <SgrViewCursor disabled={viewerIndex !== null} />

        {viewerIndex !== null && (
          <SgrViewerModal
            item={CERT_GALLERY_ITEMS[viewerIndex]}
            index={viewerIndex}
            total={CERT_GALLERY_ITEMS.length}
            onClose={() => setViewerIndex(null)}
            onStep={handleStepModal}
          />
        )}

        <SgrPixelReveal containerRef={galleryRef} onReveal={handleReveal} />
      </div>
    </div>
  );
}
