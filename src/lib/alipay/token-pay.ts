import crypto from "node:crypto";
import { getPlanDef } from "../plans";
import type { PlanCode } from "../types";

export type AlipayMode = "demo" | "sandbox" | "live";

export function getAlipayMode(): AlipayMode {
  const m = (process.env.ALIPAY_MODE || "demo").toLowerCase();
  if (m === "live" || m === "sandbox") return m;
  return "demo";
}

export function getAlipayGateway(mode = getAlipayMode()): string {
  return mode === "live"
    ? "https://openapi.alipay.com/gateway.do"
    : "https://openapi-sandbox.dl.alipaydev.com/gateway.do";
}

export function isAlipayConfigured(): boolean {
  const mode = getAlipayMode();
  return (
    (mode === "live" || mode === "sandbox") &&
    Boolean((process.env.ALIPAY_APP_ID || "").trim()) &&
    Boolean((process.env.ALIPAY_PRIVATE_KEY || "").trim())
  );
}

function formatPem(raw: string, type: "PRIVATE" | "PUBLIC"): string {
  const cleaned = raw.replace(/\\n/g, "\n").trim();
  if (cleaned.includes("BEGIN ")) return cleaned;
  const body = cleaned.replace(/\s+/g, "").match(/.{1,64}/g)?.join("\n") ?? cleaned;
  return type === "PRIVATE"
    ? `-----BEGIN PRIVATE KEY-----\n${body}\n-----END PRIVATE KEY-----`
    : `-----BEGIN PUBLIC KEY-----\n${body}\n-----END PUBLIC KEY-----`;
}

export function buildSignContent(params: Record<string, string>): string {
  return Object.keys(params)
    .filter((k) => k !== "sign" && k !== "sign_type" && params[k] !== undefined && params[k] !== "")
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
}

export function signRsa2(params: Record<string, string>, privateKeyRaw?: string): string {
  const key = privateKeyRaw ?? process.env.ALIPAY_PRIVATE_KEY ?? "";
  if (!key) return "DEMO_RSA2_SIGNATURE";
  const content = buildSignContent(params);
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(content, "utf8");
  signer.end();
  return signer.sign(formatPem(key, "PRIVATE"), "base64");
}

export function verifyAlipayRsa2(params: Record<string, string>, publicKeyRaw?: string): boolean {
  const mode = getAlipayMode();
  const pubKey = publicKeyRaw ?? process.env.ALIPAY_PUBLIC_KEY ?? "";
  if (mode === "demo" && !pubKey) return true;
  if (!pubKey || !params.sign) return false;
  try {
    const content = buildSignContent(params);
    const verifier = crypto.createVerify("RSA-SHA256");
    verifier.update(content, "utf8");
    verifier.end();
    return verifier.verify(formatPem(pubKey, "PUBLIC"), params.sign, "base64");
  } catch {
    return false;
  }
}

