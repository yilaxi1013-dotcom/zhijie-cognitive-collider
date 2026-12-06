"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { NumberTicker, PixelLedSwitch } from "./MotionPrimitives";
import { useAppTheme } from "./ThemeContext";

export interface GeoDigestInputItem {
  id: string;
  title: string;
  summary: string;
  sourceName?: string;
  category?: string;
  url?: string;
}

export interface ColliderGlobeProps {
  mode: "globe" | "filter";
  onModeChange: (mode: "globe" | "filter") => void;
  preferredChannel?: "all" | "opc" | "zhihu" | "growth";
  // 全球知识日报真实数据流
  briefings?: GeoDigestInputItem[];
  hotItems?: GeoDigestInputItem[];
  onCollideTopic?: (topic: string, excerpt?: string, url?: string) => void;
  onToast?: (msg: string) => void;
  // 观点分歧基础指标
  topicTitle?: string;
  consensusPct: number;
  contrarianPct: number;
  blindspotTag?: string;
  insightQuote?: string;
  evidenceGrade?: "A" | "B" | "C" | "D";
  onOpenCollision?: () => void;
  // 热榜去水模式数据
  filteredHotPct: number;
  hotNoiseCount: number;
  totalHotFetched: number;
  hotSignalCount: number;
}

interface GeoCitySpec {
  city: string;
  country: string;
  lat: number;
  lon: number;
}

interface GeoDigestEntry {
  id: string;
  emoji: string;
  channel: "opc" | "zhihu" | "growth";
  title: string;
  summary: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  sourceTag: string;
  url?: string;
}

const CITY_GEO_RULES: Array<{ pattern: RegExp; geo: GeoCitySpec; emoji: string }> = [
  {
    pattern: /千问|Qwen|阿里|通义|阿里云|杭州|DeepSeek|宇树/i,
    geo: { city: "杭州", country: "中国", lat: 30.27, lon: 120.15 },
    emoji: "🧩",
  },
  {
    pattern: /腾讯|华为|大湾区|深圳|香港|比亚迪|大疆/i,
    geo: { city: "深圳", country: "中国", lat: 22.54, lon: 114.06 },
    emoji: "⚡",
  },
  {
    pattern: /自然资源|发改委|广电|教育部|研招|北京|字节|百度|智谱|Kimi|知乎|两部门|政策/i,
    geo: { city: "北京", country: "中国", lat: 39.9, lon: 116.4 },
    emoji: "🌐",
  },
  {
    pattern: /上海|MiniMax|阶跃|商汤|浦东/i,
    geo: { city: "上海", country: "中国", lat: 31.23, lon: 121.47 },
    emoji: "🏙️",
  },
  {
    pattern: /Mistral|Crashtral|法国|巴黎|DELF|法语/i,
    geo: { city: "巴黎", country: "法国", lat: 48.86, lon: 2.35 },
    emoji: "🚗",
  },
  {
    pattern: /Black Forest|FLUX|德国|慕尼黑|柏林/i,
    geo: { city: "慕尼黑", country: "德国", lat: 48.14, lon: 11.58 },
    emoji: "🎨",
  },
  {
    pattern: /剑桥|雅思|IELTS|伦敦|BBC|DeepMind|英国/i,
    geo: { city: "伦敦", country: "英国", lat: 51.51, lon: -0.13 },
    emoji: "🎓",
  },
  {
    pattern: /Anthropic|纳斯达克|华尔街|纽约|美股|ETS/i,
    geo: { city: "纽约", country: "美国", lat: 40.71, lon: -74.01 },
    emoji: "📈",
  },
  {
    pattern: /Baseten|OpenAI|英伟达|NVIDIA|硅谷|旧金山|GitHub|Hacker News|Google|Meta|YouTube/i,
    geo: { city: "旧金山", country: "美国", lat: 37.77, lon: -122.42 },
    emoji: "💰",
  },
  {
    pattern: /东京|日本|索尼|任天堂/i,
    geo: { city: "东京", country: "日本", lat: 35.68, lon: 139.69 },
    emoji: "🗾",
  },
  {
    pattern: /新加坡|东南亚|跨境/i,
    geo: { city: "新加坡", country: "新加坡", lat: 1.35, lon: 103.82 },
    emoji: "🧭",
  },
];

