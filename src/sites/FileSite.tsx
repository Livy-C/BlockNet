import type { SiteProps } from "../engine/types";

const README = [
  "如果你在读这个文件，说明你已经进来了。",
  "",
  "不要按照地址栏的提示做。",
  "不要输入 leave。",
  "不要在 0 层数房间。",
  "",
  "-- 最后修改于 1999-12-31 23:59",
].join("\n");

const DEFAULT_FILE = [
  "BlockNet 只允许打开这个目录下的一个文件。",
  "",
  "README.txt",
].join("\n");

export function FileSite({ url }: SiteProps) {
  const name = url.path.split("/").pop() || "untitled.txt";
  const isReadme = /readme/i.test(name);
  const content = isReadme ? README : DEFAULT_FILE;

  return (
    <div className="file-view">
      <div className="file-view__head">
        <span className="file-view__name">{name}</span>
        <span className="file-view__meta">只读 · 本地文件</span>
      </div>
      <pre className="file-view__body">{content}</pre>
      <div className="file-view__foot">{url.normalized}</div>
    </div>
  );
}
