import Link from "next/link";

export const metadata = {
  title: "隐私政策 · 黑豹 PANTHER",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen px-5 py-8 flex justify-center">
      <article className="w-full max-w-[560px] crystal-card rounded-[28px] p-6 space-y-5 text-[#0F172A]">
        <div className="flex items-center justify-between border-b border-slate-200/70 pb-4">
          <div>
            <div className="text-[11px] font-medium text-[#2563EB]">法律与隐私合规</div>
            <h1 className="text-[20px] font-semibold mt-0.5">《黑豹 · PANTHER》隐私政策</h1>
          </div>
          <Link
            href="/"
            className="px-3.5 py-1.5 rounded-full apple-white-cta text-[11.5px] font-semibold"
          >
            返回应用
          </Link>
        </div>

        <section className="space-y-2 text-[12.5px] leading-[1.75] text-slate-600">
          <h2 className="text-[14px] font-semibold text-[#0F172A]">1. 我们收集的信息</h2>
          <p>
            为向你提供个性化的每日情报降噪、长期战役里程碑追踪与 AI 参谋问答，我们仅保存你在应用内主动填写的职业/备考/训练目标、追踪雷达关键词、每日复盘笔记、AI 对话历史及你主动配置的推送 Webhook 或第三方大模型密钥。
          </p>

          <h2 className="text-[14px] font-semibold text-[#0F172A] pt-2">2. 支付信息与支付宝 Token Pay</h2>
          <p>
            连续订阅与应急电量包均通过支付宝官方协议扣款（Token Pay）完成，我们<strong>绝不收集或存储你的支付宝密码、银行卡号或支付验证信息</strong>，仅保存支付宝返回的匿名协议编号（agreement_no）与订单流水用于电量入账和账单展示。
          </p>

          <h2 className="text-[14px] font-semibold text-[#0F172A] pt-2">3. 你的数据主权（导出与彻底注销）</h2>
          <p>
            你随时可以在「黑豹通行证」页点击右上角导出按钮下载全部个人情报、战役笔记与账单（Markdown 格式），或点击底部「注销并清空数据」一键解除自动续费协议并彻底删除云端所有个人数据。
          </p>

          <h2 className="text-[14px] font-semibold text-[#0F172A] pt-2">4. 安全保护措施</h2>
          <p>
            所有外部网址监控与 Webhook 推送均启用 SSRF 内网隔离校验；生产环境全站采用 HTTPS 传输加密与支付宝 RSA2 非对称验签；Cookie 启用 HttpOnly 防脚本窃取。
          </p>
        </section>

        <div className="pt-3 border-t border-slate-200/70 text-[11px] text-slate-400">
          生效日期：2026 年 12 月 · 黑豹 PANTHER 隐私与安全团队
        </div>
      </article>
    </main>
  );
}