// 精选全球每日知识标杆条目（OPC / AI / 产业一线），与实时知乎热榜/个人简报融合
const CURATED_OPC_DIGEST: GeoDigestEntry[] = [
  {
    id: "opc-qwen",
    emoji: "🧩",
    channel: "opc",
    title: "千问开放 Qwen4-35B-A3B 权重",
    summary: "350 亿总参、38 亿激活，Apache 2.0 协议，原生图文视频输入、百万上下文，附 GGUF 量化版。",
    city: "杭州",
    country: "中国",
    lat: 30.27,
    lon: 120.15,
    sourceTag: "AI 开源",
  },
  {
    id: "opc-baseten",
    emoji: "💰",
    channel: "opc",
    title: "推理 Infra 公司 Baseten 完成 30 亿美元 G 轮",
    summary: "投后估值 300 亿美元，Sands 与 Altimeter 领投，英伟达、CapitalG 参投；年化营收翻三倍。",
    city: "旧金山",
    country: "美国",
    lat: 37.77,
    lon: -122.42,
    sourceTag: "海外融资",
  },
  {
    id: "opc-mistral",
    emoji: "🚗",
    channel: "opc",
    title: "Mistral 发布首个物理基础模型 Crashtral",
    summary: "面向整车碰撞仿真，秒级预测结构形变，泛化到新车型可省近半模拟次数；计划明年 1 月开源。",
    city: "巴黎",
    country: "法国",
    lat: 48.86,
    lon: 2.35,
    sourceTag: "欧洲前沿",
  },
  {
    id: "opc-anthropic",
    emoji: "📈",
    channel: "opc",
    title: "Anthropic 将纳入纳斯达克 100 指数",
    summary: "按快速纳入机制生效，标志 AI 头部基础模型正式进入全球主流科技权重股行列。",
    city: "纽约",
    country: "美国",
    lat: 40.71,
    lon: -74.01,
    sourceTag: "资本市场",
  },
  {
    id: "opc-policy",
    emoji: "🌐",
    channel: "opc",
    title: "两部门印发「AI + 自然资源」实施意见",
    summary: "自然资源部、发改委布局「5+8+1」应用体系，2028 年建成重点数据集、大模型与智能体。",
    city: "北京",
    country: "中国",
    lat: 39.9,
    lon: 116.4,
    sourceTag: "国内政策",
  },
  {
    id: "opc-flux",
    emoji: "🎨",
    channel: "opc",
    title: "Black Forest Labs 发布 FLUX 3.1 Image",
    summary: "支持蒙版局部编辑：框选区域再描述修改，区域外像素保持不变，支持 4K 输出。",
    city: "慕尼黑",
    country: "德国",
    lat: 48.14,
    lon: 11.58,
    sourceTag: "视觉生成",
  },
];

function inferGeo(text: string, fallbackIdx: number): { geo: GeoCitySpec; emoji: string } {
  for (const rule of CITY_GEO_RULES) {
    if (rule.pattern.test(text)) {
      return { geo: rule.geo, emoji: rule.emoji };
    }
  }
  const defaults: Array<{ geo: GeoCitySpec; emoji: string }> = [
    { geo: { city: "北京", country: "中国", lat: 39.9, lon: 116.4 }, emoji: "🔥" },
    { geo: { city: "深圳", country: "中国", lat: 22.54, lon: 114.06 }, emoji: "⚡" },
    { geo: { city: "上海", country: "中国", lat: 31.23, lon: 121.47 }, emoji: "💡" },
    { geo: { city: "旧金山", country: "美国", lat: 37.77, lon: -122.42 }, emoji: "🌍" },
  ];
  return defaults[fallbackIdx % defaults.length];
}

/**
 * 确定性大陆点云（涵盖欧亚、东亚、北美、欧洲、澳洲核心轮廓）
 */
