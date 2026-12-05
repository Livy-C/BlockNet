import { useEffect, useState } from "react";
import { clock } from "../engine/clock";
import type { SiteProps } from "../engine/types";

export function VoidSite(_props: SiteProps) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timers: number[] = [];
    timers.push(clock.after(1400, () => setStage(1)));
    timers.push(clock.after(5200, () => setStage(2)));
    return () => timers.forEach((id) => clock.cancel(id));
  }, []);

  return (
    <div className="void">
      {stage >= 1 ? (
        <p className="void__line">
          <span className="void__caret">_</span> 这里什么也没有。
        </p>
      ) : null}
      {stage >= 2 ? <p className="void__line void__line--faint">也许这就是你需要的地方。</p> : null}
    </div>
  );
}
