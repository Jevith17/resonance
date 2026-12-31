"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { Pause, Play, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";
import type { AcousticMood } from "../data/landing-data";

interface ResonanceOrb3DProps {
  mood: AcousticMood;
  className?: string;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uFrequency;
  uniform float uAmplitude;
  uniform float uPulse;
  uniform vec2 uPointer;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vDisplacement;
  varying vec3 vLocalPos;

  // Compact 3D value noise (smooth cosine interpolation)
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(
        mix(hash(i + vec3(0, 0, 0)), hash(i + vec3(1, 0, 0)), f.x),
        mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x),
        f.y
      ),
      mix(
        mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
        mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm(vec3 p) {
    float value = 0.0;
    float amp = 0.52;
    for (int i = 0; i < 4; i++) {
      value += amp * noise(p);
      p = p * 2.03 + vec3(1.7, 9.2, 4.1);
      amp *= 0.48;
    }
    return value;
  }

  void main() {
    vec3 dir = normalize(position);
    float n1 = fbm(dir * uFrequency + vec3(uTime * 0.36, -uTime * 0.28, uTime * 0.22));
    float n2 = fbm(dir * (uFrequency * 1.45) - vec3(uTime * 0.2, uTime * 0.31, -uTime * 0.17));

    vec3 pointerDir = normalize(vec3(uPointer.x, uPointer.y, 1.0));
    float pointerFocus = pow(max(dot(dir, pointerDir), 0.0), 4.0);
    float pointerRipple = sin(dot(dir, pointerDir) * 14.0 - uTime * 4.5) * pointerFocus * 0.05;

    float pulseRing = sin(length(dir.xy - uPointer * 0.25) * 12.0 - uPulse * 14.0) * (1.0 - smoothstep(0.0, 1.0, uPulse)) * uPulse * 0.22;
    float displacement = ((n1 * 0.65 + n2 * 0.35) - 0.48) * uAmplitude * 2.0 + pointerRipple + pulseRing;

    vec3 displaced = position + normal * displacement;
    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);

    vDisplacement = displacement;
    vNormal = normalize(normalMatrix * normal);
    vViewPos = -mvPosition.xyz;
    vLocalPos = displaced;

    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uTime;
  uniform float uPulse;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vDisplacement;
  varying vec3 vLocalPos;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    vec3 normal = normalize(vNormal);

    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.35);
    float waveMix = smoothstep(-0.22, 0.24, vDisplacement);
    float verticalBand = 0.5 + 0.5 * sin(vLocalPos.y * 2.2 + uTime * 0.7);
    float diagBand = 0.5 + 0.5 * cos(vLocalPos.x * 1.9 - vLocalPos.z * 1.4 - uTime * 0.5);

    vec3 baseIridescence = mix(uColorA, uColorB, verticalBand);
    baseIridescence = mix(baseIridescence, uColorC, diagBand * 0.65);

    // Bright pearl-studio lighting so it feels crisp on light backgrounds
    vec3 lightDir1 = normalize(vec3(0.65, 0.85, 1.0));
    vec3 lightDir2 = normalize(vec3(-0.7, -0.35, 0.6));
    float diff1 = max(dot(normal, lightDir1), 0.0);
    float diff2 = max(dot(normal, lightDir2), 0.0);

    vec3 halfVec = normalize(lightDir1 + viewDir);
    float spec = pow(max(dot(normal, halfVec), 0.0), 48.0);

    vec3 studioBase = vec3(0.965, 0.978, 0.995);
    vec3 color = mix(studioBase, baseIridescence, 0.28 + waveMix * 0.42 + fresnel * 0.55);
    color = color * (0.72 + diff1 * 0.34 + diff2 * 0.14);
    color += baseIridescence * fresnel * 0.55;
    color += vec3(1.0) * spec * 0.72;

    // Pulse highlight flash
    float pulseGlow = (1.0 - smoothstep(0.0, 1.0, uPulse)) * uPulse;
    color += mix(uColorA, uColorC, 0.5) * pulseGlow * 0.38;

    gl_FragColor = vec4(color, 1.0);
  }
