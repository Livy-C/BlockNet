import { ChromeErrorPage } from "./ChromeErrorPage";
import type { SiteProps } from "../engine/types";

export type ErrorInfo = {
  code: string;
  title: string;
  message: string;
  hint: string;
  detail: string;
};

export function describeError(url: SiteProps["url"]): ErrorInfo {
  if (!url.valid) {
    return {
      code: "ERR_INVALID_URL",
      title: "无法访问此网站",
      message: "输入的网址无效。",
      hint: "ERR_INVALID_URL",
      detail: "ERR_INVALID_URL: The URL is not valid.",
    };
  }
  if (url.scheme === "http" || url.scheme === "https") {
    if (url.host === "127.0.0.1" || url.host === "localhost") {
      return {
        code: "ERR_CONNECTION_REFUSED",
        title: "无法访问此网站",
        message: url.host + (url.port ? ":" + url.port : "") + " 拒绝了我们的连接请求。",
        hint: "ERR_CONNECTION_REFUSED",
        detail: "ERR_CONNECTION_REFUSED: Connection refused.",
      };
    }
    return {
      code: "ERR_NAME_NOT_RESOLVED",
      title: "无法访问此网站",
      message: "找不到 " + url.host + " 的服务器 IP 地址。",
      hint: "DNS_PROBE_FINISHED_NXDOMAIN",
      detail: "ERR_NAME_NOT_RESOLVED: DNS lookup failed for " + url.host + ".",
    };
  }
  return {
    code: "ERR_UNKNOWN_URL_SCHEME",
    title: "无法访问此网站",
    message: "BlockNet 无法处理 " + (url.scheme || "该") + " 协议。",
    hint: "ERR_UNKNOWN_URL_SCHEME",
    // Keep a diagnostic tail: if a phone ever lands here again, the screenshot
    // tells us whether the URL parser or the route table is at fault.
    detail:
      "ERR_UNKNOWN_URL_SCHEME: " +
      url.raw +
      " · scheme=" +
      (url.scheme || "none") +
      " · host=" +
      (url.host || "none"),
  };
}

/** Illegal URLs, dead local ports and unknown schemes share Chrome's error sheet. */
export function ErrorSite({ url, actions }: SiteProps) {
  return <ChromeErrorPage info={describeError(url)} url={url} actions={actions} />;
}
