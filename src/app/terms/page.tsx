import Link from "next/link";

export const metadata = {
  title: "用户协议与自动续费规则 · 黑豹 PANTHER",
};

export default function TermsPage() {
  return (
    <main className="min-h-screen px-5 py-8 flex justify-center">
      <article className="w-full max-w-[560px] crystal-card rounded-[28px] p-6 space-y-5 text-[#0F172A]">
        <div className="flex items-center justify-between border-b border-slate-200/70 pb-4">
          <div>
            <div className="text-[11px] font-medium text-[#2563EB]">服务条款与续费透明声明</div>
            <h1 className="text-[20px] font-semibold mt-0.5">用户协议与连续订阅规则</h1>
          </div>
          <Link
            href="/"
            className="px-3.5 py-1.5 rounded-full apple-white-cta text-[11.5px] font-semibold"
          >
            返回应用
          </Link>
        </div>

        <section className="space-y-2 text-[12.5px] leading-[1.75] text-slate-600">
          <h2 className="text-[14px] font-semibold text-[#0F172A]">1. 服务范围说明</h2>
          <p>
            《黑豹 · PANTHER》为你提供 AI 情报精筛、权威官方网址导航、分阶段训练/备考计划与长期战役追踪服务。所有官方考试报名、成绩查询、赛事报名及体检要求均以对应官方网站最新公告为准。
          </p>

          <h2 className="text-[14px] font-semibold text-[#0F172A] pt-2">2. 支付宝 Token Pay 连续订阅与透明计费</h2>
          <p>
            订阅「轻骑兵周卡（¥0.99/7天）」或「总参谋月卡（¥2.99/30天）」即代表你授权支付宝按约定周期自动续费并回满对应 Token 巡检电量。你可在「黑豹通行证 → 近期记录」随时核对每一笔算力消耗与扣款账单。
          </p>

          <h2 className="text-[14px] font-semibold text-[#0F172A] pt-2">3. 随时暂停、一键解约与零数据绑定</h2>
          <p>
            你可随时在应用内「黑豹通行证」或支付宝「设置 → 支付设置 → 免密支付/自动扣款」中一键暂停或解除连续订阅，解约后下一周期不再扣费，且你已沉淀的全部历史简报、战役计划与复盘笔记永久保留。
          </p>

          <h2 className="text-[14px] font-semibold text-[#0F172A] pt-2">4. AI 内容与健康免责声明</h2>
          <p>
            跑步训练课表（含短跑爆发力、10 公里精英赛及马拉松长跑计划）仅作科学参考，请结合自身心肺与肌骨状况量力而行，赛前建议完成正规医疗机构心电图检查。
          </p>
        </section>

        <div className="pt-3 border-t border-slate-200/70 text-[11px] text-slate-400">
          生效日期：2026 年 12 月 · 黑豹 PANTHER
        </div>
      </article>
    </main>
  );
}