`;

function subscribeReducedMotion(callback: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

export function ResonanceOrb3D({ mood, className }: ResonanceOrb3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const moodRef = useRef<AcousticMood>(mood);
  const prefersReduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
  const [motionOverride, setMotionOverride] = useState<boolean | null>(null);
  const isPlaying = motionOverride ?? !prefersReduced;
  const isPlayingRef = useRef(isPlaying);
  const pulseRef = useRef(0);
  const [webglFailed, setWebglFailed] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.1,
      100,
    );
    camera.position.z = 5.45;

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Core harmonic orb
    const orbGeometry = new THREE.SphereGeometry(1.18, 128, 128);
    const initialMood = moodRef.current;
    const uniforms = {
      uTime: { value: 0 },
      uFrequency: { value: initialMood.frequency },
      uAmplitude: { value: initialMood.amplitude },
      uPulse: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uColorA: { value: new THREE.Color(initialMood.colorA) },
      uColorB: { value: new THREE.Color(initialMood.colorB) },
      uColorC: { value: new THREE.Color(initialMood.colorC) },
    };

    const orbMaterial = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
    });

    const orbMesh = new THREE.Mesh(orbGeometry, orbMaterial);
    rootGroup.add(orbMesh);

    // Subtle wireframe aura shell for depth
    const shellGeo = new THREE.IcosahedronGeometry(1.36, 2);
    const shellMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialMood.colorB),
      wireframe: true,
      transparent: true,
      opacity: 0.08,
    });
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    rootGroup.add(shellMesh);

    // Three orbital acoustic rings
    const ringConfigs = [
      { radius: 1.50, tube: 0.011, tiltX: 1.18, tiltY: 0.28, color: initialMood.colorA, opacity: 0.58 },
      { radius: 1.70, tube: 0.009, tiltX: 0.72, tiltY: -0.68, color: initialMood.colorB, opacity: 0.44 },
      { radius: 1.88, tube: 0.0075, tiltX: -0.88, tiltY: 0.48, color: initialMood.colorC, opacity: 0.36 },
    ];

    const rings: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>[] = [];
    for (const cfg of ringConfigs) {
      const ringGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 16, 128);
      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(cfg.color),
        transparent: true,
        opacity: cfg.opacity,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = cfg.tiltX;
      ring.rotation.y = cfg.tiltY;
      rootGroup.add(ring);
      rings.push(ring);
    }

    // Orbiting acoustic particle cloud
    const particleCount = 260;
    const positions = new Float32Array(particleCount * 3);
    const unitDirs = new Float32Array(particleCount * 3);
    const baseRadii = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const ux = Math.sin(phi) * Math.cos(theta);
      const uy = Math.cos(phi);
      const uz = Math.sin(phi) * Math.sin(theta);
      const r = 1.44 + Math.random() * 0.72;
      unitDirs[i * 3] = ux;
      unitDirs[i * 3 + 1] = uy;
      unitDirs[i * 3 + 2] = uz;
      positions[i * 3] = r * ux;
      positions[i * 3 + 1] = r * uy;
      positions[i * 3 + 2] = r * uz;
      baseRadii[i] = r;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particlesMat = new THREE.PointsMaterial({
      color: new THREE.Color(initialMood.colorA),
      size: 0.032,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });
    const particles = new THREE.Points(particlesGeo, particlesMat);
    rootGroup.add(particles);

    // Interaction state (drag to spin + hover tilt + click pulse)
    let isDragging = false;
    let movedDuringDrag = false;
    let lastX = 0;
    let lastY = 0;
    let dragRotX = 0.14;
    let dragRotY = -0.25;
    let velX = 0;
    let velY = 0.002;
    const targetPointer = new THREE.Vector2(0, 0);

    const canvas = renderer.domElement;
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "pan-y";

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const nx = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = -(((clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
      targetPointer.set(nx, ny);
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      movedDuringDrag = false;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.style.cursor = "grabbing";
      updatePointer(e.clientX, e.clientY);
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        movedDuringDrag = true;
      }
      velY = dx * 0.0065;
      velX = dy * 0.0055;
      dragRotY += velY;
      dragRotX = Math.max(-1.1, Math.min(1.1, dragRotX + velX));
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerUp = () => {
      if (isDragging && !movedDuringDrag) {
        pulseRef.current = 0.01;
      }
      isDragging = false;
      canvas.style.cursor = "grab";
    };

    const onPointerLeave = () => {
      isDragging = false;
      canvas.style.cursor = "grab";
      targetPointer.set(0, 0);
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 1);
      const h = Math.max(entry.contentRect.height, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Scratch colors for smooth mood morphing
    const targetColorA = new THREE.Color();
    const targetColorB = new THREE.Color();
    const targetColorC = new THREE.Color();

    let animId = 0;
    let elapsed = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const activeMood = moodRef.current;

      // Smoothly interpolate mood aesthetics even when paused
      targetColorA.set(activeMood.colorA);
      targetColorB.set(activeMood.colorB);
      targetColorC.set(activeMood.colorC);

      uniforms.uColorA.value.lerp(targetColorA, 0.07);
      uniforms.uColorB.value.lerp(targetColorB, 0.07);
      uniforms.uColorC.value.lerp(targetColorC, 0.07);
      uniforms.uFrequency.value = THREE.MathUtils.lerp(
        uniforms.uFrequency.value,
        activeMood.frequency,
        0.07,
      );
      uniforms.uAmplitude.value = THREE.MathUtils.lerp(
        uniforms.uAmplitude.value,
        activeMood.amplitude,
        0.07,
      );
      uniforms.uPointer.value.lerp(targetPointer, 0.08);

      shellMat.color.copy(uniforms.uColorB.value);
      rings[0].material.color.copy(uniforms.uColorA.value);
      rings[1].material.color.copy(uniforms.uColorB.value);
      rings[2].material.color.copy(uniforms.uColorC.value);
      particlesMat.color.copy(uniforms.uColorA.value);

      if (pulseRef.current > 0) {
        pulseRef.current += dt * 1.15;
        if (pulseRef.current >= 1) {
          pulseRef.current = 0;
        }
      }
      uniforms.uPulse.value = pulseRef.current;

      if (isPlayingRef.current) {
        elapsed += dt * activeMood.speed;
        uniforms.uTime.value = elapsed;

        if (!isDragging) {
          dragRotY += velY + dt * 0.16 * activeMood.speed;
          velX *= 0.94;
          velY *= 0.94;
          dragRotX = THREE.MathUtils.lerp(
            dragRotX + velX,
            0.14 - uniforms.uPointer.value.y * 0.22,
            0.035,
          );
        }

        rings[0].rotation.z += dt * 0.34 * activeMood.speed;
        rings[1].rotation.z -= dt * 0.26 * activeMood.speed;
        rings[2].rotation.x += dt * 0.18 * activeMood.speed;
        shellMesh.rotation.y -= dt * 0.14 * activeMood.speed;
        shellMesh.rotation.x += dt * 0.08 * activeMood.speed;
        particles.rotation.y += dt * 0.09 * activeMood.speed;

        const posAttr = particlesGeo.getAttribute("position") as THREE.BufferAttribute;
        const posArr = posAttr.array as Float32Array;
        const pulseBoost = Math.sin(pulseRef.current * Math.PI) * 0.22;
        for (let i = 0; i < particleCount; i++) {
          const r = baseRadii[i] + Math.sin(elapsed * 1.6 + phases[i]) * 0.06 + pulseBoost;
          posArr[i * 3] = unitDirs[i * 3] * r;
          posArr[i * 3 + 1] = unitDirs[i * 3 + 1] * r;
          posArr[i * 3 + 2] = unitDirs[i * 3 + 2] * r;
        }
        posAttr.needsUpdate = true;
      } else if (isDragging) {
        dragRotX = Math.max(-1.1, Math.min(1.1, dragRotX));
      }

      const pulseScale = 1 + Math.sin(pulseRef.current * Math.PI) * 0.07;
      orbMesh.scale.setScalar(pulseScale);
      rings.forEach((ring, idx) => {
        const ringBoost = 1 + Math.sin(pulseRef.current * Math.PI) * (0.1 + idx * 0.06);
        ring.scale.setScalar(ringBoost);
      });

      rootGroup.rotation.x = dragRotX;
      rootGroup.rotation.y = dragRotY + uniforms.uPointer.value.x * 0.18;

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      orbGeometry.dispose();
      orbMaterial.dispose();
      shellGeo.dispose();
      shellMat.dispose();
      rings.forEach((ring) => {
        ring.geometry.dispose();
        ring.material.dispose();
      });
      particlesGeo.dispose();
      particlesMat.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  const triggerPulse = () => {
    pulseRef.current = 0.01;
    setPulseCount((c) => c + 1);
  };

  return (
    <div className={cn("relative flex flex-col items-center", className)}>
      {/* Ambient studio halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full opacity-55 blur-3xl transition-colors duration-700"
        style={{
          background: `radial-gradient(circle at 38% 36%, ${mood.colorA}55, ${mood.colorB}30 48%, ${mood.colorC}25 72%, transparent 82%)`,
        }}
      />

      {/* Interactive 3D canvas stage */}
      <div
        className="relative aspect-square w-full max-w-[460px] select-none"
        role="img"
        aria-label={`Interactive 3D acoustic sphere representing the ${mood.label} voice preset. Drag to rotate or click to pulse.`}
      >
        {webglFailed ? (
          <div className="flex size-full items-center justify-center p-10">
            <div
              className="relative size-64 rounded-full shadow-2xl transition-all duration-700"
              style={{
                background: `radial-gradient(circle at 32% 30%, #ffffff, ${mood.colorA}88 38%, ${mood.colorB}aa 70%, ${mood.colorC}88)`,
              }}
            >
              <div className="absolute -inset-6 rounded-full border border-dashed border-border/80" />
              <div className="absolute -inset-12 rounded-full border border-border/50" />
            </div>
          </div>
        ) : (
          <div ref={containerRef} className="size-full" />
        )}
      </div>

      {/* Controls bar */}
      <div className="relative z-10 mt-2 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={triggerPulse}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-white/90 px-3.5 text-xs font-medium text-foreground shadow-xs backdrop-blur-sm transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        >
          <Sparkles className="size-3.5 text-[#327c88]" aria-hidden="true" />
          Resonate
          <span className="sr-only">
            {pulseCount > 0 ? ` (pulsed ${pulseCount} times)` : ""}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMotionOverride(!isPlaying)}
          aria-label={isPlaying ? "Pause 3D animation" : "Play 3D animation"}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-white/90 px-3.5 text-xs font-medium text-foreground shadow-xs backdrop-blur-sm transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        >
          {isPlaying ? (
            <>
              <Pause className="size-3.5" aria-hidden="true" />
              Pause
            </>
          ) : (
            <>
              <Play className="size-3.5" aria-hidden="true" />
              Play
            </>
          )}
        </button>
      </div>

      <p className="mt-2.5 text-center text-xs text-muted-foreground">
        {prefersReduced && !isPlaying
          ? "Reduced motion enabled. Drag to orbit or press Play to animate."
          : "Drag to orbit, hover to ripple, click the orb to pulse."}
      </p>
    </div>
  );
}
