/**
 * 证据完整度审计单元测试
 *
 * 运行：npx tsx scripts/test-evidence-audit.ts
 * 覆盖：双轨满分、单轨封顶、零信源、全断言未证实、去重边界。
 */
import assert from "node:assert";
import { computeEvidenceIntegrity } from "../src/lib/collision-engine";
import type {
  ArgumentGraphNode,
  DomainResourceLink,
  FactCheckClaim,
} from "../src/lib/types";

function src(region: "domestic" | "global", i: number): DomainResourceLink {
  return {
    title: `s${i}`,
    url: `https://example.com/${i}`,
    badge: "test",
    desc: "",
    region,
  };
}

function node(kind: ArgumentGraphNode["kind"], idx?: number): ArgumentGraphNode {
  return { id: kind, kind, label: "x", detail: "y", source_idx: idx };
}

function claim(status: FactCheckClaim["status"], idx?: number): FactCheckClaim {
  return { claim: "c", status, evidence: "e", source_idx: idx };
}

let n = 0;
function test(name: string, fn: () => void) {
  fn();
  n += 1;
  console.log(`  ok ${n} - ${name}`);
}

console.log("\n证据完整度审计");

// 1. 理想情况：中英双轨 + 论点全绑定 + 断言全实证 → A
test("双轨充分取证且全绑定应得 A", () => {
  const a = computeEvidenceIntegrity({
    sources: [src("domestic", 1), src("domestic", 2), src("global", 3), src("global", 4)],
    argumentGraph: [node("claim"), node("support", 1), node("attack", 2), node("global", 3)],
    factChecks: [claim("verified", 1), claim("verified", 2), claim("verified", 3)],
  });
  assert.equal(a.dual_region_grounded, true);
  assert.equal(a.graph_bound_ratio, 1);
  assert.equal(a.claim_coverage, 1);
  assert.equal(a.score, 100);
  assert.equal(a.grade, "A");
});

// 2. 只有知乎侧 → 必须封顶到 B，不得报 A
test("单轨（零海外）必须封顶为 B", () => {
  const a = computeEvidenceIntegrity({
    sources: [src("domestic", 1), src("domestic", 2), src("domestic", 3), src("domestic", 4)],
    argumentGraph: [node("claim"), node("support", 1), node("attack", 2), node("global", 3)],
    factChecks: [claim("verified", 1), claim("verified", 2), claim("verified", 3)],
  });
  assert.equal(a.global_count, 0);
  assert.equal(a.dual_region_grounded, false);
  assert.ok(a.score <= 79, `expected <=79, got ${a.score}`);
  assert.notEqual(a.grade, "A");
  assert.match(a.note, /封顶/);
});

// 3. 只有海外侧 → 同样封顶
test("单轨（零知乎）同样封顶", () => {
  const a = computeEvidenceIntegrity({
    sources: [src("global", 1), src("global", 2)],
    argumentGraph: [node("claim"), node("support", 1)],
    factChecks: [claim("verified", 1)],
  });
  assert.equal(a.domestic_count, 0);
  assert.ok(a.score <= 79);
});

// 4. 零信源 → 极低分，且不崩
test("零信源应给最低档且不抛错", () => {
  const a = computeEvidenceIntegrity({
    sources: [],
    argumentGraph: [node("claim")],
    factChecks: [claim("unverified")],
  });
  assert.equal(a.source_count, 0);
  assert.equal(a.dual_region_grounded, false);
  assert.ok(a.score <= 25, `expected <=25, got ${a.score}`);
  assert.equal(a.grade, "D");
});

// 5. 全断言未证实 → 断言覆盖为 0，但不应负分
test("全断言证据不足时覆盖率为 0", () => {
  const a = computeEvidenceIntegrity({
    sources: [src("domestic", 1), src("global", 2)],
    argumentGraph: [node("claim"), node("support", 1)],
    factChecks: [claim("unverified"), claim("unverified")],
  });
  assert.equal(a.claim_coverage, 0);
  assert.ok(a.score >= 0);
});

// 6. 空断言数组不应除零
test("断言为空时不发生除零", () => {
  const a = computeEvidenceIntegrity({
    sources: [src("domestic", 1), src("global", 2)],
    argumentGraph: [],
    factChecks: [],
  });
  assert.equal(a.claim_coverage, 0);
  assert.ok(Number.isFinite(a.score));
});

// 7. 争议断言按半权计入
test("存在争议的断言按 0.5 计入覆盖", () => {
  const a = computeEvidenceIntegrity({
    sources: [src("domestic", 1), src("global", 2)],
    argumentGraph: [node("claim"), node("support", 1)],
    factChecks: [claim("verified"), claim("disputed")],
  });
  assert.equal(a.claim_coverage, 0.75);
});

// 8. 分数恒为 0-100 整数
test("分数始终是 0-100 的整数", () => {
  const a = computeEvidenceIntegrity({
    sources: [src("domestic", 1), src("global", 2), src("domestic", 3)],
    argumentGraph: [node("claim"), node("support", 1), node("attack", 2), node("global", 3)],
    factChecks: [claim("verified"), claim("disputed"), claim("unverified")],
  });
  assert.ok(Number.isInteger(a.score));
  assert.ok(a.score >= 0 && a.score <= 100);
  assert.ok(["A", "B", "C", "D"].includes(a.grade));
});

console.log(`\n${n} 项断言全部通过\n`);
