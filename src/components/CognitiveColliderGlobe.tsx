"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, Minus, Plus, RotateCcw } from "lucide-react";
import { NumberTicker, PixelLedSwitch } from "./MotionPrimitives";

export interface ColliderGlobeProps {
  mode: "globe" | "filter";
  onModeChange: (mode: "globe" | "filter") => void;
  // 观点分歧模式数据
  topicTitle?: string;
  consensusPct: number;
  contrarianPct: number;
  blindspotTag?: string;
  insightQuote?: string;
  mainstreamView?: string;
  contrarianView?: string;
  globalGapView?: string;
  evidenceGrade?: "A" | "B" | "C" | "D";
  onOpenCollision?: () => void;
  // 热榜去水模式数据
  filteredHotPct: number;
  hotNoiseCount: number;
  totalHotFetched: number;
  hotSignalCount: number;
}

interface LatLon {
  lat: number;
  lon: number;
}

interface GlobeCity {
  id: string;
  label: string;
  metric: string;
  lat: number;
  lon: number;
  color: string;
  glow: string;
  kind: "blue" | "rose";
}

interface GlobeArc {
  from: LatLon;
  to: LatLon;
  color: string;
  glow: string;
  phaseOffset: number;
}

/**
 * 确定性大陆点云（涵盖欧亚、东亚、北美、欧洲、澳洲核心轮廓，让 3D 地球一眼真实震撼！）
 */
function buildEarthPointCloud(): Array<{ x: number; y: number; z: number; bright: boolean; size: number }> {
  const pts: Array<{ x: number; y: number; z: number; bright: boolean; size: number }> = [];

  // 更精细的全球陆地热区轮廓 [latMin, latMax, lonMin, lonMax, density]
  const regions: Array<[number, number, number, number, number]> = [
    // 中国 / 东亚核心带（知乎主场，致密城市群灯火）
    [18, 45, 96, 128, 0.92],
    [30, 44, 126, 144, 0.78],
    // 东南亚 & 印度次大陆
    [6, 30, 68, 106, 0.84],
    [-8, 10, 96, 134, 0.52],
    // 欧洲（伦敦 / 巴黎 / 柏林 / 罗马）
    [36, 62, -10, 38, 0.88],
    // 欧亚大陆腹地
    [44, 68, 34, 136, 0.62],
    // 中东 & 北非
    [14, 37, -14, 60, 0.66],
    // 非洲中南部
    [-34, 14, 10, 44, 0.6],
    // 北美（硅谷 / 纽约 / 芝加哥 / 多伦多）
    [24, 58, -126, -68, 0.86],
    // 南美
    [-46, 12, -80, -35, 0.62],
    // 澳洲
    [-38, -12, 114, 154, 0.68],
  ];

  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 1. 高密度经纬微点云（仿 NASA 夜间地球卫星质感）
  for (let lat = -72; lat <= 72; lat += 4.5) {
    const cosLat = Math.cos((lat * Math.PI) / 180);
    const stepLon = Math.max(4.5, Math.round(5.5 / Math.max(0.24, cosLat)));
    for (let lon = -180; lon < 180; lon += stepLon) {
      let inLand = false;
      let highDensity = false;
      for (const [la1, la2, lo1, lo2, dens] of regions) {
        if (lat >= la1 && lat <= la2 && lon >= lo1 && lon <= lo2) {
          if (rand() < dens) {
            inLand = true;
            if (dens > 0.78 && rand() < 0.28) highDensity = true;
          }
          break;
        }
      }
      if (!inLand && rand() > 0.035) continue;

      const jLat = lat + (rand() - 0.5) * 2.2;
      const jLon = lon + (rand() - 0.5) * 2.4;
      const phi = ((90 - jLat) * Math.PI) / 180;
      const theta = ((jLon + 180) * Math.PI) / 180;
      pts.push({
        x: -Math.sin(phi) * Math.cos(theta),
        y: Math.cos(phi),
        z: Math.sin(phi) * Math.sin(theta),
        bright: highDensity,
        size: highDensity ? 1.15 : 0.72,
      });
    }
  }

  // 2. 全球大都市星光集群（北京/上海/大湾区/东京/新加坡/印度/欧洲/美西/美东）
  const hubs: Array<[number, number, number]> = [
    [39.9, 116.4, 24],
    [31.2, 121.5, 26],
    [22.5, 114.1, 24],
    [30.6, 104.1, 16],
    [35.7, 139.7, 22],
    [1.3, 103.8, 16],
    [28.6, 77.2, 22],
    [19.0, 72.8, 18],
    [51.5, -0.1, 24],
    [48.8, 2.3, 20],
    [52.5, 13.4, 18],
    [37.7, -122.4, 22],
    [40.7, -74.0, 24],
  ];
  for (const [hLat, hLon, count] of hubs) {
    for (let k = 0; k < count; k++) {
      const lat = hLat + (rand() - 0.5) * 6.5;
      const lon = hLon + (rand() - 0.5) * 8.5;
      const phi = ((90 - lat) * Math.PI) / 180;
      const theta = ((lon + 180) * Math.PI) / 180;
      pts.push({
        x: -Math.sin(phi) * Math.cos(theta),
        y: Math.cos(phi),
        z: Math.sin(phi) * Math.sin(theta),
        bright: true,
        size: 0.9 + rand() * 0.8,
      });
    }
  }

  return pts;
}

