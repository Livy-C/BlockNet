import { useEffect, useState } from "react";
import { clock } from "../engine/clock";
import type { SiteProps } from "../engine/types";

export function LocalSite({ url }: SiteProps) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timers: number[] = [];
    timers.push(clock.after(1800, () => setStage(1)));
    timers.push(clock.after(6200, () => setStage(2)));
    return () => timers.forEach((id) => clock.cancel(id));
  }, []);

  const address = url.host + (url.port ? ":" + url.port : "") + url.path;

  return (
    <div className="local">
      <div className="local__bar">
        <span className="local__dot" />
        <span className="local__dot" />
        <span className="local__dot" />
        <span className="local__url">{address}</span>
      </div>
      <div className="local__body">
        {stage === 0 ? (
          <p className="local__text">
            正在等待 {url.host} 响应<span className="local__dots">…</span>
          </p>
        ) : null}
        {stage === 1 ? (
          <p className="local__text local__text--warn">连接已建立，但没有内容返回。</p>
        ) : null}
        {stage >= 2 ? (
          <>
            <p className="local__text local__text--dead">ERR_EMPTY_RESPONSE</p>
            <p className="local__text local__text--faint">
              这个端口在等待一个从未启动的服务。
            </p>
          </>
        ) : null}
      </div>
      <div className="local__foot">BlockNet 内部页面 · 不经过网络</div>
    </div>
  );
}
