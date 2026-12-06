"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, Minus, Plus, RotateCcw, Sparkles } from "lucide-react";
import { NumberTicker } from "./MotionPrimitives";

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
  const [spot, setSpot] = useState({ x: 50, y: 20, active: false });

  const activeLensCopy =
    focusLens === "contrarian"
      ? contrarianView || insightQuote || "知乎一线亲历者拆穿隐性成本与执行盲区"
      : focusLens === "mainstream"
      ? mainstreamView || "主流媒体与行业普遍看好的显性趋势与红利路径"
      : globalGapView || "对照海外英文社区（HN / GitHub / YouTube）一线实证温差";

  // 30 格热榜矩阵：用固定分布把精选干货点与已滤吃瓜点可视化
  const totalSlots = Math.max(12, Math.min(30, totalHotFetched || 30));
  const signalIndices = useMemo(() => {
    const count = Math.max(1, Math.min(totalSlots, hotSignalCount || 5));
    const set = new Set<number>();
    const stride = totalSlots / count;
    for (let i = 0; i < count; i++) {
      set.add(Math.min(totalSlots - 1, Math.floor(i * stride + 1)));
    }
    return set;
  }, [totalSlots, hotSignalCount]);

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
      className="relative rounded-[28px] bg-[#0E1016] text-white border border-white/[0.09] shadow-[0_26px_54px_-18px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.12)] overflow-hidden"
    >
      {/* 随动光学星云光晕 */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0.45,
          background: `radial-gradient(260px circle at ${spot.x}% ${spot.y}%, rgba(59,130,246,0.16), transparent 68%)`,
        }}
      />

      {/* 顶部模式切换 + 实时状态 */}
      <div className="relative z-10 px-4 pt-3.5 pb-1 flex items-center justify-between gap-2">
        <div className="relative p-0.5 rounded-full bg-white/[0.07] border border-white/[0.08] grid grid-cols-2 w-[176px]">
          {(
            [
              { id: "globe" as const, label: "全球对撞" },
              { id: "filter" as const, label: "热榜去水" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onModeChange(item.id)}
              className={`relative z-10 py-1 rounded-full text-[11px] font-medium transition-colors ${
                mode === item.id ? "text-[#0E1016]" : "text-white/60 hover:text-white"
              }`}
            >
              {mode === item.id && (
                <motion.span
                  layoutId="colliderHeroModePill"
                  transition={{ type: "spring", stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-full bg-white shadow-sm -z-10"
                />
              )}
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {evidenceGrade && mode === "globe" && (
            <span className="px-2 py-0.5 rounded-full bg-white/[0.09] border border-white/15 font-mono text-[9.5px] font-semibold text-white/90">
              实证 {evidenceGrade}
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/[0.06] text-[9.5px] font-mono text-white/60">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399] animate-pulse" />
            LIVE
          </span>
        </div>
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
            {/* 左上精密核心指标 */}
            <div className="pointer-events-none absolute top-2 left-4 z-10 space-y-0.5">
              <div className="text-[9.5px] font-mono uppercase tracking-[0.12em] text-white/45">
                反面提醒指数
              </div>
              <div className="flex items-baseline gap-1">
                <NumberTicker
                  value={contrarianPct}
                  className="font-mono text-[28px] font-semibold leading-none tracking-[-0.04em] text-white"
                />
                <span className="font-mono text-[13px] text-[#FB7185] font-semibold">%</span>
              </div>
            </div>

            {/* 右侧 Dashcube 风格极简缩放 / 归位浮控条 */}
            <div className="absolute top-3 right-3.5 z-20 flex flex-col gap-1.5">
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

            {/* 60fps 3D 可拖拽地球画布（随下方视角切换平滑飞向对应地理坐标！） */}
            <InteractiveGlobeCanvas
              consensusPct={consensusPct}
              contrarianPct={contrarianPct}
              zoom={zoom}
              resetSignal={resetTick}
              focusLens={focusLens}
            />

            {/* 交互式三视角坐标镜头（点击旋转地球并即时预览该视角核心论据！） */}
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
                      dot: "bg-[#34D399] shadow-[0_0_8px_#34D399]",
                      activeCls: "bg-[#34D399]/[0.18] border-[#34D399]/45 text-white",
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

              {/* 发光双极对撞能量条 */}
              <div className="relative h-1.5 rounded-full bg-white/10 overflow-hidden flex">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${consensusPct}%` }}
                  transition={{ type: "spring", stiffness: 220, damping: 28 }}
                  className="h-full bg-gradient-to-r from-[#2563EB] to-[#60A5FA] shadow-[0_0_12px_rgba(96,165,250,0.8)]"
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${contrarianPct}%` }}
                  transition={{ type: "spring", stiffness: 220, damping: 28 }}
                  className="h-full bg-gradient-to-r from-[#FB7185] to-[#E11D48] shadow-[0_0_12px_rgba(251,113,133,0.85)]"
                />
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
                        <span className="px-1.5 py-0.5 rounded bg-[#3B82F6]/25 border border-[#60A5FA]/30 text-[#93C5FD] text-[9px] font-medium shrink-0">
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
                  <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#60A5FA] to-[#3B82F6] text-white flex items-center justify-center shrink-0 shadow-[0_6px_14px_-3px_rgba(59,130,246,0.7)]">
                    <ArrowUpRight className="w-3.5 h-3.5" />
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
            className="relative z-10 px-4 pt-3 pb-4 space-y-4"
          >
            {/* 顶部数字滚轮 + 双指标 */}
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-white/45">
                  知乎热榜语义降噪率
                </div>
                <div className="flex items-baseline gap-1 mt-1">
                  <NumberTicker
                    value={filteredHotPct}
                    className="font-mono text-[38px] font-semibold leading-none tracking-[-0.04em] text-white"
                  />
                  <span className="font-mono text-[16px] text-[#34D399] font-semibold">%</span>
                </div>
              </div>

              <div className="flex items-center gap-3 text-right">
                <div>
                  <div className="text-[9.5px] text-white/45">已拦吃瓜</div>
                  <div className="font-mono text-[15px] font-semibold text-[#FB7185]">
                    {hotNoiseCount}
                    <span className="text-[10px] text-white/40 font-normal">/{totalHotFetched}</span>
                  </div>
                </div>
                <div className="w-px h-7 bg-white/10" />
                <div>
                  <div className="text-[9.5px] text-white/45">精选干货</div>
                  <div className="font-mono text-[15px] font-semibold text-[#34D399]">
                    {hotSignalCount}
                    <span className="text-[10px] text-white/40 font-normal">条</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 30 格发光 LED 滤网矩阵（灵感：Onero & Dashcube LED 精密矩阵！） */}
            <div className="relative rounded-[18px] bg-white/[0.04] border border-white/[0.08] p-3.5 space-y-2.5 overflow-hidden">
              {/* 扫光光束 */}
              <div className="pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/[0.07] to-transparent laser-sweep" />

              <div className="flex items-center justify-between text-[10px] font-mono text-white/50">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#34D399]" />
                  {totalSlots} 条实时热榜光点滤网
                </span>
                <span className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1 text-[#34D399]">
                    <span className="w-2 h-1 rounded-full bg-[#34D399]" /> 干货
                  </span>
                  <span className="inline-flex items-center gap-1 text-white/40">
                    <span className="w-2 h-1 rounded-full bg-[#FB7185]/45" /> 噪音
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-10 gap-1.5">
                {Array.from({ length: totalSlots }).map((_, idx) => {
                  const isSignal = signalIndices.has(idx);
                  return (
                    <motion.div
                      key={idx}
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{
                        delay: idx * 0.015,
                        type: "spring",
                        stiffness: 380,
                        damping: 22,
                      }}
                      className={`h-3 rounded-[4px] ${
                        isSignal
                          ? "bg-[#34D399] shadow-[0_0_10px_rgba(52,211,153,0.85)]"
                          : "bg-[#FB7185]/[0.28] border border-[#FB7185]/20"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* 蓝红双轨实时信号波（灵感：Dashcube 右下双色流光曲线！） */}
            <div className="rounded-[18px] bg-white/[0.04] border border-white/[0.08] px-3.5 pt-2.5 pb-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-white/55">
                <span>高价值信号密度 vs 情绪吃瓜波动</span>
                <span className="font-mono text-[#60A5FA]">SNR +{(filteredHotPct * 0.14).toFixed(1)}dB</span>
              </div>
              <svg viewBox="0 0 300 54" className="w-full h-[50px] overflow-visible">
                <defs>
                  <linearGradient id="sigBlue" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#3B82F6" />
                    <stop offset="100%" stopColor="#34D399" />
                  </linearGradient>
                  <linearGradient id="sigRose" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#F43F5E" />
                    <stop offset="100%" stopColor="#FB7185" />
                  </linearGradient>
                  <filter id="waveGlow">
                    <feGaussianBlur stdDeviation="2.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                {/* 吃瓜噪音波（赤红） */}
                <motion.path
                  d="M 4 38 C 34 12, 62 44, 96 24 C 128 6, 158 46, 194 28 C 226 14, 260 40, 296 34"
                  fill="none"
                  stroke="url(#sigRose)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.72"
                  filter="url(#waveGlow)"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />
                {/* 筛选后干货信号波（电光蓝→翡翠绿） */}
                <motion.path
                  d="M 4 44 C 40 36, 70 28, 108 32 C 146 36, 174 14, 212 18 C 248 22, 272 10, 296 8"
                  fill="none"
                  stroke="url(#sigBlue)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  filter="url(#waveGlow)"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
                />
                <circle cx="296" cy="8" r="3.5" fill="#34D399" filter="url(#waveGlow)" />
              </svg>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