function latLonToVec3(lat: number, lon: number): { x: number; y: number; z: number } {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return {
    x: -Math.sin(phi) * Math.cos(theta),
    y: Math.cos(phi),
    z: Math.sin(phi) * Math.sin(theta),
  };
}

function rotatePoint(
  p: { x: number; y: number; z: number },
  rotY: number,
  rotX: number
): { x: number; y: number; z: number } {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const x1 = p.x * cosY + p.z * sinY;
  const z1 = -p.x * sinY + p.z * cosY;

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const y2 = p.y * cosX - z1 * sinX;
  const z2 = p.y * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

/**
 * 60fps 2x Retina 交互式 3D 地球对撞仪（拖拽旋转 + 惯性回弹 + 脉冲弧线 + 光子传输）
 */
function InteractiveGlobeCanvas({
  consensusPct,
  contrarianPct,
  zoom,
  resetSignal,
  focusLens,
}: {
  consensusPct: number;
  contrarianPct: number;
  zoom: number;
  resetSignal: number;
  focusLens: "contrarian" | "mainstream" | "global";
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const earthPoints = useMemo(() => buildEarthPointCloud(), []);

  // 初始朝向精准正对欧亚大陆 + 中国知乎主场（lon ~85°E 居球体正中央，蓝红双弧正面霸屏！）
  const rotYRef = useRef(-3.02);
  const rotXRef = useRef(0.46);
  const anchorRotRef = useRef<{ y: number; x: number }>({ y: -3.02, x: 0.46 });
  const manualFreeRef = useRef(false);
  const velYRef = useRef(0.0);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  useEffect(() => {
    anchorRotRef.current = { y: -3.02, x: 0.46 };
    rotYRef.current = -3.02;
    rotXRef.current = 0.46;
    manualFreeRef.current = false;
    velYRef.current = 0;
  }, [resetSignal]);

  // 点击不同视角镜头时，平滑飞行旋转 3D 地球到对应地理坐标中心，并保持核心弧线永不漂出正面视野！
  useEffect(() => {
    manualFreeRef.current = false;
    velYRef.current = 0;
    if (focusLens === "contrarian") {
      anchorRotRef.current = { y: -3.14, x: 0.48 };
    } else if (focusLens === "mainstream") {
      anchorRotRef.current = { y: -2.84, x: 0.44 };
    } else {
      anchorRotRef.current = { y: -2.38, x: 0.50 };
    }
  }, [focusLens]);

  const cities: GlobeCity[] = useMemo(
    () => [
      {
        id: "zhihu",
        label: "知乎反面",
        metric: `${contrarianPct}%`,
        lat: 31.2,
        lon: 118.5,
        color: "#FB7185",
        glow: "rgba(244, 63, 94, 0.9)",
        kind: "rose",
      },
      {
        id: "mainstream",
        label: "中文主流",
        metric: `${consensusPct}%`,
        lat: 21.5,
        lon: 78.0,
        color: "#FB7185",
        glow: "rgba(244, 63, 94, 0.85)",
        kind: "rose",
      },
      {
        id: "europe",
        label: "欧洲实证",
        metric: "EU",
        lat: 48.5,
        lon: 16.5,
        color: "#60A5FA",
        glow: "rgba(59, 130, 246, 0.9)",
        kind: "blue",
      },
      {
        id: "eurasia",
        label: "海外前沿",
        metric: "GLOBAL",
        lat: 52.0,
        lon: 82.0,
        color: "#60A5FA",
        glow: "rgba(96, 165, 250, 0.85)",
        kind: "blue",
      },
      {
        id: "us",
        label: "硅谷原版",
        metric: "HN",
        lat: 37.7,
        lon: -122.4,
        color: "#38BDF8",
        glow: "rgba(56, 189, 248, 0.85)",
        kind: "blue",
      },
    ],
    [consensusPct, contrarianPct]
  );

  const arcs: GlobeArc[] = useMemo(
    () => [
      // 欧洲实证 -> 知乎反面（主电光蓝大弧线，横贯正面半球）
      {
        from: { lat: 48.5, lon: 16.5 },
        to: { lat: 31.2, lon: 118.5 },
        color: "#60A5FA",
        glow: "rgba(59, 130, 246, 0.95)",
        phaseOffset: 0.0,
      },
      // 欧洲实证 -> 海外前沿（上方电光蓝双弧，致敬 Dashcube 经典双弧构图！）
      {
        from: { lat: 48.5, lon: 16.5 },
        to: { lat: 52.0, lon: 82.0 },
        color: "#38BDF8",
        glow: "rgba(56, 189, 248, 0.92)",
        phaseOffset: 0.25,
      },
      // 中文主流 -> 知乎反面（下方霓虹赤红警示对撞弧）
      {
        from: { lat: 21.5, lon: 78.0 },
        to: { lat: 31.2, lon: 118.5 },
        color: "#FB7185",
        glow: "rgba(244, 63, 94, 0.95)",
        phaseOffset: 0.45,
      },
      // 知乎 <-> 硅谷 HN 跨太平洋长弧
      {
        from: { lat: 31.2, lon: 118.5 },
        to: { lat: 37.7, lon: -122.4 },
        color: "#818CF8",
        glow: "rgba(129, 140, 248, 0.82)",
        phaseOffset: 0.72,
      },
    ],
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let time = 0;

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth || 330;
      const height = canvas.clientHeight || 226;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      time += 0.014;
      if (!dragRef.current.active) {
        if (manualFreeRef.current) {
          rotYRef.current += velYRef.current;
          velYRef.current *= 0.94;
          if (Math.abs(velYRef.current) < 0.0008) {
            velYRef.current = 0.0008;
          }
        } else {
          // 围绕当前视角锚点优雅微幅 3D 呼吸摆动，始终让欧亚大陆与蓝红双弧居球体正中！
          const desiredY = anchorRotRef.current.y + Math.sin(time * 0.35) * 0.16;
          const desiredX = anchorRotRef.current.x + Math.cos(time * 0.26) * 0.04;
          rotYRef.current += (desiredY - rotYRef.current) * 0.075;
          rotXRef.current += (desiredX - rotXRef.current) * 0.075;
        }
      }

      const cx = width / 2;
      const cy = height / 2 + 2;
      const radius = Math.min(width, height) * 0.44 * zoomRef.current;

      // 1. 球体深空外大气辉光（参照 Dashcube 深邃蓝紫大气环）
      const outerHalo = ctx.createRadialGradient(cx, cy, radius * 0.72, cx, cy, radius * 1.28);
      outerHalo.addColorStop(0, "rgba(59, 130, 246, 0.22)");
      outerHalo.addColorStop(0.55, "rgba(99, 102, 241, 0.08)");
      outerHalo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.28, 0, Math.PI * 2);
      ctx.fill();

      // 2. 暗黑球体本底（拟物光学球面渐变）
      const sphereGrad = ctx.createRadialGradient(
        cx - radius * 0.28,
        cy - radius * 0.32,
        radius * 0.08,
        cx,
        cy,
        radius
      );
      sphereGrad.addColorStop(0, "#2A3248");
      sphereGrad.addColorStop(0.56, "#151A28");
      sphereGrad.addColorStop(1, "#090B12");
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      // 细腻球体大气边缘反光
      ctx.strokeStyle = "rgba(147, 197, 253, 0.24)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // 3. 经纬扫描微细网格线（仅前半球极轻显示）
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      ctx.strokeStyle = "rgba(148, 163, 184, 0.065)";
      ctx.lineWidth = 0.75;
      for (let lat = -45; lat <= 45; lat += 30) {
        ctx.beginPath();
        let started = false;
        for (let lon = -180; lon <= 180; lon += 10) {
          const r = rotatePoint(latLonToVec3(lat, lon), rotYRef.current, rotXRef.current);
          if (r.z > -0.05) {
            const px = cx + r.x * radius;
            const py = cy - r.y * radius;
            if (!started) {
              ctx.moveTo(px, py);
              started = true;
            } else {
              ctx.lineTo(px, py);
            }
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      // 4. 3D 陆地与城市星光点云（景深透明度 + NASA 夜间城市微金灯火）
      for (let i = 0; i < earthPoints.length; i++) {
        const pt = earthPoints[i];
        const r = rotatePoint(pt, rotYRef.current, rotXRef.current);
        if (r.z < -0.12) continue;

        const px = cx + r.x * radius;
        const py = cy - r.y * radius;
        const depth = Math.max(0, (r.z + 0.12) / 1.12);

        if (pt.bright) {
          const twinkle = 0.78 + 0.22 * Math.sin(time * 2.4 + i);
          ctx.fillStyle = `rgba(254, 240, 138, ${(0.55 + depth * 0.45) * twinkle})`;
          ctx.beginPath();
          ctx.arc(px, py, pt.size * (0.78 + depth * 0.58), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(186, 210, 245, ${0.22 + depth * 0.42})`;
          ctx.beginPath();
          ctx.arc(px, py, pt.size * (0.72 + depth * 0.48), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 5. 3D 高空大圆发光弧线 + 实时飞行光子（核心视觉震撼！）
      for (const arc of arcs) {
        const v1 = latLonToVec3(arc.from.lat, arc.from.lon);
        const v2 = latLonToVec3(arc.to.lat, arc.to.lon);
        const steps = 34;
        const projected: Array<{ x: number; y: number; z: number }> = [];

        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          // 球面线性插值 + 高空弧度隆起
          const ix = v1.x * (1 - t) + v2.x * t;
          const iy = v1.y * (1 - t) + v2.y * t;
          const iz = v1.z * (1 - t) + v2.z * t;
          const len = Math.hypot(ix, iy, iz) || 1;
          const lift = 1 + Math.sin(t * Math.PI) * 0.34;
          const r = rotatePoint(
            { x: (ix / len) * lift, y: (iy / len) * lift, z: (iz / len) * lift },
            rotYRef.current,
            rotXRef.current
          );
          projected.push({
            x: cx + r.x * radius,
            y: cy - r.y * radius,
            z: r.z,
          });
        }

        // 绘制光弧轨迹（只绘前景可见段，带霓虹阴影发光）
        ctx.save();
        ctx.lineCap = "round";
        ctx.shadowColor = arc.glow;
        ctx.shadowBlur = 16;
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = 2.05;
        ctx.beginPath();
        let penDown = false;
        for (let s = 0; s < projected.length; s++) {
          const p = projected[s];
          if (p.z > -0.18) {
            if (!penDown) {
              ctx.moveTo(p.x, p.y);
              penDown = true;
            } else {
              ctx.lineTo(p.x, p.y);
            }
          } else {
            penDown = false;
          }
        }
        ctx.stroke();

        // 实时沿弧线飞驰的高亮光子脉冲
        const pulseT = (time * 0.42 + arc.phaseOffset) % 1;
        const idx = Math.min(steps - 1, Math.floor(pulseT * steps));
        const photon = projected[idx];
        if (photon && photon.z > -0.1) {
          ctx.shadowBlur = 16;
          ctx.shadowColor = "#FFFFFF";
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.arc(photon.x, photon.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 6. 重点城市同心雷达波纹环 + 微标签（参照 Dashcube 声呐圆环！）
      for (let i = 0; i < cities.length; i++) {
        const city = cities[i];
        const r = rotatePoint(latLonToVec3(city.lat, city.lon), rotYRef.current, rotXRef.current);
        if (r.z < 0.08) continue;

        const px = cx + r.x * radius;
        const py = cy - r.y * radius;
        const alpha = Math.min(1, (r.z - 0.08) / 0.45);
        const ripple = (time * 0.8 + i * 0.27) % 1;

        ctx.save();
        ctx.globalAlpha = alpha;

        // 扩散脉冲外环
        ctx.strokeStyle = city.color;
        ctx.lineWidth = 1;
        ctx.globalAlpha = alpha * (1 - ripple) * 0.72;
        ctx.beginPath();
        ctx.arc(px, py, 5 + ripple * 16, 0, Math.PI * 2);
        ctx.stroke();

        // 精密双层固定同心环
        ctx.globalAlpha = alpha * 0.42;
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.stroke();

        // 核心发光点
        ctx.globalAlpha = alpha;
        ctx.shadowColor = city.glow;
        ctx.shadowBlur = 12;
        ctx.fillStyle = city.color;
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(px, py, 1.3, 0, Math.PI * 2);
        ctx.fill();

        // 微型浮动数据胶囊
        if (r.z > 0.25) {
          ctx.shadowBlur = 0;
          ctx.font = '600 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          const tagText = `${city.label.slice(0, 4)} ${city.metric}`;
          const tw = ctx.measureText(tagText).width;
          const bx = px - tw / 2 - 5;
          const by = py - 24;
          ctx.fillStyle = "rgba(15, 17, 23, 0.76)";
          ctx.beginPath();
          ctx.roundRect(bx, by, tw + 10, 15, 7);
          ctx.fill();
          ctx.strokeStyle =
            city.kind === "rose" ? "rgba(251,113,133,0.45)" : "rgba(96,165,250,0.4)";
          ctx.lineWidth = 0.75;
          ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,0.92)";
          ctx.textAlign = "center";
          ctx.fillText(tagText, px, by + 10.5);
        }

        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [earthPoints, cities, arcs]);

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={(e) => {
        manualFreeRef.current = true;
        dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
        (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.lastX;
        const dy = e.clientY - dragRef.current.lastY;
        dragRef.current.lastX = e.clientX;
        dragRef.current.lastY = e.clientY;
        rotYRef.current += dx * 0.008;
        rotXRef.current = Math.max(-0.85, Math.min(0.85, rotXRef.current + dy * 0.007));
        velYRef.current = dx * 0.003;
      }}
      onPointerUp={(e) => {
        dragRef.current.active = false;
        try {
          (e.currentTarget as HTMLCanvasElement).releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }}
      onPointerCancel={() => {
        dragRef.current.active = false;
      }}
      className="w-full h-[222px] cursor-grab active:cursor-grabbing touch-none select-none block"
      aria-label="3D 可拖拽知界全球认知对撞球"
    />
  );
}

/**
 * 旗舰级「知界光学仪表舱」：
 * - 模式 1（全球对撞）：Dashcube 风格 60fps 3D 可旋转星光地球仪 + 蓝红脉冲对撞弧 + 声呐环
 * - 模式 2（热榜去水）：Onero/Dashcube 风格 30 格 LED 发光过滤矩阵 + 蓝红双轨实时信号波
 */
export function CognitiveColliderGlobe({
  mode,
  onModeChange,
  topicTitle,
  consensusPct,
  contrarianPct,
  blindspotTag,
  insightQuote,
  mainstreamView,
  contrarianView,
  globalGapView,
  evidenceGrade,
  onOpenCollision,
  filteredHotPct,
  hotNoiseCount,
  totalHotFetched,
  hotSignalCount,
}: ColliderGlobeProps) {
  const [zoom, setZoom] = useState(1);
  const [resetTick, setResetTick] = useState(0);
  const [focusLens, setFocusLens] = useState<"contrarian" | "mainstream" | "global">("contrarian");
  const [activeBarIdx, setActiveBarIdx] = useState<number>(1);
  const [spot, setSpot] = useState({ x: 50, y: 20, active: false });

  const activeLensCopy =
    focusLens === "contrarian"
      ? contrarianView || insightQuote || "知乎一线亲历者拆穿隐性成本与执行盲区"
      : focusLens === "mainstream"
      ? mainstreamView || "主流媒体与行业普遍看好的显性趋势与红利路径"
      : globalGapView || "对照海外英文社区（HN / GitHub / YouTube）一线实证温差";

  // 4 根建筑斜纹交互柱（灵感：参考图 1 左上 Workforce Management 薄荷斜纹柱图，100% 绑定实时热榜去水数据！）
  const filterBars = useMemo(() => {
    const total = Math.max(1, totalHotFetched || 30);
    const noise = Math.max(0, hotNoiseCount);
    const sig = Math.max(0, hotSignalCount);
    const ratio = Math.min(100, Math.max(12, filteredHotPct));
    const deepCount = Math.max(1, Math.min(sig, Math.ceil(sig * 0.6)));
    return [
      {
        label: "吃瓜噪音",
        valueText: `${noise}条`,
        heightPct: Math.min(96, Math.max(28, Math.round((noise / total) * 100))),
        desc: `从 ${total} 条知乎热榜中实时拦截 ${noise} 条低质吃瓜与情绪水文`,
      },
      {
        label: "降噪率",
        valueText: `${ratio}%`,
        heightPct: Math.min(98, Math.max(38, ratio)),
        desc: `当前去水净化率 ${ratio}%，仅保留高信息密度与可实操议题`,
      },
      {
        label: "精选干货",
        valueText: `${sig}条`,
        heightPct: Math.min(88, Math.max(32, Math.round((sig / total) * 100) + 26)),
        desc: `直出 ${sig} 条硬核知乎干货，可一键拉起三方 AI 专家圆桌对撞`,
      },
      {
        label: "硬核深挖",
        valueText: `${deepCount}条`,
        heightPct: Math.min(78, Math.max(26, deepCount * 16)),
        desc: `含技术架构/真实避坑/海外对照的深度议题，点击下方列表即可开辩`,
      },
    ];
  }, [totalHotFetched, hotNoiseCount, hotSignalCount, filteredHotPct]);

  return (
    <section
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setSpot({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
          active: true,
        });
      }}
      onPointerLeave={() => setSpot((s) => ({ ...s, active: false }))}
      className="relative rounded-[28px] bg-[#0B0D12] text-white border border-white/[0.09] shadow-[0_26px_54px_-18px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.1)] overflow-hidden"
    >
      {/* 随动光学星云光晕 */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0.35,
          background: `radial-gradient(260px circle at ${spot.x}% ${spot.y}%, ${
            mode === "filter" ? "rgba(110,231,168,0.14)" : "rgba(129,140,248,0.16)"
          }, transparent 68%)`,
        }}
      />

      {/* 参考图 3：像素 LED 硬件物理拨动开关（全球对撞 ↔ 热榜去水） */}
      <div className="relative z-10 px-3.5 pt-3.5 pb-1">
        <PixelLedSwitch
          isRight={mode === "filter"}
          onToggle={(right) => onModeChange(right ? "filter" : "globe")}
          leftLabel="全球对撞"
          rightLabel="热榜去水"
          leftGlyph="globe"
          rightGlyph="filter"
        />
      </div>

      <AnimatePresence mode="wait">
        {mode === "globe" ? (
          <motion.div
            key="globe-view"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            {/* 左上极简大字核心指标（零多余小字） */}
            <div className="pointer-events-none absolute top-2.5 left-4 z-10 flex items-center gap-2">
              <div className="flex items-baseline gap-0.5">
                <NumberTicker
                  value={contrarianPct}
                  className="font-mono text-[30px] font-semibold leading-none tracking-[-0.04em] text-white"
                />
                <span className="font-mono text-[13px] text-[#FB7185] font-semibold">%</span>
              </div>
              {evidenceGrade && (
                <span className="px-2 py-0.5 rounded-full bg-white/[0.08] border border-white/15 font-mono text-[10px] font-semibold text-[#6EE7A8]">
                  {evidenceGrade}
                </span>
              )}
            </div>

            {/* 右侧极简缩放 / 归位浮控条 */}
            <div className="absolute top-2.5 right-3.5 z-20 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.22, Number((z + 0.1).toFixed(2))))}
                className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-white/[0.1] backdrop-blur-md flex items-center justify-center text-white/80 tactile-press"
                aria-label="放大地球"
                title="放大"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.84, Number((z - 0.1).toFixed(2))))}
                className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-white/[0.1] backdrop-blur-md flex items-center justify-center text-white/80 tactile-press"
                aria-label="缩小地球"
                title="缩小"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setResetTick((t) => t + 1);
                }}
                className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-white/[0.1] backdrop-blur-md flex items-center justify-center text-white/80 tactile-press"
                aria-label="复位视角"
                title="复位视角"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>

            {/* 60fps 3D 可拖拽地球画布 */}
            <InteractiveGlobeCanvas
              consensusPct={consensusPct}
              contrarianPct={contrarianPct}
              zoom={zoom}
              resetSignal={resetTick}
              focusLens={focusLens}
            />

            {/* 交互式三视角坐标镜头 */}
            <div className="relative z-10 px-4 pb-4 -mt-3 space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    {
                      id: "contrarian" as const,
                      label: `反面 ${contrarianPct}%`,
                      dot: "bg-[#FB7185] shadow-[0_0_8px_#FB7185]",
                      activeCls: "bg-[#FB7185]/[0.18] border-[#FB7185]/45 text-white",
                    },
                    {
                      id: "mainstream" as const,
                      label: `主流 ${consensusPct}%`,
                      dot: "bg-[#60A5FA] shadow-[0_0_8px_#60A5FA]",
                      activeCls: "bg-[#3B82F6]/[0.18] border-[#60A5FA]/45 text-white",
                    },
                    {
                      id: "global" as const,
                      label: "海外对照",
                      dot: "bg-[#6EE7A8] shadow-[0_0_8px_#6EE7A8]",
                      activeCls: "bg-[#6EE7A8]/[0.18] border-[#6EE7A8]/45 text-white",
                    },
                  ] as const
                ).map((lens) => (
                  <button
                    key={lens.id}
                    type="button"
                    onClick={() => setFocusLens(lens.id)}
                    className={`py-1.5 px-2 rounded-[12px] border text-[10.5px] font-medium flex items-center justify-center gap-1.5 transition tactile-press ${
                      focusLens === lens.id
                        ? lens.activeCls
                        : "bg-white/[0.04] border-white/[0.07] text-white/60 hover:text-white"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${lens.dot}`} />
                    <span className="truncate">{lens.label}</span>
                  </button>
                ))}
              </div>

              {topicTitle && (
                <button
                  type="button"
                  onClick={onOpenCollision}
                  className="w-full text-left rounded-[16px] bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.1] backdrop-blur-md px-3.5 py-2.5 flex items-center justify-between gap-2.5 transition tactile-press"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5">
                      {blindspotTag && (
                        <span className="px-1.5 py-0.5 rounded bg-[#6EE7A8]/20 text-[#6EE7A8] text-[9px] font-semibold shrink-0">
                          {blindspotTag}
                        </span>
                      )}
                      <span className="text-[12px] font-semibold text-white truncate">
                        {topicTitle}
                      </span>
                    </div>
                    <p className="text-[11px] leading-[1.45] text-white/70 line-clamp-2">
                      {activeLensCopy}
                    </p>
                  </div>
                  <span className="w-7 h-7 rounded-full bg-white text-[#06070A] flex items-center justify-center shrink-0">
                    <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.4]" />
                  </span>
                </button>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="filter-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 px-4 pt-3 pb-4 space-y-3.5"
          >
            {/* 参考图 1 左上：高饱和薄荷绿大字主卡（视觉极强冲击力，极简信息密度） */}
            <div className="rounded-[22px] bg-gradient-to-br from-[#7CEFB7] via-[#5BD99E] to-[#3AC286] text-[#090B10] p-4 space-y-3 shadow-[0_14px_30px_-10px_rgba(91,217,158,0.45)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold tracking-tight opacity-75">热榜净水总览</span>
                <span className="px-2 py-0.5 rounded-full bg-black/10 font-mono text-[10px] font-bold">
                  {hotNoiseCount}/{totalHotFetched} 过滤
                </span>
              </div>
              <div className="flex items-end justify-between gap-3">
                <div className="flex items-baseline gap-1">
                  <NumberTicker
                    value={filteredHotPct}
                    className="font-mono text-[42px] font-bold leading-none tracking-[-0.04em] text-[#090B10]"
                  />
                  <span className="font-mono text-[16px] font-bold">%</span>
                </div>
                <div className="flex-1 max-w-[146px] space-y-1.5 pb-1">
                  <div className="flex justify-between font-mono text-[10px] font-bold">
                    <span>干货 {hotSignalCount}条</span>
                    <span>+{Math.round(filteredHotPct * 0.14)}dB</span>
                  </div>
                  <div className="h-2 rounded-full bg-black/15 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(12, filteredHotPct)}%` }}
                      transition={{ type: "spring", stiffness: 260, damping: 26 }}
                      className="h-full rounded-full bg-[#090B10]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 参考图 1 左下：4 列可点击建筑斜纹柱图（点击任意柱切换薄荷绿斜纹高亮并读明细！） */}
            <div className="space-y-2">
              <div className="grid grid-cols-4 gap-2 items-end h-[112px] pt-2">
                {filterBars.map((bar, idx) => {
                  const active = activeBarIdx === idx;
                  return (
                    <button
                      key={bar.label}
                      type="button"
                      onClick={() => setActiveBarIdx(idx)}
                      className="h-full flex flex-col items-center justify-end gap-1.5 group focus:outline-none"
                    >
                      <span
                        className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-full transition ${
                          active
                            ? "bg-[#6EE7A8] text-[#090B10]"
                            : "text-white/50 group-hover:text-white"
                        }`}
                      >
                        {bar.valueText}
                      </span>
                      <div className="w-full flex-1 flex items-end">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${bar.heightPct}%` }}
                          transition={{ type: "spring", stiffness: 320, damping: 26 }}
                          className={`w-full rounded-[14px] border transition-colors ${
                            active
                              ? "hatch-mint border-[#6EE7A8]/70 shadow-[0_0_20px_-4px_rgba(110,231,168,0.5)]"
                              : "hatch-dark border-white/[0.08] group-hover:border-white/20"
                          }`}
                        />
                      </div>
                      <span
                        className={`text-[10px] truncate transition ${
                          active ? "text-white font-semibold" : "text-white/45"
                        }`}
                      >
                        {bar.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-[14px] bg-white/[0.05] border border-white/[0.08] px-3 py-2 text-[11px] text-white/75 leading-relaxed">
                {filterBars[activeBarIdx]?.desc}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
