import { NextResponse } from "next/server";
import { getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

/**
 * 一键导出「知界 · 个人认知护照与知乎想法/回答体洞察档案 (.md)」
 */
export async function GET() {
  const { user } = await getOrCreateSessionUser();
  const full = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      collisions: { orderBy: { createdAt: "desc" }, take: 12 },
      campaigns: {
        where: { active: true },
        include: { milestones: { orderBy: { dueDate: "asc" } }, journals: { orderBy: { createdAt: "desc" }, take: 5 } },
      },
      briefings: { orderBy: { createdAt: "desc" }, take: 15 },
      tokenLogs: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });

  if (!full) {
    return NextResponse.json({ ok: false, error: "USER_NOT_FOUND" }, { status: 404 });
  }

  const totalNoise = full.tokenLogs.reduce((s, l) => s + l.noiseFiltered, 0);
  const totalSaved = full.tokenLogs.reduce((s, l) => s + l.minutesSaved, 0);

  const lines: string[] = [
    `# 《知界 · ZHIJIE》个人认知护照与知识洞察档案`,
    ``,
    `> 导出时间：${new Date().toLocaleString("zh-CN")} ｜ 知乎黑客松 S3 · 湾区共创季`,
    `> 探索者：**${full.nickname}**（${full.profession || "高成长知识探索者"} · ${full.subFocus || "多维认知对撞"}）`,
    `> 认知战绩：累计拦截 **${totalNoise}** 条情绪与水文噪音，节省约 **${totalSaved}** 分钟盲搜时间，沉淀 **${full.collisions.length}** 张观点对撞卡。`,
    ``,
    `---`,
    ``,
    `## 一、三方认知对撞卡（可直接复制发知乎想法 / 回答）`,
    ``,
  ];

  if (full.collisions.length === 0) {
    lines.push(`暂无对撞记录，在首页点击任意知乎热榜「⚡ 对撞」即可实时生成。`, ``);
  } else {
    for (const c of full.collisions) {
      lines.push(
        `### ⚡ ${c.topic}`,
        `- **核心洞察金句**：> ${c.insightQuote}`,
        `- **观点分裂**：主流共识 ${c.consensusPct}% vs 反共识质疑 ${c.contrarianPct}%（${c.splitLabel}）`,
        `- **主流共识**：${c.mainstreamView}`,
        `- **知乎亲历者反共识避坑**：${c.contrarianView}`,
        `- **国际一手信息差**：${c.globalGapView}`,
        `- **5 分钟验证行动**：[${c.actionDone ? "x" : " "}] ${c.actionItem}`,
        ``
      );
    }
  }

  lines.push(`---`, ``, `## 二、长期认知攻坚与卡点复盘`, ``);
  for (const camp of full.campaigns) {
    lines.push(`### 🎯 ${camp.title}（目标日：${camp.targetDate.toISOString().slice(0, 10)}）`);
    lines.push(`- 焦点：${camp.currentFocus}`);
    for (const m of camp.milestones) {
      lines.push(`  - [${m.completed ? "x" : " "}] ${m.title}（${m.dueDate.toISOString().slice(0, 10)}）`);
    }
    for (const j of camp.journals.slice(0, 2)) {
      lines.push(`  - 复盘 [${j.blockerTag}]：${j.content} → 参谋纠偏：${j.aiCoachReply}`);
    }
    lines.push(``);
  }

  lines.push(`---`, ``, `## 三、近期高信噪比情报摘录`, ``);
  for (const b of full.briefings.slice(0, 8)) {
    lines.push(`- **${b.title}**（${b.sourceName}）：${b.factSummary}${b.sourceUrl ? ` [直达](${b.sourceUrl})` : ""}`);
  }

  const md = lines.join("\n");
  return new NextResponse(md, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="zhijie-cognitive-passport-${new Date()
        .toISOString()
        .slice(0, 10)}.md"`,
    },
  });
}
