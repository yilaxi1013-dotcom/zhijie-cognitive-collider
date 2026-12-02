import { NextResponse } from "next/server";
import { getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { resolveUserAuthoritativeResources } from "@/lib/domain-knowledge";

/**
 * 一键导出用户完整《黑豹 PANTHER》个人情报、权威网址、战役复盘与 Token Pay 透明账单档案 (.md)
 * 兑现「随时解约、永久保留、零数据锁定」的可信订阅承诺
 */
export async function GET() {
  const { user } = await getOrCreateSessionUser();
  const full = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      radars: { orderBy: { createdAt: "asc" } },
      campaigns: {
        include: {
          milestones: { orderBy: { dueDate: "asc" } },
          journals: { orderBy: { createdAt: "desc" } },
        },
        orderBy: { targetDate: "asc" },
      },
      briefings: { orderBy: { createdAt: "desc" }, take: 30 },
      billingCycles: { orderBy: { createdAt: "desc" }, take: 20 },
      subscription: true,
    },
  });

  if (!full) {
    return NextResponse.json({ ok: false, error: "USER_NOT_FOUND" }, { status: 404 });
  }

  const resPack = resolveUserAuthoritativeResources({
    domainTrack: full.domainTrack,
    profession: full.profession,
    rawInput: full.rawInput,
    campaignTitles: full.campaigns.map((c) => c.title),
    radarTitles: full.radars.map((r) => r.title),
  });

  const md: string[] = [
    `# 黑豹 · PANTHER 个人情报与长期战役档案`,
    ``,
    `- **呼号**：${full.nickname}`,
    `- **身份与赛道**：${full.profession || "未设定"}（${full.subFocus || resPack.subFocusLabel}）`,
    `- **导出时间**：${new Date().toLocaleString("zh-CN")}`,
    `- **订阅状态**：${full.subscription?.status || "INACTIVE"}（${full.subscription?.planCode || "free"}）`,
    ``,
    `## 一、核验权威官方网址`,
    ...resPack.resources.map((r) => `- **${r.title}**（${r.badge}）：${r.url} — ${r.desc}`),
    ``,
    `## 二、分阶段训练 / 备考周计划`,
    ...resPack.weeklyPlan.map(
      (p) => `- **${p.phase}**｜重点：${p.focus}｜节奏：${p.weekly_cadence}｜验收：${p.deliverable}`
    ),
    ``,
    `## 三、长期战役与里程碑复盘`,
  ];

  for (const c of full.campaigns) {
    md.push(`### ${c.title}（目标日：${c.targetDate.toISOString().slice(0, 10)}）`);
    md.push(`- 核心抓手：${c.currentFocus || c.goalSummary}`);
    for (const m of c.milestones) {
      md.push(`- [${m.completed ? "x" : " "}] ${m.title}（${m.dueDate.toISOString().slice(0, 10)}）${m.note ? ` — ${m.note}` : ""}`);
    }
    if (c.journals.length > 0) {
      md.push(`- **复盘记录**：`);
      for (const j of c.journals.slice(0, 5)) {
        md.push(`  - [${j.blockerTag}] ${j.content} → 黑豹建议：${j.aiCoachReply}`);
      }
    }
    md.push(``);
  }

  md.push(`## 四、近期精选情报与微行动`);
  for (const b of full.briefings.slice(0, 15)) {
    md.push(
      `- [${b.actionDone ? "x" : " "}] **${b.title}**（${b.categoryLabel}）\n  - 事实：${b.factSummary}\n  - 行动：${b.actionItem}${b.sourceUrl ? `\n  - 直达：${b.sourceUrl}` : ""}`
    );
  }

  md.push(``, `## 五、支付宝 Token Pay 透明账单`);
  if (full.billingCycles.length === 0) {
    md.push(`- 当前尚无付费扣款账单（体验版免费运行中）。`);
  } else {
    for (const bc of full.billingCycles) {
      md.push(`- ${bc.periodLabel}｜${bc.planName}｜¥${(bc.amountFen / 100).toFixed(2)}｜状态：${bc.status}`);
    }
  }

  const filename = `panther_archive_${new Date().toISOString().slice(0, 10)}.md`;
  return new NextResponse(md.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