function formatTimestamp(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function buildSignedGatewayRequest(
  method: string,
  bizContent: Record<string, unknown>,
  extra?: { notifyUrl?: string; returnUrl?: string }
): Record<string, string> {
  const reqParams: Record<string, string> = {
    app_id: (process.env.ALIPAY_APP_ID || "").trim(),
    method,
    format: "JSON",
    charset: "utf-8",
    sign_type: "RSA2",
    timestamp: formatTimestamp(),
    version: "1.0",
    biz_content: JSON.stringify(bizContent),
  };
  if (extra?.notifyUrl) reqParams.notify_url = extra.notifyUrl;
  if (extra?.returnUrl) reqParams.return_url = extra.returnUrl;
  reqParams.sign = signRsa2(reqParams);
  return reqParams;
}

/**
 * 构建支付宝 Token Pay（AI 连续订阅协议签约）网关参数
 * - live/sandbox 模式：生成真实 RSA2 签名的 alipay.user.agreement.page.sign 签约链接
 * - demo 模式：生成仿真支付宝 Token Pay 收银台签约会话，完整演示签约 -> 首期扣款 -> 周期续费 -> 解约闭环
 */
export function buildTokenPaySignSession(params: {
  userId: string;
  planCode: PlanCode;
  externalAgreementNo: string;
  outTradeNo: string;
}) {
  const mode = getAlipayMode();
  const plan = getPlanDef(params.planCode);
  const amountYuan = (plan.price_fen / 100).toFixed(2);
  const gateway = getAlipayGateway(mode);

  const bizContent = {
    personal_product_code: "CYCLE_PAY_AUTH_P",
    sign_scene: "INDUSTRY|AI_TOKEN_SUBSCRIPTION",
    external_agreement_no: params.externalAgreementNo,
    product_code: "GENERAL_WITHHOLDING",
    access_params: { channel: "ALIPAYAPP" },
    period_rule_params: {
      period_type: "DAY",
      period: plan.period_days,
      execute_time: new Date(Date.now() + plan.period_days * 86400_000).toISOString().slice(0, 10),
      single_amount: amountYuan,
    },
    sub_merchant: {
      merchant_name: "黑豹 PANTHER AI 参谋",
    },
    out_trade_no: params.outTradeNo,
    total_amount: amountYuan,
    subject: `黑豹 PANTHER · ${plan.name}（Token Pay 连续订阅）`,
  };

  if (!isAlipayConfigured()) {
    return {
      mode: "demo" as AlipayMode,
      signUrl: `/api/token-pay/return?mode=demo&external_agreement_no=${encodeURIComponent(params.externalAgreementNo)}`,
      externalAgreementNo: params.externalAgreementNo,
      outTradeNo: params.outTradeNo,
      amountYuan,
      bizContent,
    };
  }

  const baseReturn = (process.env.ALIPAY_RETURN_URL || "http://127.0.0.1:3005").replace(/\/$/, "");
  const returnUrl = baseReturn.includes("/api/token-pay/return")
    ? baseReturn
    : `${baseReturn}/api/token-pay/return`;

  const reqParams = buildSignedGatewayRequest("alipay.user.agreement.page.sign", bizContent, {
    notifyUrl: process.env.ALIPAY_NOTIFY_URL || "",
    returnUrl,
  });
  const qs = new URLSearchParams(reqParams).toString();

  return {
    mode,
    signUrl: `${gateway}?${qs}`,
    externalAgreementNo: params.externalAgreementNo,
    outTradeNo: params.outTradeNo,
    amountYuan,
    bizContent,
  };
}

/**
 * 生产/沙箱模式：调用支付宝真实周期扣款接口 alipay.trade.pay（凭已签 agreement_no 自动代扣）
 * demo 模式：直接返回仿真成功结果
 */
export async function executeAlipayCycleDeduct(params: {
  agreementNo: string;
  outTradeNo: string;
  amountFen: number;
  subject: string;
}): Promise<{
  ok: boolean;
  tradeNo: string;
  mode: AlipayMode;
  message: string;
}> {
  const mode = getAlipayMode();
  const amountYuan = (params.amountFen / 100).toFixed(2);

  if (!isAlipayConfigured() || !params.agreementNo || params.agreementNo.startsWith("202612AG")) {
    return {
      ok: true,
      tradeNo: `202612RENEW${crypto.randomBytes(5).toString("hex").toUpperCase()}`,
      mode: "demo",
      message: "Demo 周期代扣成功",
    };
  }

  const bizContent = {
    out_trade_no: params.outTradeNo,
    product_code: "GENERAL_WITHHOLDING",
    subject: params.subject,
    total_amount: amountYuan,
    agreement_params: {
      agreement_no: params.agreementNo,
    },
  };

  try {
    const reqParams = buildSignedGatewayRequest("alipay.trade.pay", bizContent, {
      notifyUrl: process.env.ALIPAY_NOTIFY_URL || "",
    });
    const res = await fetch(getAlipayGateway(mode), {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
      body: new URLSearchParams(reqParams).toString(),
    });
    const json = (await res.json()) as {
      alipay_trade_pay_response?: {
        code?: string;
        msg?: string;
        sub_msg?: string;
        trade_no?: string;
      };
    };
    const resp = json.alipay_trade_pay_response;
    if (resp?.code === "10000") {
      return {
        ok: true,
        tradeNo: resp.trade_no || params.outTradeNo,
        mode,
        message: "支付宝周期代扣成功",
      };
    }
    return {
      ok: false,
      tradeNo: "",
      mode,
      message: resp?.sub_msg || resp?.msg || "支付宝扣款接口返回异常",
    };
  } catch (err) {
    return {
      ok: false,
      tradeNo: "",
      mode,
      message: err instanceof Error ? err.message : "支付宝网关请求超时",
    };
  }
}

/**
 * 生产/沙箱模式：调用支付宝协议解约接口 alipay.user.agreement.unsign（真正从支付宝端解除免密续费协议）
 */
export async function unsignAlipayAgreement(params: {
  agreementNo?: string | null;
  externalAgreementNo?: string | null;
}): Promise<{ ok: boolean; message: string }> {
  const mode = getAlipayMode();
  if (
    !isAlipayConfigured() ||
    (!params.agreementNo && !params.externalAgreementNo) ||
    params.agreementNo?.startsWith("202612AG")
  ) {
    return { ok: true, message: "Demo 协议已解约" };
  }

  const bizContent: Record<string, string> = {
    personal_product_code: "CYCLE_PAY_AUTH_P",
    sign_scene: "INDUSTRY|AI_TOKEN_SUBSCRIPTION",
  };
  if (params.agreementNo) bizContent.agreement_no = params.agreementNo;
  else if (params.externalAgreementNo) bizContent.external_agreement_no = params.externalAgreementNo;

  try {
    const reqParams = buildSignedGatewayRequest("alipay.user.agreement.unsign", bizContent);
    const res = await fetch(getAlipayGateway(mode), {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
      body: new URLSearchParams(reqParams).toString(),
    });
    const json = (await res.json()) as {
      alipay_user_agreement_unsign_response?: { code?: string; sub_msg?: string; msg?: string };
    };
    const resp = json.alipay_user_agreement_unsign_response;
    if (resp?.code === "10000") {
      return { ok: true, message: "支付宝端协议已同步解约" };
    }
    return { ok: false, message: resp?.sub_msg || resp?.msg || "支付宝解约返回异常" };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "解约网络异常" };
  }
}

