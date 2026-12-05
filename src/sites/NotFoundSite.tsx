import { ChromeErrorPage, type ChromeErrorInfo } from "./ChromeErrorPage";
import type { SiteProps } from "../engine/types";

const EDGE_404: ChromeErrorInfo = {
  code: "BLOCKNET_EDGE_404",
  title: "无法访问此网站",
  message: "此页面不存在。",
  hint: "HTTP ERROR 404",
  detail: "BLOCKNET_EDGE_404: 请求没有到达任何服务器。",
};

/**
 * Every address outside the fictional sites resolves to a real-looking 404.
 * The search index may leak outside titles and snippets, but the pages behind
 * them stay out of reach - that is what keeps the illusion sealed.
 */
export function NotFoundSite({ url, actions }: SiteProps) {
  return <ChromeErrorPage info={EDGE_404} url={url} actions={actions} />;
}
