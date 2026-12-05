import type { CognitiveCollisionView, CognitiveRadarScores } from "./types";

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapChineseLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  const lines: string[] = [];
  let cur = "";
  for (const ch of clean) {
    const test = cur + ch;
    if (ctx.measureText(test).width > maxWidth && cur.length > 0) {
      lines.push(cur);
      cur = ch;
      if (lines.length >= maxLines) break;
    } else {
      cur = test;
    }
  }
  if (cur && lines.length < maxLines) {
    lines.push(cur);
  }
  if (lines.length === maxLines && clean.length > lines.join("").length) {
    lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + "…";
  }
  return lines;
}

/**
 * 纯前端 Canvas 2x 高清渲染《知界 · 认知洞察海报 (PNG)》
 * 直接用于知乎想法 / 知乎高赞回答配图 / 微信与朋友圈分享，无需第三方依赖，毫秒级出图！
 */
export function renderCollisionPosterDataUrl(
  collision: CognitiveCollisionView,
  radarOverride?: CognitiveRadarScores | null
): string {
  const W = 760;
  const H = 1140;
  const dpr = 2;
  const canvas = document.createElement("canvas");
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.scale(dpr, dpr);

  const fontSans =
    '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif';
  const fontMono = 'ui-monospace, "SF Mono", Consolas, monospace';

  // 1. 极简黑白画廊浅灰底
  ctx.fillStyle = "#F6F6F7";
  ctx.fillRect(0, 0, W, H);

  // 2. 顶部极简曜黑主块
  const headerH = 264;
  drawRoundedRect(ctx, 28, 28, W - 56, headerH, 32);
  ctx.fillStyle = "#141416";
  ctx.fill();

  // 顶部徽标
  ctx.fillStyle = "#A1A1AA";
  ctx.font = `600 17px ${fontMono}`;
  ctx.fillText("ZHIJIE · 知界洞察卡", 62, 76);

  // 右上角标签
  drawRoundedRect(ctx, W - 266, 52, 206, 34, 17);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `500 14px ${fontSans}`;
  ctx.textAlign = "center";
  ctx.fillText(collision.blindspot_tag.slice(0, 10), W - 163, 74);
  ctx.textAlign = "left";

  // 话题大标题
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 30px ${fontSans}`;
  const titleLines = wrapChineseLines(ctx, collision.topic, W - 128, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, 62, 134 + idx * 42);
  });

  // 极简黑白共识比例条
  const barY = 228;
  const barW = W - 128;
  drawRoundedRect(ctx, 62, barY, barW, 10, 5);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fill();

  const whiteW = Math.max(40, Math.round((barW * collision.consensus_pct) / 100));
  drawRoundedRect(ctx, 62, barY, whiteW, 10, 5);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();

  ctx.font = `500 15px ${fontSans}`;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(`支持 ${collision.consensus_pct}%`, 62, barY + 34);
  ctx.fillStyle = "#A1A1AA";
  ctx.textAlign = "right";
  ctx.fillText(`反面提醒 ${collision.contrarian_pct}%`, 62 + barW, barY + 34);
  ctx.textAlign = "left";

  // 3. 核心结论卡（纯白极简黑左栏）
  const quoteY = 314;
  drawRoundedRect(ctx, 28, quoteY, W - 56, 132, 26);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "rgba(20,20,22,0.06)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawRoundedRect(ctx, 48, quoteY + 26, 4, 80, 2);
  ctx.fillStyle = "#141416";
  ctx.fill();

  ctx.fillStyle = "#71717A";
  ctx.font = `600 14px ${fontSans}`;
  ctx.fillText("核心结论", 70, quoteY + 42);

  ctx.fillStyle = "#141416";
  ctx.font = `700 22px ${fontSans}`;
  const qLines = wrapChineseLines(ctx, `“${collision.insight_quote}”`, W - 134, 2);
  qLines.forEach((line, i) => {
    ctx.fillText(line, 70, quoteY + 78 + i * 32);
  });

  // 4. 5 维真相体检雷达（纯黑白高定）
  const radarY = 468;
  drawRoundedRect(ctx, 28, radarY, W - 56, 250, 26);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "rgba(20,20,22,0.06)";
  ctx.stroke();

  const radar: CognitiveRadarScores = radarOverride ||
    collision.radar_scores || {
      long_term_value: 80,
      info_gap: 74,
      actionability: 76,
      risk_level: Math.min(90, collision.contrarian_pct + 18),
      hype_bubble: Math.min(92, collision.contrarian_pct + 22),
    };

  const axes = [
    { label: "长期价值", val: radar.long_term_value, color: "#141416" },
    { label: "信息差", val: radar.info_gap, color: "#141416" },
    { label: "可上手度", val: radar.actionability, color: "#3F3F46" },
    { label: "踩坑风险", val: radar.risk_level, color: "#71717A" },
    { label: "炒作泡沫", val: radar.hype_bubble, color: "#71717A" },
  ];

  const rcx = 178;
  const rcy = radarY + 128;
  const maxR = 76;
  const pt = (idx: number, ratio: number) => {
    const a = ((-90 + idx * 72) * Math.PI) / 180;
    return { x: rcx + Math.cos(a) * maxR * ratio, y: rcy + Math.sin(a) * maxR * ratio };
  };

  [0.33, 0.66, 1].forEach((r) => {
    ctx.beginPath();
    axes.forEach((_, i) => {
      const p = pt(i, r);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.strokeStyle = "rgba(20,20,22,0.1)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  });

  axes.forEach((_, i) => {
    const p = pt(i, 1);
    ctx.beginPath();
    ctx.moveTo(rcx, rcy);
    ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = "rgba(20,20,22,0.08)";
    ctx.stroke();
  });

  ctx.beginPath();
  axes.forEach((a, i) => {
    const p = pt(i, Math.max(0.2, a.val / 100));
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.fillStyle = "rgba(20,20,22,0.14)";
  ctx.fill();
  ctx.strokeStyle = "#141416";
  ctx.lineWidth = 2.4;
  ctx.stroke();

  axes.forEach((a, i) => {
    const p = pt(i, Math.max(0.2, a.val / 100));
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#141416";
    ctx.fill();
    const lp = pt(i, 1.26);
    ctx.fillStyle = "#52525B";
    ctx.font = `600 13px ${fontSans}`;
    ctx.textAlign = "center";
    ctx.fillText(a.label, lp.x, lp.y + 4);
  });
  ctx.textAlign = "left";

  // 右侧 5 维数值条
  const barX = 342;
  ctx.fillStyle = "#141416";
  ctx.font = `700 17px ${fontSans}`;
  ctx.fillText("5 维真相体检", barX, radarY + 42);
  axes.forEach((a, i) => {
    const y = radarY + 76 + i * 34;
    ctx.fillStyle = "#52525B";
    ctx.font = `500 15px ${fontSans}`;
    ctx.fillText(a.label, barX, y);
    ctx.fillStyle = "#141416";
    ctx.font = `700 15px ${fontMono}`;
    ctx.textAlign = "right";
    ctx.fillText(`${a.val}`, W - 60, y);
    ctx.textAlign = "left";

    drawRoundedRect(ctx, barX, y + 8, W - 60 - barX, 6, 3);
    ctx.fillStyle = "#E4E4E7";
    ctx.fill();
    drawRoundedRect(ctx, barX, y + 8, ((W - 60 - barX) * a.val) / 100, 6, 3);
    ctx.fillStyle = a.color;
    ctx.fill();
  });

  // 5. 三方核心交锋精华卡（纯白克制排版）
  const viewY = 740;
  const cols = [
    { badge: "主流派", bg: "#FFFFFF", accent: "#141416", text: collision.mainstream_view },
    { badge: "避坑派", bg: "#FFFFFF", accent: "#3F3F46", text: collision.contrarian_view },
    { badge: "海外派", bg: "#FFFFFF", accent: "#71717A", text: collision.global_gap_view },
  ];
  cols.forEach((c, idx) => {
    const y = viewY + idx * 96;
    drawRoundedRect(ctx, 28, y, W - 56, 84, 20);
    ctx.fillStyle = c.bg;
    ctx.fill();
    ctx.strokeStyle = "rgba(20,20,22,0.06)";
    ctx.stroke();

    drawRoundedRect(ctx, 44, y + 14, 78, 26, 13);
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `600 13px ${fontSans}`;
    ctx.textAlign = "center";
    ctx.fillText(c.badge, 83, y + 32);
    ctx.textAlign = "left";

    ctx.fillStyle = "#27272A";
    ctx.font = `500 15px ${fontSans}`;
    const lines = wrapChineseLines(ctx, c.text, W - 170, 2);
    lines.forEach((l, li) => {
      ctx.fillText(l, 138, y + 32 + li * 25);
    });
  });

  // 6. 底部品牌落款
  const footY = 1044;
  drawRoundedRect(ctx, 28, footY, W - 56, 68, 20);
  ctx.fillStyle = "#141416";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `600 16px ${fontSans}`;
  ctx.fillText("知界 · ZHIJIE（知乎黑客松 S3）", 52, footY + 32);
  ctx.fillStyle = "#A1A1AA";
  ctx.font = `500 13px ${fontSans}`;
  const zhSrcCount = (collision.sources || []).filter((s) => s.url.includes("zhihu.com")).length;
  ctx.fillText(
    `已核验 ${collision.sources?.length || 0} 条原帖（含 ${zhSrcCount} 条知乎回答） · ${collision.provider}`,
    52,
    footY + 54
  );

  return canvas.toDataURL("image/png");
}
