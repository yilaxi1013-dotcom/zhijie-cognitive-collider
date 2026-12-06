"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export interface GlobeCityMarker {
  id: string;
  city: string;
  country: string;
  emoji: string;
  lat: number;
  lon: number;
}

interface ProjectedPin {
  id: string;
  city: string;
  emoji: string;
  x: number;
  y: number;
  active: boolean;
  opacity: number;
}

/**
 * 与 Three.js SphereGeometry UV 严格一致的球面坐标换算：
 * - equirectangular u=0 对应 lon=-180°, u=0.5 对应 lon=0°, u=1 对应 lon=+180°
 * - v=1 对应 lat=+90° (北极), v=0 对应 lat=-90° (南极)
 */
function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function targetRotYForLon(lon: number): number {
  return (-(lon + 90) * Math.PI) / 180;
}

function targetRotXForLat(lat: number): number {
  // 适度俯仰角，保留北半球完整立体感与海洋弧度
  return Math.max(-0.78, Math.min(0.78, (lat * 0.72 * Math.PI) / 180));
}

function shortestAngleDelta(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float fresnel = 1.0 - max(dot(vNormal, vViewDir), 0.0);
    float glow = pow(fresnel, 3.1) * uIntensity;
    gl_FragColor = vec4(uColor, clamp(glow, 0.0, 0.88));
  }
