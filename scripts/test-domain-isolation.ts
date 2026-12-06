import assert from "node:assert/strict";
import { buildDomainPack, detectDomainTrack } from "../src/lib/domain-knowledge";
import { getDomainEnrichment } from "../src/lib/domain-enrichments";

const cases = [
  {
    name: "服装搭配严格隔离（零 GitHub / Hugging Face / 黑豹串台）",
    text: "我想系统提升服装搭配和日常审美，请区分国内平台（知乎/B站/小红书）和国外平台（YouTube/Pinterest/Instagram），给我推荐高口碑不恰饭的国内外博主和工具软件。",
    expectTrack: "fashion",
    forbid: /GitHub|Hugging Face|黑豹|LeetCode|研招网|长期战役/i,
  },
  {
    name: "环球路径海外机会（含官方政策门槛 + 防骗警示 + 往年 ROI）",
    text: "我想了解中国大陆护照合法可申的海外打工度假澳洲462、新西兰WHS和德国机会卡路径",
    expectTrack: "global_lane",
    forbid: /GitHub|Hugging Face|黑豹|LeetCode|研招网|长期战役/i,
  },
  {
    name: "英语口语与听力专项隔离",
    text: "我想系统学好英语口语和听力，请区分国内外平台给我推荐最靠谱的英语博主和热门学习软件",
    expectTrack: "english_spoken",
    forbid: /GitHub|Hugging Face|黑豹|LeetCode|研招网|长期战役/i,
  },
  {
    name: "任意自定义主题（手冲咖啡）动态锁定不串台",
    text: "我想从零学习手冲咖啡与拉花技术，推荐国内外博主、避坑经验和常用器材工具",
    expectTrack: "general_pro",
    forbid: /GitHub|Hugging Face|黑豹|LeetCode|研招网|中国马拉松|长期战役/i,
  },
];

for (const c of cases) {
  const track = detectDomainTrack(c.text);
  assert.equal(track, c.expectTrack, `${c.name}: track mismatch`);
  const pack = buildDomainPack(track, c.text);
  const enrich = getDomainEnrichment(track, c.text);
  const dump = JSON.stringify({ pack, enrich });
  const leak = dump.match(c.forbid);
  assert.equal(leak, null, `${c.name}: leaked forbidden token ${leak?.[0]}`);
  assert.ok(enrich.policyRules.length >= 2, `${c.name}: expected >=2 policyRules`);
  assert.ok(enrich.pastExperiences.length >= 2, `${c.name}: expected >=2 pastExperiences`);
  console.log(
    `  ok - ${c.name} (track=${track}, policies=${enrich.policyRules.length}, exp=${enrich.pastExperiences.length})`
  );
}

console.log(`\n${cases.length} 项主题隔离与知识库断言全部通过`);