/**
 * 构建单次应急电量加油包支付会话（¥0.99 = +100,000 Token 电量，支持 alipay.trade.wap.pay 真实跳转或 Demo 秒充）
 */
export function buildTokenTopupSession(params: {
  outTradeNo: string;
  amountFen: number;
  tokensAdded: number;
}) {
  const mode = getAlipayMode();
  const amountYuan = (params.amountFen / 100).toFixed(2);
  const bizContent = {
    out_trade_no: params.outTradeNo,
    product_code: "QUICK_WAP_WAY",
    total_amount: amountYuan,
    subject: `黑豹 PANTHER · +${(params.tokensAdded / 1000).toFixed(0)}k 应急 Token 电量包`,
  };

  if (!isAlipayConfigured()) {
    return {
      mode: "demo" as AlipayMode,
      payUrl: "",
      amountYuan,
      outTradeNo: params.outTradeNo,
    };
  }

  const baseReturn = (process.env.ALIPAY_RETURN_URL || "http://127.0.0.1:3005").replace(/\/$/, "");
  const reqParams = buildSignedGatewayRequest("alipay.trade.wap.pay", bizContent, {
    notifyUrl: process.env.ALIPAY_NOTIFY_URL || "",
    returnUrl: `${baseReturn}/?tab=tokenpay&topup=1`,
  });
  return {
    mode,
    payUrl: `${getAlipayGateway(mode)}?${new URLSearchParams(reqParams).toString()}`,
    amountYuan,
    outTradeNo: params.outTradeNo,
  };
}
