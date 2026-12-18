import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { SkyEmotion } from '../types/skillmap.ts';

interface SkyAvatar3DProps {
  emotion: SkyEmotion;
  speaking?: boolean;
  className?: string;
  size?: 'hero' | 'compact';
  onInteract?: () => void;
}

const _pointerTarget = new THREE.Vector2(0, 0);

function drawSkyFace(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  emotion: SkyEmotion,
  elapsed: number,
  isBlinking: boolean,
  speaking: boolean,
) {
  ctx.clearRect(0, 0, w, h);

  // Visor deep midnight glass backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0B142A');
  grad.addColorStop(1, '#101B35');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle visor scanline grid
  ctx.strokeStyle = 'rgba(54, 217, 232, 0.08)';
  ctx.lineWidth = 2;
  for (let y = 24; y < h; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const eyeY = h * 0.44;
  const leftEyeX = w * 0.34;
  const rightEyeX = w * 0.66;
  const eyeColor = emotion === 'celebrating' ? '#25B982' : '#36D9E8';
  const secondaryColor = '#3978F6';

  ctx.save();
  ctx.shadowColor = eyeColor;
  ctx.shadowBlur = 18;
  ctx.fillStyle = eyeColor;
  ctx.strokeStyle = eyeColor;
  ctx.lineCap = 'round';

  const drawEye = (cx: number, isRight: boolean) => {
    if (isBlinking) {
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx - 30, eyeY);
      ctx.lineTo(cx + 30, eyeY);
      ctx.stroke();
      return;
    }

    if (emotion === 'celebrating') {
      // Joyful upward chevron eyes
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(cx, eyeY + 10, 26, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      return;
    }

    if (emotion === 'encouraging') {
      // Warm curved friendly eyes
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(cx, eyeY + 6, 25, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      return;
    }

    if (emotion === 'thinking') {
      // Focused asymmetric eyes
      const rX = 24;
      const rY = isRight ? 16 : 30;
      ctx.beginPath();
      ctx.ellipse(cx, eyeY + (isRight ? -4 : 0), rX, rY, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx + 8, eyeY - 10, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = eyeColor;
      return;
    }

    // Default expressive rounded pill eyes
    const wEye = 46;
    const hEye = 62;
    const x = cx - wEye / 2;
    const y = eyeY - hEye / 2;
    const r = 22;
    ctx.beginPath();
    ctx.roundRect(x, y, wEye, hEye, r);
    ctx.fill();

    // Specular highlight pupil
    ctx.fillStyle = '#F5F8FF';
    ctx.beginPath();
    ctx.arc(cx + 10, eyeY - 13, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = eyeColor;
  };

  drawEye(leftEyeX, false);
  drawEye(rightEyeX, true);

  // Expressive mouth / voice waveform
  const mouthY = h * 0.72;
  ctx.strokeStyle = secondaryColor;
  ctx.shadowColor = secondaryColor;
  ctx.lineWidth = 9;

  if (speaking || emotion === 'speaking') {
    const bars = 7;
    const spacing = 18;
    const startX = w * 0.5 - ((bars - 1) * spacing) / 2;
    for (let i = 0; i < bars; i++) {
      const wave = Math.abs(Math.sin(elapsed * 10 + i * 0.9));
      const barH = 10 + wave * 28;
      ctx.strokeStyle = i % 2 === 0 ? '#36D9E8' : '#3978F6';
      ctx.beginPath();
      ctx.moveTo(startX + i * spacing, mouthY - barH / 2);
      ctx.lineTo(startX + i * spacing, mouthY + barH / 2);
      ctx.stroke();
    }
  } else if (emotion === 'celebrating') {
    ctx.strokeStyle = '#25B982';
    ctx.beginPath();
    ctx.arc(w * 0.5, mouthY - 8, 30, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (emotion === 'thinking') {
    ctx.strokeStyle = '#36D9E8';
    ctx.beginPath();
    ctx.moveTo(w * 0.44, mouthY);
    ctx.quadraticCurveTo(w * 0.5, mouthY - 6, w * 0.56, mouthY);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#36D9E8';
    ctx.beginPath();
    ctx.arc(w * 0.5, mouthY - 12, 24, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();
}

export function SkyAvatar3D({
  emotion,
  speaking = false,
  className = '',
  size = 'hero',
  onInteract,
}: SkyAvatar3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const emotionRef = useRef<SkyEmotion>(emotion);
  const speakingRef = useRef<boolean>(speaking);
  const pointerRef = useRef({ x: 0, y: 0, hovering: false, pulse: 0 });

  useEffect(() => {
    emotionRef.current = emotion;
  }, [emotion]);

  useEffect(() => {
    speakingRef.current = speaking;
  }, [speaking]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(160, container.clientWidth);
    const height = Math.max(160, container.clientHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    camera.position.set(0, 0.38, 4.1);
    camera.lookAt(0, 0.25, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Balanced 3-point warm/cool studio lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x101b35, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(2.8, 4.2, 3.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    const d = 2.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x36d9e8, 1.15);
    rimLight.position.set(-2.6, 1.8, -2.5);
    scene.add(rimLight);

    // Materials library (varied roughness >= 0.25 & metalness across adjacent parts)
    const ceramicWhiteMat = new THREE.MeshPhysicalMaterial({
      color: 0xf5f8ff,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    });
    const navyChassisMat = new THREE.MeshStandardMaterial({
      color: 0x101b35,
      roughness: 0.58,
      metalness: 0.28,
    });
    const electricBlueMat = new THREE.MeshStandardMaterial({
      color: 0x3978f6,
      roughness: 0.3,
      metalness: 0.45,
    });
    const cyanEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0x36d9e8,
      emissive: 0x36d9e8,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.6,
    });

    // Dynamic Visor Face CanvasTexture
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 512;
    faceCanvas.height = 320;
    const faceCtx = faceCanvas.getContext('2d')!;
    const faceTexture = new THREE.CanvasTexture(faceCanvas);
    faceTexture.colorSpace = THREE.SRGBColorSpace;
    faceTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const visorMat = new THREE.MeshPhysicalMaterial({
      map: faceTexture,
      emissiveMap: faceTexture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.65,
      roughness: 0.14,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });

    // Composite 12-Part SKY Group (Bottom-center grounded pivot)
    const skyRoot = new THREE.Group();
    scene.add(skyRoot);

    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.08;
    skyRoot.add(bodyPivot);

    // 1. Torso Ovoid Shell (LatheGeometry)
    const torsoPoints: THREE.Vector2[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const y = t * 0.92;
      const r = Math.sin(t * Math.PI) * 0.42 + (t > 0.15 && t < 0.85 ? 0.05 : 0);
      torsoPoints.push(new THREE.Vector2(Math.max(0.01, r), y));
    }
    const torsoGeo = new THREE.LatheGeometry(torsoPoints, 32);
    const torsoMesh = new THREE.Mesh(torsoGeo, ceramicWhiteMat);
    torsoMesh.position.y = -0.32;
    torsoMesh.castShadow = true;
    bodyPivot.add(torsoMesh);

    // 2. Navy Collar & Core Housing
    const collarGeo = new THREE.CylinderGeometry(0.26, 0.31, 0.14, 28);
    const collarMesh = new THREE.Mesh(collarGeo, navyChassisMat);
    collarMesh.position.y = 0.56;
    bodyPivot.add(collarMesh);

    // 3. Chest Core Emblem
    const coreRingGeo = new THREE.TorusGeometry(0.11, 0.024, 16, 32);
    const coreRingMesh = new THREE.Mesh(coreRingGeo, electricBlueMat);
    coreRingMesh.position.set(0, 0.2, 0.42);
    bodyPivot.add(coreRingMesh);

    const coreGemGeo = new THREE.OctahedronGeometry(0.065, 1);
    const coreGemMesh = new THREE.Mesh(coreGemGeo, cyanEmissiveMat);
    coreGemMesh.position.set(0, 0.2, 0.43);
    bodyPivot.add(coreGemMesh);

    // 4. Floating Base Thruster Ring
    const baseRingGeo = new THREE.TorusGeometry(0.22, 0.032, 16, 32);
    const baseRingMesh = new THREE.Mesh(baseRingGeo, cyanEmissiveMat);
    baseRingMesh.rotation.x = Math.PI / 2;
    baseRingMesh.position.y = -0.34;
    bodyPivot.add(baseRingMesh);

    // 5. Head Pivot Group
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.9, 0);
    bodyPivot.add(headGroup);

    // Helmet Outer Shell
    const helmetGeo = new THREE.SphereGeometry(0.46, 36, 28);
    helmetGeo.scale(1.12, 0.92, 0.96);
    const helmetMesh = new THREE.Mesh(helmetGeo, ceramicWhiteMat);
    helmetMesh.castShadow = true;
    headGroup.add(helmetMesh);

    // Inner Dark Bezel
    const bezelGeo = new THREE.SphereGeometry(0.44, 32, 24);
    bezelGeo.scale(1.04, 0.82, 0.92);
    const bezelMesh = new THREE.Mesh(bezelGeo, navyChassisMat);
    bezelMesh.position.z = 0.04;
    headGroup.add(bezelMesh);

    // Curved Visor Face Screen
    const visorGeo = new THREE.SphereGeometry(
      0.442,
      32,
      24,
      -Math.PI * 0.34,
      Math.PI * 0.68,
      Math.PI * 0.24,
      Math.PI * 0.52,
    );
    visorGeo.rotateY(Math.PI / 2);
    visorGeo.scale(1.03, 0.81, 0.93);
    const visorMesh = new THREE.Mesh(visorGeo, visorMat);
    visorMesh.position.z = 0.045;
    headGroup.add(visorMesh);

    // 6. Articulated Ear Pods + Cyan Glow Rings
    const earGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.09, 24);
    earGeo.rotateZ(Math.PI / 2);
    const earRingGeo = new THREE.TorusGeometry(0.105, 0.016, 12, 24);
    earRingGeo.rotateY(Math.PI / 2);

    const leftEar = new THREE.Mesh(earGeo, electricBlueMat);
    leftEar.position.set(-0.52, 0.01, 0);
    headGroup.add(leftEar);
    const leftEarRing = new THREE.Mesh(earRingGeo, cyanEmissiveMat);
    leftEarRing.position.set(-0.555, 0.01, 0);
    headGroup.add(leftEarRing);

    const rightEar = new THREE.Mesh(earGeo, electricBlueMat);
    rightEar.position.set(0.52, 0.01, 0);
    headGroup.add(rightEar);
    const rightEarRing = new THREE.Mesh(earRingGeo, cyanEmissiveMat);
    rightEarRing.position.set(0.555, 0.01, 0);
    headGroup.add(rightEarRing);

    // 7. Antenna Fin Crest
    const crestGeo = new THREE.CapsuleGeometry(0.032, 0.16, 8, 12);
    const crestMesh = new THREE.Mesh(crestGeo, electricBlueMat);
    crestMesh.position.set(0, 0.44, -0.04);
    crestMesh.rotation.x = -0.25;
    headGroup.add(crestMesh);

    const crestTipGeo = new THREE.SphereGeometry(0.048, 16, 16);
    const crestTipMesh = new THREE.Mesh(crestTipGeo, cyanEmissiveMat);
    crestTipMesh.position.set(0, 0.56, -0.07);
    headGroup.add(crestTipMesh);

    // 8. Left & Right Articulated Arms
    const buildArm = (side: -1 | 1) => {
      const shoulderPivot = new THREE.Group();
      shoulderPivot.position.set(side * 0.48, 0.42, 0);
      bodyPivot.add(shoulderPivot);

      const pauldronGeo = new THREE.SphereGeometry(0.11, 20, 16);
      const pauldron = new THREE.Mesh(pauldronGeo, electricBlueMat);
      shoulderPivot.add(pauldron);

      const forearmGeo = new THREE.CapsuleGeometry(0.075, 0.24, 10, 16);
      const forearm = new THREE.Mesh(forearmGeo, ceramicWhiteMat);
      forearm.position.set(side * 0.04, -0.22, 0.02);
      forearm.rotation.z = side * 0.14;
      forearm.castShadow = true;
      shoulderPivot.add(forearm);

      const cuffGeo = new THREE.TorusGeometry(0.078, 0.016, 12, 20);
      cuffGeo.rotateX(Math.PI / 2);
      const cuff = new THREE.Mesh(cuffGeo, cyanEmissiveMat);
      cuff.position.set(side * 0.055, -0.32, 0.02);
      shoulderPivot.add(cuff);

      return shoulderPivot;
    };

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);

    // 9. Dorsal Orbital Halo Ring
    const haloGroup = new THREE.Group();
    haloGroup.position.set(0, 0.5, -0.45);
    bodyPivot.add(haloGroup);

    const haloGeo = new THREE.TorusGeometry(0.68, 0.022, 14, 48);
    const haloMesh = new THREE.Mesh(haloGeo, electricBlueMat);
    haloGroup.add(haloMesh);

    const haloNodeGeo = new THREE.SphereGeometry(0.05, 16, 16);
    const haloNodeA = new THREE.Mesh(haloNodeGeo, cyanEmissiveMat);
    haloNodeA.position.set(0.68, 0, 0);
    haloGroup.add(haloNodeA);
    const haloNodeB = new THREE.Mesh(haloNodeGeo, cyanEmissiveMat);
    haloNodeB.position.set(-0.68, 0, 0);
    haloGroup.add(haloNodeB);

    // 10. Grounded Radial Contact Shadow Plane
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d')!;
    const sGrad = sCtx.createRadialGradient(128, 128, 10, 128, 128, 120);
    sGrad.addColorStop(0, 'rgba(16, 27, 53, 0.36)');
    sGrad.addColorStop(0.55, 'rgba(16, 27, 53, 0.14)');
    sGrad.addColorStop(1, 'rgba(16, 27, 53, 0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const contactShadowGeo = new THREE.PlaneGeometry(1.75, 1.75);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -0.62;
    skyRoot.add(contactShadow);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      _pointerTarget.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      pointerRef.current.x = THREE.MathUtils.clamp(_pointerTarget.x, -1, 1);
      pointerRef.current.y = THREE.MathUtils.clamp(_pointerTarget.y, -1, 1);
      pointerRef.current.hovering = true;
    };

    const handlePointerLeave = () => {
      pointerRef.current.hovering = false;
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    };

    const handleClick = () => {
      pointerRef.current.pulse = 1;
      onInteract?.();
    };

    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);
    container.addEventListener('click', handleClick);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const nextW = Math.max(120, container.clientWidth);
      const nextH = Math.max(120, container.clientHeight);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let nextBlinkAt = 2.6;
    let lastFaceDraw = -1;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const delta = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const currentEmotion = emotionRef.current;
      const isSpeaking = speakingRef.current || currentEmotion === 'speaking';

      // Blink cadence
      if (elapsed > nextBlinkAt + 0.14) {
        nextBlinkAt = elapsed + 2.8 + (elapsed % 1.9);
      }
      const isBlinking = elapsed >= nextBlinkAt && elapsed <= nextBlinkAt + 0.14;

      // Throttle canvas texture redraw to ~24fps unless speaking
      const drawInterval = isSpeaking ? 0.03 : 0.06;
      if (elapsed - lastFaceDraw >= drawInterval || isBlinking) {
        drawSkyFace(
          faceCtx,
          faceCanvas.width,
          faceCanvas.height,
          currentEmotion,
          elapsed,
          isBlinking,
          isSpeaking,
        );
        faceTexture.needsUpdate = true;
        lastFaceDraw = elapsed;
      }

      // Hover / gesture kinematics via exponential damping
      let hoverAmp = 0.055;
      let hoverSpeed = 2.1;
      let targetHeadPitch = -pointerRef.current.y * 0.14;
      let targetHeadYaw = pointerRef.current.x * 0.28;
      let targetHeadRoll = 0;
      let targetLeftArmZ = 0.1;
      let targetLeftArmX = 0;
      let targetRightArmZ = -0.1;
      let targetRightArmX = 0;
      let haloSpinSpeed = 0.55;

      if (currentEmotion === 'thinking') {
        hoverAmp = 0.03;
        targetHeadRoll = 0.14;
        targetHeadPitch = -0.08;
        targetRightArmZ = -0.85;
        targetRightArmX = -0.75;
        haloSpinSpeed = 1.4;
      } else if (currentEmotion === 'celebrating') {
        hoverAmp = 0.12;
        hoverSpeed = 5.2;
        targetLeftArmZ = 1.35 + Math.sin(elapsed * 8) * 0.25;
        targetRightArmZ = -1.35 - Math.sin(elapsed * 8) * 0.25;
        targetLeftArmX = -0.35;
        targetRightArmX = -0.35;
        haloSpinSpeed = 3.2;
      } else if (currentEmotion === 'encouraging') {
        targetRightArmZ = -1.15 + Math.sin(elapsed * 6.5) * 0.3;
        targetRightArmX = -0.3;
        targetHeadRoll = -0.06;
      } else if (isSpeaking) {
        targetHeadPitch += Math.sin(elapsed * 5.5) * 0.06;
        targetLeftArmX = -0.18 + Math.sin(elapsed * 4) * 0.12;
        targetRightArmX = -0.18 - Math.sin(elapsed * 4) * 0.12;
      }

      if (pointerRef.current.pulse > 0.01) {
        pointerRef.current.pulse = THREE.MathUtils.damp(pointerRef.current.pulse, 0, 5, delta);
        targetRightArmZ -= pointerRef.current.pulse * 0.9;
      }

      bodyPivot.position.y =
        0.08 + Math.sin(elapsed * hoverSpeed) * hoverAmp + pointerRef.current.pulse * 0.09;
      bodyPivot.rotation.y = THREE.MathUtils.damp(
        bodyPivot.rotation.y,
        pointerRef.current.x * 0.18,
        6,
        delta,
      );

      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, targetHeadPitch, 8, delta);
      headGroup.rotation.y = THREE.MathUtils.damp(headGroup.rotation.y, targetHeadYaw, 8, delta);
      headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, targetHeadRoll, 7, delta);

      leftArm.rotation.z = THREE.MathUtils.damp(leftArm.rotation.z, targetLeftArmZ, 8, delta);
      leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, targetLeftArmX, 8, delta);
      rightArm.rotation.z = THREE.MathUtils.damp(rightArm.rotation.z, targetRightArmZ, 8, delta);
      rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, targetRightArmX, 8, delta);

      haloGroup.rotation.z += delta * haloSpinSpeed;
      haloGroup.rotation.x = Math.sin(elapsed * 1.1) * 0.14;
      coreGemMesh.rotation.y += delta * 1.3;

      const shadowScale = 1 - Math.sin(elapsed * hoverSpeed) * 0.06;
      contactShadow.scale.set(shadowScale, shadowScale, 1);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      container.removeEventListener('click', handleClick);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      faceTexture.dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onInteract]);

  return (
    <div
      ref={mountRef}
      role="img"
      aria-label={`SKY 3D learning companion feeling ${emotion}`}
      className={`relative cursor-pointer select-none ${
        size === 'hero' ? 'h-[260px] w-full sm:h-[310px]' : 'h-[150px] w-[150px]'
      } ${className}`}
    />
  );
}