function buildEarthPointCloud(): Array<{ x: number; y: number; z: number; bright: boolean; size: number }> {
  const pts: Array<{ x: number; y: number; z: number; bright: boolean; size: number }> = [];
  const regions: Array<[number, number, number, number, number]> = [
    [18, 45, 96, 128, 0.92],
    [30, 44, 126, 144, 0.78],
    [6, 30, 68, 106, 0.84],
    [-8, 10, 96, 134, 0.52],
    [36, 62, -10, 38, 0.88],
    [44, 68, 34, 136, 0.62],
    [14, 37, -14, 60, 0.66],
    [-34, 14, 10, 44, 0.6],
    [24, 58, -126, -68, 0.86],
    [-46, 12, -80, -35, 0.62],
    [-38, -12, 114, 154, 0.68],
  ];

  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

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

  const hubs: Array<[number, number, number]> = [
    [39.9, 116.4, 24],
    [30.3, 120.2, 22],
    [22.5, 114.1, 22],
    [35.7, 139.7, 20],
    [1.3, 103.8, 16],
    [28.6, 77.2, 18],
    [51.5, -0.1, 22],
    [48.8, 2.3, 22],
    [48.1, 11.6, 18],
    [37.7, -122.4, 24],
    [40.7, -74.0, 24],
  ];
  for (const [hLat, hLon, count] of hubs) {
    for (let k = 0; k < count; k++) {
      const lat = hLat + (rand() - 0.5) * 6.0;
      const lon = hLon + (rand() - 0.5) * 7.8;
      const phi = ((90 - lat) * Math.PI) / 180;
      const theta = ((lon + 180) * Math.PI) / 180;
      pts.push({
        x: -Math.sin(phi) * Math.cos(theta),
        y: Math.cos(phi),
        z: Math.sin(phi) * Math.sin(theta),
        bright: true,
        size: 0.9 + rand() * 0.78,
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
 * 60fps 2x Retina 全球地理知识地球仪（点哪条知识，地球精准飞转到发布/发生城市，点亮脉冲坐标与跨洲弧线！）
 */
function InteractiveGeoGlobeCanvas({
  entries,
  activeEntryId,
  zoom,
  resetSignal,
  restrainedNight,
}: {
  entries: GeoDigestEntry[];
  activeEntryId: string;
  zoom: number;
  resetSignal: number;
  restrainedNight: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const earthPoints = useMemo(() => buildEarthPointCloud(), []);

  const activeEntry = entries.find((e) => e.id === activeEntryId) ?? entries[0];

  const calcAnchorFor = (lat: number, lon: number) => {
    // 精准数学公式：rotY = -(lon + 90)° 让经度 lon 居球体正中央！
    const y = -((lon + 90) * Math.PI) / 180;
    const x = Math.max(-0.45, Math.min(0.62, (lat * Math.PI) / 180 * 0.78));
    return { y, x };
  };

  const initialAnchor = calcAnchorFor(activeEntry?.lat ?? 30.27, activeEntry?.lon ?? 120.15);
  const rotYRef = useRef(initialAnchor.y);
  const rotXRef = useRef(initialAnchor.x);
  const anchorRotRef = useRef(initialAnchor);
  const manualFreeRef = useRef(false);
  const velYRef = useRef(0);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  useEffect(() => {
    if (!activeEntry) return;
    manualFreeRef.current = false;
    velYRef.current = 0;
    const target = calcAnchorFor(activeEntry.lat, activeEntry.lon);
    // 选择最短旋转弧度，避免地球多转半圈
    let diff = target.y - rotYRef.current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    anchorRotRef.current = { y: rotYRef.current + diff, x: target.x };
  }, [activeEntry?.id, activeEntry?.lat, activeEntry?.lon, resetSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let time = 0;

    // 柔和黑夜配色 vs 白天鲜活高能配色
    const activeArcColor = restrainedNight ? "#9BB2CE" : "#60A5FA";
    const activeArcGlow = restrainedNight ? "rgba(155, 178, 206, 0.55)" : "rgba(59, 130, 246, 0.9)";
    const activeBeaconColor = restrainedNight ? "#C7B299" : "#FB7185";
    const secondaryBeaconColor = restrainedNight ? "#83A89A" : "#34D399";
    const cityStarColor = restrainedNight ? "226, 224, 212" : "254, 240, 138";
    const landDotColor = restrainedNight ? "172, 184, 202" : "186, 210, 245";

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth || 330;
      const height = canvas.clientHeight || 208;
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
          if (Math.abs(velYRef.current) < 0.0006) velYRef.current = 0.0006;
        } else {
          const desiredY = anchorRotRef.current.y + Math.sin(time * 0.34) * 0.12;
          const desiredX = anchorRotRef.current.x + Math.cos(time * 0.24) * 0.03;
          rotYRef.current += (desiredY - rotYRef.current) * 0.085;
          rotXRef.current += (desiredX - rotXRef.current) * 0.085;
        }
      }

      const cx = width / 2;
      const cy = height / 2 + 2;
      const radius = Math.min(width, height) * 0.44 * zoomRef.current;

      // 1. 球体大气辉光
      const outerHalo = ctx.createRadialGradient(cx, cy, radius * 0.74, cx, cy, radius * 1.26);
      outerHalo.addColorStop(
        0,
        restrainedNight ? "rgba(148, 163, 184, 0.14)" : "rgba(59, 130, 246, 0.26)"
      );
      outerHalo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.26, 0, Math.PI * 2);
      ctx.fill();

      // 2. 暗黑球体本底
      const sphereGrad = ctx.createRadialGradient(
        cx - radius * 0.28,
        cy - radius * 0.32,
        radius * 0.08,
        cx,
        cy,
        radius
      );
      sphereGrad.addColorStop(0, restrainedNight ? "#222631" : "#28334E");
      sphereGrad.addColorStop(0.58, restrainedNight ? "#12151C" : "#141A2C");
      sphereGrad.addColorStop(1, "#080A0F");
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = restrainedNight
        ? "rgba(203, 213, 225, 0.16)"
        : "rgba(147, 197, 253, 0.28)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // 3. 经纬线与陆地星光点云
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      ctx.strokeStyle = "rgba(148, 163, 184, 0.06)";
      ctx.lineWidth = 0.7;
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

      for (let i = 0; i < earthPoints.length; i++) {
        const pt = earthPoints[i];
        const r = rotatePoint(pt, rotYRef.current, rotXRef.current);
        if (r.z < -0.12) continue;
        const px = cx + r.x * radius;
        const py = cy - r.y * radius;
        const depth = Math.max(0, (r.z + 0.12) / 1.12);

        if (pt.bright) {
          const twinkle = 0.8 + 0.2 * Math.sin(time * 2.2 + i);
          ctx.fillStyle = `rgba(${cityStarColor}, ${(0.46 + depth * 0.48) * twinkle})`;
          ctx.beginPath();
          ctx.arc(px, py, pt.size * (0.74 + depth * 0.54), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(${landDotColor}, ${0.2 + depth * 0.38})`;
          ctx.beginPath();
          ctx.arc(px, py, pt.size * (0.68 + depth * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 4. 从当前选中知识城市向其他情报节点连出高空弧线
      const focusItem = entries.find((e) => e.id === activeEntryId) ?? entries[0];
      if (focusItem) {
        const peers = entries.filter((e) => e.id !== focusItem.id).slice(0, 3);
        const vFrom = latLonToVec3(focusItem.lat, focusItem.lon);
        peers.forEach((peer, pIdx) => {
          const vTo = latLonToVec3(peer.lat, peer.lon);
          const steps = 32;
          const projected: Array<{ x: number; y: number; z: number }> = [];
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const ix = vFrom.x * (1 - t) + vTo.x * t;
            const iy = vFrom.y * (1 - t) + vTo.y * t;
            const iz = vFrom.z * (1 - t) + vTo.z * t;
            const len = Math.hypot(ix, iy, iz) || 1;
            const lift = 1 + Math.sin(t * Math.PI) * 0.3;
            const r = rotatePoint(
              { x: (ix / len) * lift, y: (iy / len) * lift, z: (iz / len) * lift },
              rotYRef.current,
              rotXRef.current
            );
            projected.push({ x: cx + r.x * radius, y: cy - r.y * radius, z: r.z });
          }

          ctx.save();
          ctx.lineCap = "round";
          ctx.shadowColor = activeArcGlow;
          ctx.shadowBlur = restrainedNight ? 8 : 14;
          ctx.strokeStyle = pIdx === 0 ? activeBeaconColor : activeArcColor;
          ctx.lineWidth = pIdx === 0 ? 1.9 : 1.35;
          ctx.globalAlpha = pIdx === 0 ? 0.92 : 0.6;
          ctx.beginPath();
          let down = false;
          for (const p of projected) {
            if (p.z > -0.15) {
              if (!down) {
                ctx.moveTo(p.x, p.y);
                down = true;
              } else {
                ctx.lineTo(p.x, p.y);
              }
            } else {
              down = false;
            }
          }
          ctx.stroke();

          const pulseT = (time * 0.4 + pIdx * 0.31) % 1;
          const pt = projected[Math.min(steps - 1, Math.floor(pulseT * steps))];
          if (pt && pt.z > -0.05) {
            ctx.fillStyle = "#FFFFFF";
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });
      }

      // 5. 标注所有可见知识发生地坐标点（当前选中城市高亮声呐脉冲！）
      const uniqueCities = new Map<string, { entry: GeoDigestEntry; isFocused: boolean }>();
      entries.forEach((e) => {
        const prev = uniqueCities.get(e.city);
        const isFocused = e.id === activeEntryId;
        if (!prev || isFocused) uniqueCities.set(e.city, { entry: e, isFocused });
      });

      let idx = 0;
      uniqueCities.forEach(({ entry, isFocused }) => {
        idx++;
        const r = rotatePoint(latLonToVec3(entry.lat, entry.lon), rotYRef.current, rotXRef.current);
        if (r.z < 0.06) return;

        const px = cx + r.x * radius;
        const py = cy - r.y * radius;
        const alpha = Math.min(1, (r.z - 0.06) / 0.4);
        const ripple = (time * 0.85 + idx * 0.23) % 1;
        const dotColor = isFocused ? activeBeaconColor : secondaryBeaconColor;

        ctx.save();
        ctx.globalAlpha = alpha * (1 - ripple) * (isFocused ? 0.85 : 0.5);
        ctx.strokeStyle = dotColor;
        ctx.lineWidth = isFocused ? 1.4 : 1;
        ctx.beginPath();
        ctx.arc(px, py, (isFocused ? 5 : 3.5) + ripple * (isFocused ? 18 : 11), 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(px, py, isFocused ? 4 : 2.6, 0, Math.PI * 2);
        ctx.fill();

        if (isFocused || r.z > 0.35) {
          const label = `${entry.emoji} ${entry.city}`;
          ctx.font = isFocused ? "600 10px sans-serif" : "500 9px sans-serif";
          const tw = ctx.measureText(label).width;
          const bw = tw + 12;
          const bh = 17;
          const bx = px - bw / 2;
          const by = py - 24;
          ctx.fillStyle = isFocused ? "rgba(12, 14, 20, 0.9)" : "rgba(12, 14, 20, 0.68)";
          ctx.strokeStyle = isFocused ? dotColor : "rgba(255,255,255,0.18)";
          ctx.lineWidth = isFocused ? 1.1 : 0.7;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 8.5);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#FFFFFF";
          ctx.textAlign = "center";
          ctx.fillText(label, px, by + 11.8);
        }
        ctx.restore();
      });

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [earthPoints, entries, activeEntryId, restrainedNight]);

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
        rotXRef.current = Math.max(-0.82, Math.min(0.82, rotXRef.current + dy * 0.007));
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
      className="w-full h-[204px] cursor-grab active:cursor-grabbing touch-none select-none block"
      aria-label="3D 全球地理知识日报地球仪"
    />
  );
}

const CHANNEL_STORAGE_KEY = "zhijie_globe_channel_v1";

/**
 * 旗舰「全球地理知识日报 × 热榜去水」双模光学仪
 * - 模式 1（全球日报）：可定制频道 + 每日干货地理标点（点哪条，3D 地球直飞发布/发生城市！）+ 一键复制 OPC 格式日报 + 一键对撞拆解
 * - 模式 2（热榜去水）：黑夜低饱和哑光 / 白天鲜活薄荷绿总览 + 4 列建筑斜纹交互柱图
 */
export function CognitiveColliderGlobe({
  mode,
  onModeChange,
  preferredChannel,
  briefings = [],
  hotItems = [],
  onCollideTopic,
  onToast,
  filteredHotPct,
  hotNoiseCount,
  totalHotFetched,
  hotSignalCount,
}: ColliderGlobeProps) {
  const { isDark } = useAppTheme();
  const [zoom, setZoom] = useState(1);
  const [resetTick, setResetTick] = useState(0);
  const [channel, setChannel] = useState<"all" | "opc" | "zhihu" | "growth">("opc");
  const [customKeyword, setCustomKeyword] = useState("");
  const [showCustomize, setShowCustomize] = useState(false);
  const [expandDigestList, setExpandDigestList] = useState(false);
  const [copiedDigest, setCopiedDigest] = useState(false);
  const [activeBarIdx, setActiveBarIdx] = useState<number>(1);

  useEffect(() => {
    if (preferredChannel) {
      setChannel(preferredChannel);
      return;
    }
    try {
      const saved = window.localStorage.getItem(CHANNEL_STORAGE_KEY);
      if (saved === "all" || saved === "opc" || saved === "zhihu" || saved === "growth") {
        setChannel(saved);
      }
    } catch {
      // ignore
    }
  }, [preferredChannel]);

  const handleSelectChannel = (next: "all" | "opc" | "zhihu" | "growth") => {
    setChannel(next);
    try {
      window.localStorage.setItem(CHANNEL_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  // 将真实知乎热榜、个人情报简报与精选 OPC/AI 全球知识融合成带经纬度坐标的地理知识流
  const allEntries = useMemo<GeoDigestEntry[]>(() => {
    const zhihuEntries: GeoDigestEntry[] = hotItems.slice(0, 4).map((item, i) => {
      const { geo, emoji } = inferGeo(`${item.title} ${item.summary}`, i);
      return {
        id: `zh-${item.id}`,
        emoji,
        channel: "zhihu",
        title: item.title,
        summary: item.summary || "知乎实时高赞热议，点击右侧按钮拉起三方专家圆桌查证拆坑。",
        city: geo.city,
        country: geo.country,
        lat: geo.lat,
        lon: geo.lon,
        sourceTag: "知乎热榜",
        url: item.url,
      };
    });

    const growthEntries: GeoDigestEntry[] = briefings.slice(0, 4).map((b, i) => {
      const { geo, emoji } = inferGeo(`${b.title} ${b.summary} ${b.sourceName || ""}`, i + 2);
      return {
        id: `br-${b.id}`,
        emoji,
        channel: "growth",
        title: b.title,
        summary: b.summary,
        city: geo.city,
        country: geo.country,
        lat: geo.lat,
        lon: geo.lon,
        sourceTag: b.sourceName || "专属追踪",
        url: b.url,
      };
    });

    return [...CURATED_OPC_DIGEST, ...zhihuEntries, ...growthEntries];
  }, [briefings, hotItems]);

  const visibleEntries = useMemo(() => {
    let list =
      channel === "all"
        ? allEntries
        : allEntries.filter((e) => e.channel === channel);
    const kw = customKeyword.trim().toLowerCase();
    if (kw) {
      const matched = allEntries.filter((e) =>
        `${e.title} ${e.summary} ${e.city} ${e.sourceTag}`.toLowerCase().includes(kw)
      );
      if (matched.length > 0) list = matched;
    }
    return list.length > 0 ? list : CURATED_OPC_DIGEST;
  }, [allEntries, channel, customKeyword]);

  const [activeEntryId, setActiveEntryId] = useState<string>(CURATED_OPC_DIGEST[0].id);

  useEffect(() => {
    if (!visibleEntries.some((e) => e.id === activeEntryId)) {
      setActiveEntryId(visibleEntries[0]?.id ?? "");
    }
  }, [visibleEntries, activeEntryId]);

  const activeEntry =
    visibleEntries.find((e) => e.id === activeEntryId) ?? visibleEntries[0];

  const todayMmDd = useMemo(() => {
    const d = new Date();
    return `${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const handleCopyDailyDigest = async () => {
    const header = `📮 知界日报・${todayMmDd}`;
    const body = visibleEntries
      .slice(0, 6)
      .map((e) => `${e.emoji} ${e.title}（📍${e.city}）\n${e.summary}`)
      .join("\n");
    const tags = "#知界日报 #OPC #超级个体 #AI动态 #全球视野";
    const full = `${header}\n${body}\n${tags}`;
    try {
      await navigator.clipboard.writeText(full);
      setCopiedDigest(true);
      onToast?.("已复制今日地理知识日报！");
      setTimeout(() => setCopiedDigest(false), 2000);
    } catch {
      onToast?.("复制失败，请手动展开选中");
    }
  };

  // 4 根建筑斜纹交互柱（绑定实时热榜去水数据）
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
      className={`relative rounded-[28px] overflow-hidden transition-colors ${
        isDark
          ? "bg-[#0D0F15] text-white border border-white/[0.08] shadow-[0_20px_42px_-18px_rgba(0,0,0,0.72)]"
          : "bg-white text-[#0E1016] border border-black/[0.07] shadow-[0_18px_40px_-16px_rgba(15,23,42,0.14)]"
      }`}
    >
      {/* 像素 LED 硬件物理拨动开关 */}
      <div className="relative z-10 px-3.5 pt-3.5 pb-2">
        <PixelLedSwitch
          isRight={mode === "filter"}
          onToggle={(right) => onModeChange(right ? "filter" : "globe")}
          leftLabel="全球日报"
          rightLabel="热榜去水"
          leftGlyph="globe"
          rightGlyph="filter"
        />
      </div>

      <AnimatePresence mode="wait">
        {mode === "globe" ? (
          <motion.div
            key="globe-view"
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="px-3.5 pb-4 space-y-2.5"
          >
            {/* 频道定制条（用户可自选想看的每日全球知识主题） */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: "opc" as const, label: "AI·OPC" },
                    { id: "zhihu" as const, label: "知乎热榜" },
                    { id: "growth" as const, label: "专属追踪" },
                    { id: "all" as const, label: "全部" },
                  ] as const
                ).map((ch) => {
                  const selected = channel === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => handleSelectChannel(ch.id)}
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[10.5px] font-medium transition tactile-press ${
                        selected
                          ? isDark
                            ? "bg-[#E4E7EE] text-[#090B10] font-semibold"
                            : "bg-[#0E1016] text-white font-semibold"
                          : isDark
                          ? "bg-white/[0.06] text-white/55 hover:text-white"
                          : "bg-[#F1F3F7] text-[#5A6170] hover:text-[#0E1016]"
                      }`}
                    >
                      {ch.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowCustomize((v) => !v)}
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition tactile-press ${
                  showCustomize || customKeyword
                    ? isDark
                      ? "bg-[#E4E7EE] text-[#090B10]"
                      : "bg-[#2563EB] text-white"
                    : isDark
                    ? "bg-white/[0.06] text-white/60 hover:text-white"
                    : "bg-[#F1F3F7] text-[#5A6170] hover:text-[#0E1016]"
                }`}
                title="定制关键词筛选"
                aria-label="定制关键词筛选"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>

            {showCustomize && (
              <div className="flex items-center gap-1.5 app-sheet">
                <input
                  value={customKeyword}
                  onChange={(e) => setCustomKeyword(e.target.value)}
                  placeholder="输入想筛选的关键词或城市（如：杭州 / 巴黎 / 开源）..."
                  className={`flex-1 rounded-full px-3 py-1.5 text-[11px] focus:outline-none border ${
                    isDark
                      ? "bg-white/[0.06] border-white/10 text-white placeholder:text-white/35"
                      : "bg-[#F5F6FA] border-black/[0.08] text-[#0E1016] placeholder:text-[#8C93A3]"
                  }`}
                />
                {customKeyword && (
                  <button
                    type="button"
                    onClick={() => setCustomKeyword("")}
                    className={`px-2.5 py-1.5 rounded-full text-[10.5px] font-medium ${
                      isDark ? "bg-white/10 text-white/75" : "bg-[#EAECEF] text-[#0E1016]"
                    }`}
                  >
                    清空
                  </button>
                )}
              </div>
            )}

            {/* 嵌装 3D 光学地球舱（白天模式像嵌入白瓷机身内的深邃徕卡光学镜窗！） */}
            <div className="relative rounded-[22px] bg-[#090B10] overflow-hidden border border-white/[0.08] keep-dark">
              <div className="pointer-events-none absolute top-2.5 left-3 z-20 flex items-center gap-1.5">
                <span className="px-2.5 py-0.5 rounded-full bg-[#0D1018]/90 border border-white/15 text-[10px] font-mono font-medium text-white shadow-sm inline-flex items-center gap-1">
                  <MapPin className="w-2.5 h-2.5 text-[#93C5FD]" />
                  <span>
                    {activeEntry?.city} · {activeEntry?.country}
                  </span>
                </span>
              </div>

              <div className="absolute top-2.5 right-2.5 z-20 flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.22, Number((z + 0.1).toFixed(2))))}
                  className="w-6 h-6 rounded-full bg-[#0D1018]/85 hover:bg-[#1B2030] border border-white/15 flex items-center justify-center text-white/90 tactile-press"
                  aria-label="放大"
                >
                  <Plus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.84, Number((z - 0.1).toFixed(2))))}
                  className="w-6 h-6 rounded-full bg-[#0D1018]/85 hover:bg-[#1B2030] border border-white/15 flex items-center justify-center text-white/90 tactile-press"
                  aria-label="缩小"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setResetTick((t) => t + 1);
                  }}
                  className="w-6 h-6 rounded-full bg-[#0D1018]/85 hover:bg-[#1B2030] border border-white/15 flex items-center justify-center text-white/90 tactile-press"
                  aria-label="归位"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                </button>
              </div>

              <InteractiveGeoGlobeCanvas
                entries={visibleEntries}
                activeEntryId={activeEntry?.id ?? ""}
                zoom={zoom}
                resetSignal={resetTick}
                restrainedNight={isDark}
              />
            </div>

            {/* 城市地理坐标快选带（点击城市即驱动 3D 地球平滑飞向该地点！） */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {visibleEntries.slice(0, 6).map((item) => {
                const selected = item.id === activeEntry?.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveEntryId(item.id)}
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[10.5px] font-medium inline-flex items-center gap-1 transition tactile-press border ${
                      selected
                        ? isDark
                          ? "bg-white/[0.14] border-white/30 text-white font-semibold"
                          : "bg-[#0E1016] border-[#0E1016] text-white font-semibold shadow-sm"
                        : isDark
                        ? "bg-white/[0.04] border-white/[0.07] text-white/60 hover:text-white"
                        : "bg-[#F4F5F9] border-black/[0.06] text-[#525866] hover:text-[#0E1016]"
                    }`}
                  >
                    <span>{item.emoji}</span>
                    <span>{item.city}</span>
                  </button>
                );
              })}
            </div>

            {/* 当前聚焦的地理知识卡片 */}
            {activeEntry && (
              <div
                className={`rounded-[18px] p-3 border space-y-2 transition-colors ${
                  isDark
                    ? "bg-white/[0.04] border-white/[0.08]"
                    : "bg-[#F6F7FB] border-black/[0.06]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-semibold ${
                          isDark
                            ? "bg-white/10 text-white/80"
                            : "bg-[#2563EB]/10 text-[#2563EB]"
                        }`}
                      >
                        📍 {activeEntry.city} · {activeEntry.sourceTag}
                      </span>
                    </div>
                    <div
                      className={`text-[12.5px] font-bold leading-snug ${
                        isDark ? "text-white" : "text-[#0E1016]"
                      }`}
                    >
                      {activeEntry.emoji} {activeEntry.title}
                    </div>
                    <p
                      className={`text-[11px] leading-[1.55] ${
                        isDark ? "text-white/65" : "text-[#525866]"
                      }`}
                    >
                      {activeEntry.summary}
                    </p>
                  </div>

                  {onCollideTopic && (
                    <button
                      type="button"
                      onClick={() =>
                        onCollideTopic(activeEntry.title, activeEntry.summary, activeEntry.url)
                      }
                      title="针对该动态启动三方对撞"
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 tactile-press ${
                        isDark
                          ? "bg-[#E4E7EE] text-[#090B10]"
                          : "bg-[#0E1016] text-white"
                      }`}
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* 📮 每日知识日报总览折叠条（支持一键展开全部 + 一键复制 OPC 日报格式！） */}
                <div
                  className={`pt-2 border-t flex items-center justify-between gap-2 ${
                    isDark ? "border-white/[0.08]" : "border-black/[0.06]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandDigestList((v) => !v)}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold transition ${
                      isDark ? "text-white/80 hover:text-white" : "text-[#0E1016]"
                    }`}
                  >
                    <span>
                      📮 知界日报・{todayMmDd}（{visibleEntries.slice(0, 6).length} 条）
                    </span>
                    {expandDigestList ? (
                      <ChevronUp className="w-3.5 h-3.5 opacity-65" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 opacity-65" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyDailyDigest()}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium transition tactile-press ${
                      isDark
                        ? "bg-white/[0.08] text-white/80 hover:bg-white/15"
                        : "bg-white border border-black/[0.08] text-[#0E1016] hover:bg-[#0E1016] hover:text-white"
                    }`}
                  >
                    {copiedDigest ? (
                      <>
                        <Check className="w-3 h-3" /> 已复制
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> 复制日报
                      </>
                    )}
                  </button>
                </div>

                {expandDigestList && (
                  <div
                    className={`pt-1 divide-y app-sheet ${
                      isDark ? "divide-white/[0.06]" : "divide-black/[0.06]"
                    }`}
                  >
                    {visibleEntries.slice(0, 6).map((item) => {
                      const isCur = item.id === activeEntry.id;
                      return (
                        <div
                          key={item.id}
                          onClick={() => setActiveEntryId(item.id)}
                          className={`py-2 cursor-pointer flex items-start justify-between gap-2 rounded-lg px-1.5 transition ${
                            isCur
                              ? isDark
                                ? "bg-white/[0.06]"
                                : "bg-white"
                              : ""
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div
                              className={`text-[11.5px] font-semibold leading-snug ${
                                isDark ? "text-white" : "text-[#0E1016]"
                              }`}
                            >
                              {item.emoji} {item.title}
                            </div>
                            <p
                              className={`text-[10.5px] leading-[1.5] line-clamp-2 ${
                                isDark ? "text-white/55" : "text-[#5A6170]"
                              }`}
                            >
                              {item.summary}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 px-1.5 py-0.5 rounded font-mono text-[9.5px] ${
                              isDark
                                ? "bg-white/[0.08] text-white/70"
                                : "bg-[#EAECEF] text-[#0E1016]"
                            }`}
                          >
                            {item.city}
                          </span>
                        </div>
                      );
                    })}
                    <div
                      className={`pt-2 text-[9.5px] font-mono ${
                        isDark ? "text-white/40" : "text-[#8C93A3]"
                      }`}
                    >
                      #OPC #一人公司 #超级个体 #AI日报 #全球坐标
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="filter-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 px-4 pt-2 pb-4 space-y-3.5"
          >
            {/* 净水总览卡：黑夜克制哑光钛灰，白天鲜活薄荷绿！ */}
            <div
              className={`rounded-[22px] p-4 space-y-3 transition-colors ${
                isDark
                  ? "bg-gradient-to-br from-[#1A1F24] to-[#12161B] text-[#EDF0F5] border border-white/[0.09]"
                  : "bg-gradient-to-br from-[#7CEFB7] via-[#5BD99E] to-[#3AC286] text-[#06070A] shadow-[0_14px_28px_-12px_rgba(58,194,134,0.45)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold tracking-tight opacity-75">热榜净水总览</span>
                <span
                  className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                    isDark ? "bg-white/[0.08] text-white/80" : "bg-black/10 text-[#06070A]"
                  }`}
                >
                  {hotNoiseCount}/{totalHotFetched} 过滤
                </span>
              </div>
              <div className="flex items-end justify-between gap-3">
                <div className="flex items-baseline gap-1">
                  <NumberTicker
                    value={filteredHotPct}
                    className="font-mono text-[42px] font-bold leading-none tracking-[-0.04em]"
                  />
                  <span className="font-mono text-[16px] font-bold">%</span>
                </div>
                <div className="flex-1 max-w-[146px] space-y-1.5 pb-1">
                  <div className="flex justify-between font-mono text-[10px] font-bold">
                    <span>干货 {hotSignalCount}条</span>
                    <span>+{Math.round(filteredHotPct * 0.14)}dB</span>
                  </div>
                  <div
                    className={`h-2 rounded-full overflow-hidden ${
                      isDark ? "bg-white/10" : "bg-black/15"
                    }`}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(12, filteredHotPct)}%` }}
                      transition={{ type: "spring", stiffness: 260, damping: 26 }}
                      className={`h-full rounded-full ${isDark ? "bg-[#8EB3A4]" : "bg-[#06070A]"}`}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 4 列建筑斜纹交互柱图 */}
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
                            ? isDark
                              ? "bg-[#E4E7EE] text-[#090B10]"
                              : "bg-[#34D399] text-[#06070A]"
                            : isDark
                            ? "text-white/45 group-hover:text-white"
                            : "text-[#8C93A3] group-hover:text-[#0E1016]"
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
                              ? isDark
                                ? "hatch-mint border-[#8EB3A4]/50"
                                : "hatch-mint border-[#34D399]"
                              : isDark
                              ? "hatch-dark border-white/[0.07] group-hover:border-white/20"
                              : "hatch-dark border-black/[0.06] group-hover:border-black/20"
                          }`}
                        />
                      </div>
                      <span
                        className={`text-[10px] truncate transition ${
                          active
                            ? isDark
                              ? "text-white font-semibold"
                              : "text-[#0E1016] font-semibold"
                            : isDark
                            ? "text-white/45"
                            : "text-[#8C93A3]"
                        }`}
                      >
                        {bar.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                className={`rounded-[14px] border px-3 py-2 text-[11px] leading-relaxed ${
                  isDark
                    ? "bg-white/[0.04] border-white/[0.08] text-white/70"
                    : "bg-[#F5F6FA] border-black/[0.06] text-[#525866]"
                }`}
              >
                {filterBars[activeBarIdx]?.desc}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
