import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type SpinMode = 'full' | 'rings' | 'paused';

interface MriScanner3DProps {
  isQuizActive: boolean;
  isQuestionVisible: boolean;
  spinMode: SpinMode;
  activePulseTrigger: number;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.08,
      size / 2,
      size / 2,
      size * 0.5
    );
    grad.addColorStop(0, 'rgba(2, 6, 14, 0.72)');
    grad.addColorStop(0.55, 'rgba(2, 6, 14, 0.35)');
    grad.addColorStop(1, 'rgba(2, 6, 14, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createScannerPanelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#E8EEF5';
    ctx.fillRect(0, 0, 512, 256);

    // Subtle clinical panel seams
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    for (let x = 64; x < 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }

    // Subtle accent stripe
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(0, 22, 512, 6);

    // Ventilation micro-slots
    ctx.fillStyle = 'rgba(30, 41, 59, 0.25)';
    for (let i = 0; i < 16; i++) {
      ctx.fillRect(28 + i * 10, 210, 5, 22);
      ctx.fillRect(300 + i * 10, 210, 5, 22);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createFloorReticleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;

    const radii = [90, 150, 210, 245];
    radii.forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle =
        idx === 1 ? 'rgba(56, 189, 248, 0.30)' : 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = idx === 1 ? 2 : 1.2;
      if (idx === 2) {
        ctx.setLineDash([8, 10]);
      } else {
        ctx.setLineDash([]);
      }
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Degree tick marks around outer calibration circle
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const rIn = deg % 45 === 0 ? 202 : 207;
      const rOut = 216;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * rIn, cy + Math.sin(rad) * rIn);
      ctx.lineTo(cx + Math.cos(rad) * rOut, cy + Math.sin(rad) * rOut);
      ctx.strokeStyle =
        deg % 45 === 0
          ? 'rgba(56, 189, 248, 0.45)'
          : 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = deg % 45 === 0 ? 2 : 1;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export default function MriScanner3D({
  isQuizActive,
  isQuestionVisible,
  spinMode,
  activePulseTrigger,
}: MriScanner3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({
    isQuizActive,
    isQuestionVisible,
    spinMode,
    pulseStrength: 0,
  });

  useEffect(() => {
    stateRef.current.isQuizActive = isQuizActive;
    stateRef.current.isQuestionVisible = isQuestionVisible;
    stateRef.current.spinMode = spinMode;
  }, [isQuizActive, isQuestionVisible, spinMode]);

  useEffect(() => {
    if (activePulseTrigger > 0) {
      stateRef.current.pulseStrength = 1;
    }
  }, [activePulseTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL detection via renderer string
    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080d16);
    scene.fog = new THREE.FogExp2(0x080d16, 0.042);

    // Studio environment reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      60
    );
    camera.position.set(0, 1.55, 6.45);
    camera.lookAt(0, 1.35, 0);

    // Three-point clinical studio lighting + bore interior light
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.65);
    keyLight.position.set(4.5, 7.0, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rimLight.position.set(-4.5, 3.8, -5.2);
    scene.add(rimLight);

    const borePointLight = new THREE.PointLight(0x38bdf8, 1.4, 5.5, 1.6);
    borePointLight.position.set(0, 1.42, 0.35);
    scene.add(borePointLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const disposables: Array<{ dispose: () => void }> = [envTarget];

    const panelTex = createScannerPanelTexture(maxAniso);
    const contactShadowTex = createContactShadowTexture();
    const reticleTex = createFloorReticleTexture(maxAniso);
    disposables.push(panelTex, contactShadowTex, reticleTex);

    // Ground plane & calibration reticle
    const floorGeo = new THREE.CircleGeometry(14, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0b1220,
      roughness: 0.85,
      metalness: 0.15,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);
    disposables.push(floorGeo, floorMat);

    const reticleGeo = new THREE.PlaneGeometry(7.2, 7.2);
    const reticleMat = new THREE.MeshBasicMaterial({
      map: reticleTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const reticleMesh = new THREE.Mesh(reticleGeo, reticleMat);
    reticleMesh.rotation.x = -Math.PI / 2;
    reticleMesh.position.y = 0.015;
    scene.add(reticleMesh);
    disposables.push(reticleGeo, reticleMat);

    const shadowGeo = new THREE.PlaneGeometry(4.8, 4.8);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.02;
    scene.add(shadowMesh);
    disposables.push(shadowGeo, shadowMat);

    // Materials for composite 3D MRI scanner (varied roughness & metalness)
    const outerShellMat = new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      map: panelTex,
      roughness: 0.24,
      metalness: 0.06,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    });

    const accentTrimMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.65,
    });

    const brushedTitaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      roughness: 0.28,
      metalness: 0.88,
      anisotropy: 0.7,
    });

    const copperCoilMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.26,
      metalness: 0.92,
    });

    const innerBoreMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.58,
      metalness: 0.28,
      side: THREE.DoubleSide,
    });

    const boreHaloMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.45,
      roughness: 0.2,
      metalness: 0.1,
    });

    const cushionMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.72,
      metalness: 0.05,
    });

    disposables.push(
      outerShellMat,
      accentTrimMat,
      brushedTitaniumMat,
      copperCoilMat,
      innerBoreMat,
      boreHaloMat,
      cushionMat
    );

    // Root MRI Scanner Assembly (pivoted at ground center y = 0)
    const mriAssembly = new THREE.Group();
    scene.add(mriAssembly);

    // 1. Grounded Mounting Plinth
    const plinthGeo = new THREE.BoxGeometry(2.35, 0.22, 1.95);
    const plinthMesh = new THREE.Mesh(plinthGeo, accentTrimMat);
    plinthMesh.position.set(0, 0.11, -0.05);
    plinthMesh.castShadow = true;
    plinthMesh.receiveShadow = true;
    mriAssembly.add(plinthMesh);
    disposables.push(plinthGeo);

    // 2. Sculpted Support Cradles
    const cradleGeo = new THREE.BoxGeometry(2.05, 0.55, 1.65);
    const cradleMesh = new THREE.Mesh(cradleGeo, brushedTitaniumMat);
    cradleMesh.position.set(0, 0.48, -0.05);
    cradleMesh.castShadow = true;
    cradleMesh.receiveShadow = true;
    mriAssembly.add(cradleMesh);
    disposables.push(cradleGeo);

    // Center of bore sits at y = 1.42
    const gantryCenterGroup = new THREE.Group();
    gantryCenterGroup.position.set(0, 1.42, -0.05);
    mriAssembly.add(gantryCenterGroup);

    // 3. Sculpted Outer Magnet Housing via LatheGeometry (closed hollow torus profile)
    const boreRadius = 0.86;
    const outerRadius = 1.58;
    const halfDepth = 0.92;
    const lathePoints = [
      new THREE.Vector2(boreRadius, -halfDepth + 0.08),
      new THREE.Vector2(boreRadius + 0.08, -halfDepth),
      new THREE.Vector2(outerRadius - 0.16, -halfDepth),
      new THREE.Vector2(outerRadius, -halfDepth + 0.24),
      new THREE.Vector2(outerRadius, halfDepth - 0.24),
      new THREE.Vector2(outerRadius - 0.16, halfDepth),
      new THREE.Vector2(boreRadius + 0.08, halfDepth),
      new THREE.Vector2(boreRadius, halfDepth - 0.08),
      new THREE.Vector2(boreRadius, -halfDepth + 0.08),
    ];
    const shellGeo = new THREE.LatheGeometry(lathePoints, 64);
    shellGeo.rotateX(Math.PI / 2);
    const shellMesh = new THREE.Mesh(shellGeo, outerShellMat);
    shellMesh.castShadow = true;
    shellMesh.receiveShadow = true;
    gantryCenterGroup.add(shellMesh);
    disposables.push(shellGeo);

    // 4. Inner Bore Liner
    const boreLinerGeo = new THREE.CylinderGeometry(
      boreRadius + 0.005,
      boreRadius + 0.005,
      halfDepth * 2 - 0.14,
      48,
      1,
      true
    );
    boreLinerGeo.rotateX(Math.PI / 2);
    const boreLinerMesh = new THREE.Mesh(boreLinerGeo, innerBoreMat);
    gantryCenterGroup.add(boreLinerMesh);
    disposables.push(boreLinerGeo);

    // 5. Front & Rear Glowing Bore Halo Rings
    const haloGeo = new THREE.TorusGeometry(boreRadius + 0.04, 0.024, 16, 64);
    const frontHalo = new THREE.Mesh(haloGeo, boreHaloMat);
    frontHalo.position.z = halfDepth - 0.02;
    gantryCenterGroup.add(frontHalo);

    const rearHalo = new THREE.Mesh(haloGeo, boreHaloMat);
    rearHalo.position.z = -halfDepth + 0.02;
    gantryCenterGroup.add(rearHalo);
    disposables.push(haloGeo);

    // 6. Cryostat Helium Turret Stack (top rear)
    const turretGeo = new THREE.CylinderGeometry(0.26, 0.31, 0.42, 32);
    const turretMesh = new THREE.Mesh(turretGeo, brushedTitaniumMat);
    turretMesh.position.set(0, outerRadius + 0.14, -0.35);
    turretMesh.castShadow = true;
    gantryCenterGroup.add(turretMesh);

    const turretCapGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.07, 32);
    const turretCapMesh = new THREE.Mesh(turretCapGeo, accentTrimMat);
    turretCapMesh.position.set(0, outerRadius + 0.37, -0.35);
    gantryCenterGroup.add(turretCapMesh);
    disposables.push(turretGeo, turretCapGeo);

    // 7. Side Cryo/Gradient Cabinet Pods
    const sidePodGeo = new THREE.BoxGeometry(0.18, 0.72, 0.88);
    const leftPod = new THREE.Mesh(sidePodGeo, brushedTitaniumMat);
    leftPod.position.set(-outerRadius - 0.04, -0.18, -0.1);
    gantryCenterGroup.add(leftPod);

    const rightPod = new THREE.Mesh(sidePodGeo, brushedTitaniumMat);
    rightPod.position.set(outerRadius + 0.04, -0.18, -0.1);
    gantryCenterGroup.add(rightPod);
    disposables.push(sidePodGeo);

    // 8. Rotating Internal Gantry Rotor & Copper Gradient Coil Drum (spins around Z)
    const innerRotorGroup = new THREE.Group();
    gantryCenterGroup.add(innerRotorGroup);

    // Copper superconducting/gradient winding rings inside the bore
    const coilRingGeo = new THREE.TorusGeometry(boreRadius + 0.015, 0.016, 12, 48);
    for (let i = -2; i <= 2; i++) {
      const coilRing = new THREE.Mesh(coilRingGeo, copperCoilMat);
      coilRing.position.z = i * 0.28;
      innerRotorGroup.add(coilRing);
    }
    disposables.push(coilRingGeo);

    // Instanced RF Coil Segments / Rotor Fins around the bore circumference (24 parts)
    const finCount = 24;
    const finGeo = new THREE.BoxGeometry(0.055, 0.16, 0.56);
    const finInstanced = new THREE.InstancedMesh(finGeo, brushedTitaniumMat, finCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < finCount; i++) {
      const angle = (i / finCount) * Math.PI * 2;
      const r = boreRadius + 0.05;
      dummy.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0);
      dummy.rotation.set(0, 0, angle + Math.PI / 2);
      dummy.updateMatrix();
      finInstanced.setMatrixAt(i, dummy.matrix);
    }
    finInstanced.instanceMatrix.needsUpdate = true;
    finInstanced.computeBoundingSphere();
    innerRotorGroup.add(finInstanced);
    disposables.push(finGeo);

    // Front Rotating Laser/Aperture Bezel Markers (12 glowing nodes around front mouth)
    const markerCount = 12;
    const markerGeo = new THREE.BoxGeometry(0.06, 0.025, 0.04);
    const markerInstanced = new THREE.InstancedMesh(markerGeo, boreHaloMat, markerCount);
    for (let i = 0; i < markerCount; i++) {
      const angle = (i / markerCount) * Math.PI * 2;
      const r = boreRadius + 0.19;
      dummy.position.set(Math.cos(angle) * r, Math.sin(angle) * r, halfDepth + 0.005);
      dummy.rotation.set(0, 0, angle);
      dummy.updateMatrix();
      markerInstanced.setMatrixAt(i, dummy.matrix);
    }
    markerInstanced.instanceMatrix.needsUpdate = true;
    markerInstanced.computeBoundingSphere();
    innerRotorGroup.add(markerInstanced);
    disposables.push(markerGeo);

    // 9. Motorized Patient Table & Bed Cradle
    const tablePedestalGeo = new THREE.BoxGeometry(0.56, 0.88, 1.05);
    const tablePedestal = new THREE.Mesh(tablePedestalGeo, outerShellMat);
    tablePedestal.position.set(0, 0.44, 1.52);
    tablePedestal.castShadow = true;
    tablePedestal.receiveShadow = true;
    mriAssembly.add(tablePedestal);

    const tableDeckGeo = new THREE.BoxGeometry(0.74, 0.08, 2.25);
    const tableDeck = new THREE.Mesh(tableDeckGeo, brushedTitaniumMat);
    tableDeck.position.set(0, 0.92, 1.1);
    tableDeck.castShadow = true;
    mriAssembly.add(tableDeck);

    const mattressGeo = new THREE.BoxGeometry(0.64, 0.06, 2.15);
    const mattress = new THREE.Mesh(mattressGeo, cushionMat);
    mattress.position.set(0, 0.99, 1.1);
    mriAssembly.add(mattress);
    disposables.push(tablePedestalGeo, tableDeckGeo, mattressGeo);

    // 10. Orbiting Magnetic Flux Field Rings around exterior when active
    const fluxGroup = new THREE.Group();
    fluxGroup.position.set(0, 1.42, -0.05);
    mriAssembly.add(fluxGroup);

    const fluxRingGeo = new THREE.TorusGeometry(1.92, 0.009, 8, 96);
    const fluxRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
    });
    const fluxRing1 = new THREE.Mesh(fluxRingGeo, fluxRingMat);
    fluxRing1.rotation.x = Math.PI / 2.4;
    fluxGroup.add(fluxRing1);

    const fluxRing2 = new THREE.Mesh(fluxRingGeo, fluxRingMat);
    fluxRing2.rotation.x = -Math.PI / 2.4;
    fluxRing2.rotation.y = Math.PI / 5;
    fluxGroup.add(fluxRing2);
    disposables.push(fluxRingGeo, fluxRingMat);

    // Pre-warm shaders on hardware WebGL
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Initial resting angle: commanding 3/4 view when idle
    mriAssembly.rotation.y = -0.38;

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function handleResize() {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }

    window.addEventListener('resize', handleResize);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };

    const handleContextRestored = () => {
      clock.getDelta();
      tick();
    };

    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      handleContextRestored
    );

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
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

    let currentSpinSpeedY = 0;
    let currentSpinSpeedZ = 0.25;

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      const { isQuizActive: active, isQuestionVisible: visible, spinMode: mode } =
        stateRef.current;

      const displayingQuestions = active && visible;

      // Target spin speeds: full 3D MRI rotation when displaying questions!
      let targetSpeedY = 0.14; // gentle idle showcase rotation
      let targetSpeedZ = 0.35;

      if (mode === 'paused') {
        targetSpeedY = 0;
        targetSpeedZ = 0;
      } else if (displayingQuestions) {
        if (mode === 'full') {
          targetSpeedY = 0.62;
          targetSpeedZ = 1.95;
        } else if (mode === 'rings') {
          targetSpeedY = 0;
          targetSpeedZ = 2.15;
        }
      } else if (active) {
        targetSpeedY = mode === 'full' ? 0.38 : 0;
        targetSpeedZ = 1.1;
      }

      currentSpinSpeedY = THREE.MathUtils.damp(
        currentSpinSpeedY,
        targetSpeedY,
        4.5,
        delta
      );
      currentSpinSpeedZ = THREE.MathUtils.damp(
        currentSpinSpeedZ,
        targetSpeedZ,
        4.5,
        delta
      );

      if (mode === 'rings' && !displayingQuestions) {
        // Settle gently toward front-facing when rings-only is chosen
        mriAssembly.rotation.y = THREE.MathUtils.damp(
          mriAssembly.rotation.y,
          -0.25,
          3.5,
          delta
        );
      } else if (mode === 'rings' && displayingQuestions) {
        mriAssembly.rotation.y = THREE.MathUtils.damp(
          mriAssembly.rotation.y,
          0,
          3.5,
          delta
        );
      } else {
        mriAssembly.rotation.y += currentSpinSpeedY * delta;
      }

      innerRotorGroup.rotation.z += currentSpinSpeedZ * delta;
      fluxGroup.rotation.y -= currentSpinSpeedZ * 0.45 * delta;
      fluxGroup.rotation.z = Math.sin(elapsed * 0.8) * 0.12;

      // Question-transition RF energy pulse on bore halo
      stateRef.current.pulseStrength = THREE.MathUtils.damp(
        stateRef.current.pulseStrength,
        0,
        5.0,
        delta
      );

      const baseEmissive = displayingQuestions ? 1.85 : 1.1;
      boreHaloMat.emissiveIntensity =
        baseEmissive +
        stateRef.current.pulseStrength * 2.2 +
        Math.sin(elapsed * 2.4) * 0.18;

      borePointLight.intensity =
        (displayingQuestions ? 2.1 : 1.2) + stateRef.current.pulseStrength * 1.8;

      fluxRingMat.opacity = displayingQuestions ? 0.42 : 0.16;

      // Smooth camera framing: pull slightly closer onto the bore when questions appear inside
      const targetCamZ = displayingQuestions ? 5.75 : 6.45;
      const targetCamY = displayingQuestions ? 1.44 : 1.62;
      camera.position.z = THREE.MathUtils.damp(
        camera.position.z,
        targetCamZ,
        3.5,
        delta
      );
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        targetCamY,
        3.5,
        delta
      );
      camera.lookAt(0, 1.38, 0);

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
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener(
        'webglcontextlost',
        handleContextLost
      );
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        handleContextRestored
      );
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[#080D16]">
        <div className="h-80 w-80 rounded-full border-4 border-sky-500/40 bg-slate-900/80 shadow-[0_0_80px_rgba(14,165,233,0.2)]" />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 h-full w-full select-none"
      aria-hidden="true"
    />
  );
}