`;

/**
 * 基于开源 Three.js + NASA Blue Marble (白天实景) / Black Marble (黑夜夜景)
 * + 真实地形起伏 (Topology) + 海洋高光 (Water Specular) + 实时漂移云层 (Clouds)
 * 打造的旗舰双主题 3D 交互地球仪
 */
export function ThreeEarthGlobe({
  markers,
  activeId,
  onSelect,
  zoom,
  resetTick,
  isDark,
}: {
  markers: GlobeCityMarker[];
  activeId: string;
  onSelect: (id: string) => void;
  zoom: number;
  resetTick: number;
  isDark: boolean;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [pins, setPins] = useState<ProjectedPin[]>([]);
  const [webglReady, setWebglReady] = useState(true);

  const markersRef = useRef(markers);
  markersRef.current = markers;
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

  // 共享场景句柄（主题切换时原地切换材质与光照，零 WebGL 重建闪烁）
  const sceneRefs = useRef<{
    earthMat?: THREE.MeshPhongMaterial;
    cloudMat?: THREE.MeshPhongMaterial;
    atmoUniforms?: { uColor: { value: THREE.Color }; uIntensity: { value: number } };
    ambientLight?: THREE.AmbientLight;
    sunLight?: THREE.DirectionalLight;
    rimLight?: THREE.DirectionalLight;
    starsPoints?: THREE.Points;
    dayTex?: THREE.Texture;
    nightTex?: THREE.Texture;
    waterTex?: THREE.Texture;
    arcGroup?: THREE.Group;
    beaconGroup?: THREE.Group;
    rebuildOverlay?: () => void;
  }>({});

  const rotRef = useRef({
    y: targetRotYForLon(markers[0]?.lon ?? 120.15),
    x: targetRotXForLat(markers[0]?.lat ?? 30.27),
    targetY: targetRotYForLon(markers[0]?.lon ?? 120.15),
    targetX: targetRotXForLat(markers[0]?.lat ?? 30.27),
    dragging: false,
    userDragged: false,
    lastX: 0,
    lastY: 0,
  });

  // 选中城市或点「归位」时，沿最短大圆弧丝滑飞抵该城市经纬度
  useEffect(() => {
    const active = markers.find((m) => m.id === activeId) ?? markers[0];
    if (!active) return;
    rotRef.current.userDragged = false;
    rotRef.current.targetY = targetRotYForLon(active.lon);
    rotRef.current.targetX = targetRotXForLat(active.lat);
  }, [activeId, resetTick, markers]);

  // 同步重建 3D 航线弧线与城市信标点
  useEffect(() => {
    sceneRefs.current.rebuildOverlay?.();
  }, [markers, activeId, isDark]);

  // 日/夜主题实时原地切换贴图、云层透明度、大气散射与光照
  useEffect(() => {
    const r = sceneRefs.current;
    if (!r.earthMat || !r.cloudMat || !r.atmoUniforms || !r.ambientLight || !r.sunLight || !r.rimLight) {
      return;
    }

    if (isDark) {
      // 黑夜静谧克制版：NASA Black Marble 夜景（零荧光、低饱和月光银与远方金星城市灯火）
      if (r.nightTex) {
        r.earthMat.map = r.nightTex;
        r.earthMat.emissiveMap = r.nightTex;
      }
      r.earthMat.color.setHex(0xd4dce8);
      r.earthMat.emissive.setHex(0xc8b596);
      r.earthMat.emissiveIntensity = 0.72;
      r.earthMat.specular.setHex(0x283548);
      r.earthMat.shininess = 10;
      r.earthMat.needsUpdate = true;

      r.cloudMat.opacity = 0.08;
      r.cloudMat.color.setHex(0x9fb2cc);
      r.cloudMat.needsUpdate = true;

      r.atmoUniforms.uColor.value.setHex(0x7c97ba);
      r.atmoUniforms.uIntensity.value = 0.56;

      r.ambientLight.color.setHex(0xb8c6dd);
      r.ambientLight.intensity = 1.05;
      r.sunLight.color.setHex(0xdbe6f6);
      r.sunLight.intensity = 1.05;
      r.rimLight.color.setHex(0x64748b);
      r.rimLight.intensity = 0.55;
      if (r.starsPoints) r.starsPoints.visible = true;
    } else {
      // 白天鲜活实景版：NASA Blue Marble 蔚蓝海洋、翠绿大陆、明亮雪冠与飘逸白昼云层
      if (r.dayTex) {
        r.earthMat.map = r.dayTex;
      }
      r.earthMat.emissiveMap = null;
      r.earthMat.color.setHex(0xffffff);
      r.earthMat.emissive.setHex(0x0c1e38);
      r.earthMat.emissiveIntensity = 0.16;
      r.earthMat.specular.setHex(0x3b82f6);
      r.earthMat.shininess = 24;
      r.earthMat.needsUpdate = true;

      r.cloudMat.opacity = 0.42;
      r.cloudMat.color.setHex(0xffffff);
      r.cloudMat.needsUpdate = true;

      r.atmoUniforms.uColor.value.setHex(0x38bdf8);
      r.atmoUniforms.uIntensity.value = 0.68;

      r.ambientLight.color.setHex(0xe8f3ff);
      r.ambientLight.intensity = 1.25;
      r.sunLight.color.setHex(0xfffcf5);
      r.sunLight.intensity = 1.95;
      r.rimLight.color.setHex(0x7dd3fc);
      r.rimLight.intensity = 0.72;
      if (r.starsPoints) r.starsPoints.visible = false;
    }
  }, [isDark]);

  // 初始化 Three.js WebGL 地球场景
  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglReady(false);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = container.clientWidth || 336;
    const height = container.clientHeight || 208;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0, 3.05);

    // 灯光系统
    const ambientLight = new THREE.AmbientLight(0xe8f3ff, isDarkRef.current ? 1.05 : 1.25);
    const sunLight = new THREE.DirectionalLight(0xfffcf5, isDarkRef.current ? 1.05 : 1.95);
    sunLight.position.set(4.5, 2.6, 5.2);
    const rimLight = new THREE.DirectionalLight(0x7dd3fc, isDarkRef.current ? 0.55 : 0.72);
    rimLight.position.set(-4.0, -1.5, -3.0);
    scene.add(ambientLight, sunLight, rimLight);

    // 黑夜微尘星海（仅暗夜模式可见）
    const starPositions = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) {
      const r = 6.5 + Math.random() * 6;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPositions[i * 3 + 1] = r * Math.cos(ph);
      starPositions[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const starsGeo = new THREE.BufferGeometry();
    starsGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starsMat = new THREE.PointsMaterial({
      color: 0xcbd5e1,
      size: 0.04,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
    });
    const starsPoints = new THREE.Points(starsGeo, starsMat);
    starsPoints.visible = isDarkRef.current;
    scene.add(starsPoints);

    // 加载本地离线开源 NASA 贴图（零外网依赖）
    const loader = new THREE.TextureLoader();
    const dayTex = loader.load("/textures/earth-day.jpg");
    dayTex.colorSpace = THREE.SRGBColorSpace;
    dayTex.anisotropy = 4;

    const nightTex = loader.load("/textures/earth-night.jpg");
    nightTex.colorSpace = THREE.SRGBColorSpace;
    nightTex.anisotropy = 4;

    const bumpTex = loader.load("/textures/earth-topology.png");
    const waterTex = loader.load("/textures/earth-water.png");
    const cloudsTex = loader.load("/textures/earth-clouds.png");

    // 地球主容器（rotation.order = 'XYZ' 确保先绕 Y 转经度，再绕 X 俯仰纬度）
    const earthGroup = new THREE.Group();
    earthGroup.rotation.order = "XYZ";
    scene.add(earthGroup);

    const EARTH_R = 1.0;
    const earthGeo = new THREE.SphereGeometry(EARTH_R, 64, 64);
    const earthMat = new THREE.MeshPhongMaterial({
      map: isDarkRef.current ? nightTex : dayTex,
      emissiveMap: isDarkRef.current ? nightTex : null,
      emissive: new THREE.Color(isDarkRef.current ? 0xc8b596 : 0x0c1e38),
      emissiveIntensity: isDarkRef.current ? 0.72 : 0.16,
      color: new THREE.Color(isDarkRef.current ? 0xd4dce8 : 0xffffff),
      bumpMap: bumpTex,
      bumpScale: 0.032,
      specularMap: waterTex,
      specular: new THREE.Color(isDarkRef.current ? 0x283548 : 0x3b82f6),
      shininess: isDarkRef.current ? 10 : 24,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthGroup.add(earthMesh);

    // 实时缓慢飘移的全球云层球壳
    const cloudGeo = new THREE.SphereGeometry(EARTH_R * 1.015, 48, 48);
    const cloudMat = new THREE.MeshPhongMaterial({
      map: cloudsTex,
      transparent: true,
      opacity: isDarkRef.current ? 0.08 : 0.42,
      depthWrite: false,
      color: new THREE.Color(isDarkRef.current ? 0x9fb2cc : 0xffffff),
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    earthGroup.add(cloudMesh);

    // 细腻经纬刻度细环（增强现代地理情报仪精工质感）
    const graticuleGeo = new THREE.SphereGeometry(EARTH_R * 1.004, 24, 14);
    const graticuleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.045,
    });
    const graticuleMesh = new THREE.Mesh(graticuleGeo, graticuleMat);
    earthGroup.add(graticuleMesh);

    // 菲涅尔大气散射光晕（随昼夜自动切换蔚蓝/冷月银）
    const atmoUniforms = {
      uColor: { value: new THREE.Color(isDarkRef.current ? 0x7c97ba : 0x38bdf8) },
      uIntensity: { value: isDarkRef.current ? 0.56 : 0.68 },
    };
    const atmoGeo = new THREE.SphereGeometry(EARTH_R * 1.065, 48, 48);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: ATMOSPHERE_VERTEX_SHADER,
      fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
      uniforms: atmoUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    scene.add(atmoMesh);

    // 城市 3D 发光柱 + 脉冲环 + 大圆航线容器
    const arcGroup = new THREE.Group();
    const beaconGroup = new THREE.Group();
    earthGroup.add(arcGroup, beaconGroup);

    const pulseMeshes: Array<{ mesh: THREE.Mesh; isActive: boolean; phase: number }> = [];
    const arcTravelers: Array<{
      curve: THREE.QuadraticBezierCurve3;
      dot: THREE.Mesh;
      speed: number;
      offset: number;
    }> = [];

    const clearGroup = (g: THREE.Group) => {
      while (g.children.length > 0) {
        const child = g.children[0];
        g.remove(child);
        if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      }
    };

    const rebuildOverlay = () => {
      clearGroup(arcGroup);
      clearGroup(beaconGroup);
      pulseMeshes.length = 0;
      arcTravelers.length = 0;

      const list = markersRef.current;
      const curId = activeIdRef.current;
      const dark = isDarkRef.current;
      if (list.length === 0) return;

      const activeMarker = list.find((m) => m.id === curId) ?? list[0];
      const activePos = latLonToVec3(activeMarker.lat, activeMarker.lon, EARTH_R * 1.018);

      // 绘制当前城市与其他城市之间的 3D 立体大圆航线与流光粒子
      list.forEach((m, idx) => {
        const pos = latLonToVec3(m.lat, m.lon, EARTH_R * 1.018);
        const isActive = m.id === activeMarker.id;

        // 表面坐标圆点
        const dotGeo = new THREE.SphereGeometry(isActive ? 0.026 : 0.016, 16, 16);
        const dotMat = new THREE.MeshBasicMaterial({
          color: isActive
            ? dark
              ? 0xe2e8f0
              : 0xf43f5e
            : dark
            ? 0x94a8c4
            : 0x2563eb,
        });
        const dot = new THREE.Mesh(dotGeo, dotMat);
        dot.position.copy(pos);
        beaconGroup.add(dot);

        // 贴面脉冲扩散环
        const ringGeo = new THREE.RingGeometry(
          isActive ? 0.032 : 0.02,
          isActive ? 0.048 : 0.03,
          28
        );
        const ringMat = new THREE.MeshBasicMaterial({
          color: isActive
            ? dark
              ? 0xd6b4bc
              : 0xf43f5e
            : dark
            ? 0x8ea4c2
            : 0x3b82f6,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: isActive ? 0.85 : 0.45,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.copy(pos);
        ring.lookAt(pos.clone().multiplyScalar(2));
        beaconGroup.add(ring);
        pulseMeshes.push({ mesh: ring, isActive, phase: idx * 0.9 });

        if (!isActive) {
          const dist = activePos.distanceTo(pos);
          if (dist > 0.06) {
            const mid = activePos.clone().add(pos).multiplyScalar(0.5);
            const altitude = EARTH_R + Math.min(0.42, 0.14 + dist * 0.2);
            mid.normalize().multiplyScalar(altitude);

            const curve = new THREE.QuadraticBezierCurve3(activePos, mid, pos);
            const curvePts = curve.getPoints(36);
            const lineGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
            const lineMat = new THREE.LineBasicMaterial({
              color: idx % 2 === 0
                ? dark
                  ? 0x8ca3c4
                  : 0x2563eb
                : dark
                ? 0xc48b97
                : 0xf97316,
              transparent: true,
              opacity: dark ? 0.5 : 0.72,
            });
            const arcLine = new THREE.Line(lineGeo, lineMat);
            arcGroup.add(arcLine);

            // 沿弧线飞行的信息光点
            const pGeo = new THREE.SphereGeometry(0.015, 10, 10);
            const pMat = new THREE.MeshBasicMaterial({
              color: dark ? 0xf1f5f9 : 0xffffff,
            });
            const traveler = new THREE.Mesh(pGeo, pMat);
            arcGroup.add(traveler);
            arcTravelers.push({
              curve,
              dot: traveler,
              speed: 0.28 + (idx % 3) * 0.06,
              offset: (idx * 0.23) % 1,
            });
          }
        }
      });
    };

    sceneRefs.current = {
      earthMat,
      cloudMat,
      atmoUniforms,
      ambientLight,
      sunLight,
      rimLight,
      starsPoints,
      dayTex,
      nightTex,
      waterTex,
      arcGroup,
      beaconGroup,
      rebuildOverlay,
    };
    rebuildOverlay();

    // 响应容器尺寸变化
    const handleResize = () => {
      const w = container.clientWidth || 336;
      const h = container.clientHeight || 208;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // 交互拖拽旋转地球
    const dom = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      rotRef.current.dragging = true;
      rotRef.current.userDragged = true;
      rotRef.current.lastX = e.clientX;
      rotRef.current.lastY = e.clientY;
      dom.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!rotRef.current.dragging) return;
      const dx = e.clientX - rotRef.current.lastX;
      const dy = e.clientY - rotRef.current.lastY;
      rotRef.current.lastX = e.clientX;
      rotRef.current.lastY = e.clientY;
      rotRef.current.y += dx * 0.009;
      rotRef.current.x = Math.max(-0.95, Math.min(0.95, rotRef.current.x + dy * 0.008));
      rotRef.current.targetY = rotRef.current.y;
      rotRef.current.targetX = rotRef.current.x;
    };
    const onPointerUp = (e: PointerEvent) => {
      rotRef.current.dragging = false;
      try {
        dom.releasePointerCapture?.(e.pointerId);
      } catch {
        // ignore
      }
    };
    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("pointermove", onPointerMove);
    dom.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("pointercancel", onPointerUp);

    // 主动画循环：60fps 旋转插值 + 云层漂移 + 流光弧线 + 2D 防重叠标牌投影
    let raf = 0;
    let t = 0;
    let frameCount = 0;
    const tempVec = new THREE.Vector3();
    const camDir = new THREE.Vector3();

    const animate = () => {
      t += 0.016;
      frameCount += 1;

      const r = rotRef.current;
      if (!r.dragging) {
        if (!r.userDragged) {
          const swayY = Math.sin(t * 0.36) * 0.085;
          r.y += shortestAngleDelta(r.y, r.targetY + swayY) * 0.09;
          r.x += (r.targetX - r.x) * 0.09;
        } else {
          r.y += 0.0012;
        }
      }

      earthGroup.rotation.set(r.x, r.y, 0);
      cloudMesh.rotation.y += 0.00055;

      // 缩放平滑过渡
      const targetZ = 3.08 / Math.max(0.75, Math.min(1.3, zoomRef.current));
      camera.position.z += (targetZ - camera.position.z) * 0.12;

      // 脉冲环动画
      for (const p of pulseMeshes) {
        const wave = (t * (p.isActive ? 1.5 : 0.9) + p.phase) % 1;
        const sc = p.isActive ? 1 + wave * 1.45 : 1 + wave * 0.7;
        p.mesh.scale.set(sc, sc, 1);
        const mat = p.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = (p.isActive ? 0.85 : 0.42) * (1 - wave);
      }

      // 弧线流光粒子推进
      for (const tr of arcTravelers) {
        const u = (t * tr.speed + tr.offset) % 1;
        tr.curve.getPoint(u, tr.dot.position);
      }

      renderer.render(scene, camera);

      // 每 2 帧更新一次 HTML 城市标牌（避免高频 React re-render 同时保证丝滑 30Hz 跟随）
      if (frameCount % 2 === 0) {
        earthGroup.updateMatrixWorld();
        const w = container.clientWidth || 336;
        const h = container.clientHeight || 208;
        const list = markersRef.current;
        const curId = activeIdRef.current;

        const candidates: Array<ProjectedPin & { zDepth: number }> = [];
        for (const m of list) {
          tempVec.copy(latLonToVec3(m.lat, m.lon, EARTH_R * 1.03));
          tempVec.applyMatrix4(earthGroup.matrixWorld);

          // 球面法向与相机方向点积，过滤背面城市
          const worldNormal = tempVec.clone().normalize();
          camDir.copy(camera.position).sub(tempVec).normalize();
          const facing = worldNormal.dot(camDir);
          if (facing < 0.1) continue;

          tempVec.project(camera);
          const sx = (tempVec.x * 0.5 + 0.5) * w;
          const sy = (-tempVec.y * 0.5 + 0.5) * h;

          // 过滤出画布边缘的标牌
          if (sx < 26 || sx > w - 34 || sy < 24 || sy > h - 18) continue;

          candidates.push({
            id: m.id,
            city: m.city,
            emoji: m.emoji,
            x: sx,
            y: sy,
            active: m.id === curId,
            opacity: Math.min(1, Math.max(0.35, (facing - 0.1) * 2.2)),
            zDepth: facing,
          });
        }

        // 优先保留当前选中城市 + 更靠近正面的城市，防重叠互斥距离 54x24px
        candidates.sort((a, b) => {
          if (a.active !== b.active) return a.active ? -1 : 1;
          return b.zDepth - a.zDepth;
        });

        const placed: ProjectedPin[] = [];
        for (const c of candidates) {
          const overlaps = placed.some(
            (p) => Math.abs(p.x - c.x) < 56 && Math.abs(p.y - c.y) < 23
          );
          if (!overlaps && placed.length < 4) {
            placed.push({
              id: c.id,
              city: c.city,
              emoji: c.emoji,
              x: Math.round(c.x * 10) / 10,
              y: Math.round(c.y * 10) / 10,
              active: c.active,
              opacity: Math.round(c.opacity * 100) / 100,
            });
          }
        }
        setPins(placed);
      }

      raf = requestAnimationFrame(animate);
    };

    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("pointercancel", onPointerUp);
      clearGroup(arcGroup);
      clearGroup(beaconGroup);
      earthGeo.dispose();
      earthMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      graticuleGeo.dispose();
      graticuleMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      starsGeo.dispose();
      starsMat.dispose();
      dayTex.dispose();
      nightTex.dispose();
      bumpTex.dispose();
      waterTex.dispose();
      cloudsTex.dispose();
      renderer.dispose();
      if (dom.parentElement === container) {
        container.removeChild(dom);
      }
      sceneRefs.current = {};
    };
  }, []);

  if (!webglReady) {
    return (
      <div
        className={`w-full h-[212px] flex items-center justify-center text-[11.5px] ${
          isDark ? "text-white/55" : "text-[#465166]"
        }`}
      >
        3D 地球加载中...
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      className="relative w-full h-[212px] cursor-grab active:cursor-grabbing select-none touch-none overflow-hidden"
      aria-label="Three.js 3D 昼夜双版全球地理知识地球仪"
    >
      {/* 3D 实时投影可点击城市标牌（自动避让不重叠） */}
      {pins.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(p.id);
          }}
          style={{
            transform: `translate3d(${p.x}px, ${p.y - 16}px, 0) translate(-50%, -50%)`,
            opacity: p.opacity,
          }}
          className={`absolute left-0 top-0 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-semibold whitespace-nowrap transition-colors shadow-md tactile-press ${
            p.active
              ? isDark
                ? "bg-[#E8ECF2] text-[#08090C] ring-2 ring-white/25 z-20"
                : "bg-[#0E1016] text-white ring-2 ring-[#3B82F6]/45 z-20"
              : isDark
              ? "bg-[#0E111A]/85 text-white/90 border border-white/15 hover:bg-[#1A2030]"
              : "bg-white/95 text-[#0E1016] border border-black/10 hover:bg-white"
          }`}
        >
          <span>{p.emoji}</span>
          <span>{p.city}</span>
        </button>
      ))}
    </div>
  );
}
