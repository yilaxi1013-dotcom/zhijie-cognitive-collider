import net from "node:net";

/**
 * SSRF 防护校验器：阻止服务端请求内网/环回/云元数据地址（如 127.0.0.1、169.254.169.254、10.x、192.168.x）
 */
export function isSafeExternalUrl(
  rawUrl: string,
  opts?: { allowLocalhost?: boolean }
): { ok: boolean; reason?: string; normalized?: string } {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return { ok: false, reason: "地址不能为空" };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: "URL 格式不正确，请以 https:// 开头" };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, reason: "仅支持 http:// 或 https:// 协议" };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "::1" ||
    host === "[::1]"
  ) {
    if (opts?.allowLocalhost) {
      return { ok: true, normalized: parsed.toString() };
    }
    return { ok: false, reason: "出于安全策略，不支持监控或推送至本机/内网地址" };
  }

  // 检测 IPv4 私网/保留网段
  if (net.isIPv4(host)) {
    const parts = host.split(".").map(Number);
    const [a, b] = parts;
    const isLoopback = a === 127;
    const isPrivate =
      a === 0 ||
      a === 10 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254) ||
      (a === 100 && b >= 64 && b <= 127);

    if (isLoopback && opts?.allowLocalhost) {
      return { ok: true, normalized: parsed.toString() };
    }
    if (isLoopback || isPrivate) {
      return { ok: false, reason: "出于安全策略，不支持访问私有/保留 IP 网段" };
    }
  }

  return { ok: true, normalized: parsed.toString() };
}
