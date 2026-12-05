import { useState } from "react";
import { SCENES } from "../content/scenes";
import { TRIGGERS } from "../content/triggers";
import { clock } from "../engine/clock";
import type { Actions, EngineState } from "../engine/types";
import { CloseIcon } from "../shell/icons";

type Props = { state: EngineState; actions: Actions };
type PanelTab = "scenes" | "triggers" | "state";

export function DirectorPanel({ state, actions }: Props) {
  const [tab, setTab] = useState<PanelTab>("scenes");

  return (
    <aside className="director">
      <header className="director__head">
        <strong>导演面板</strong>
        <span className="director__clock">t={Math.round(clock.now() / 100) / 10}s</span>
        <button type="button" aria-label="关闭导演面板" onClick={actions.toggleDirector}>
          <CloseIcon size={13} />
        </button>
      </header>

      <nav className="director__tabs">
        {(["scenes", "triggers", "state"] as PanelTab[]).map((item) => (
          <button
            type="button"
            key={item}
            className={"director__tab" + (tab === item ? " director__tab--active" : "")}
            onClick={() => setTab(item)}
          >
            {item === "scenes" ? "场景" : item === "triggers" ? "触发" : "状态"}
          </button>
        ))}
      </nav>

      <div className="director__body">
        {tab === "scenes" ? (
          <>
            <div className="director__section-label">跳转到拍点</div>
            {SCENES.map((scene) => (
              <button
                type="button"
                key={scene.id}
                className="director__item"
                onClick={() => {
                  if (scene.url) actions.navigate(scene.url);
                  if (scene.effects) for (const effect of scene.effects) actions.apply(effect);
                }}
              >
                {scene.label}
                <small>{scene.id}</small>
              </button>
            ))}
            <div className="director__section-label">控制</div>
            <button type="button" className="director__item" onClick={actions.togglePause}>
              {state.paused ? "继续" : "暂停"}时钟
            </button>
            <button type="button" className="director__item" onClick={actions.toggleInstantLoad}>
              {state.instantLoad ? "开启加载动画" : "关闭加载动画"}
              <small>{state.instantLoad ? "当前：瞬开，页面立即出现" : "当前：模拟真实网络停顿"}</small>
            </button>
            <div className="director__section-label">界面布局</div>
            <button
              type="button"
              className="director__item"
              onClick={() => actions.setLayout("chrome")}
            >
              Chrome 布局
              <small>{state.layout === "chrome" ? "当前布局" : "标签页 / 现代工具栏"}</small>
            </button>
            <button type="button" className="director__item" onClick={() => actions.setLayout("ie6")}>
              IE6 布局
              <small>{state.layout === "ie6" ? "当前布局" : "蓝色标题栏 / 经典状态栏"}</small>
            </button>
            <button type="button" className="director__item" onClick={() => actions.unlockAudio()}>
              启用声音
            </button>
            <button
              type="button"
              className="director__item"
              onClick={() => actions.setFakeCursor(!state.fakeCursor)}
            >
              {state.fakeCursor ? "关闭" : "开启"}假光标
            </button>
            <button
              type="button"
              className="director__item"
              onClick={() => {
                actions.setBeat(state.beat + 1);
                actions.apply({ kind: "notice", text: "拍点 " + (state.beat + 1) });
              }}
            >
              下一拍（拍点 {state.beat + 1}）
            </button>
            <button type="button" className="director__item director__item--danger" onClick={actions.reset}>
              重置全部进度
            </button>
          </>
        ) : null}

        {tab === "triggers" ? (
          <>
            <div className="director__section-label">手动触发</div>
            {TRIGGERS.map((trigger) => (
              <button
                type="button"
                key={trigger.id}
                className={"director__item" + (state.fired[trigger.id] ? " director__item--fired" : "")}
                onClick={() => actions.fireTrigger(trigger.id)}
                title={trigger.id}
              >
                {trigger.label}
                <small>{state.fired[trigger.id] ? "已触发" : trigger.on ?? "navigate"}</small>
              </button>
            ))}
          </>
        ) : null}

        {tab === "state" ? (
          <>
            <div className="director__section-label">flags</div>
            <pre className="director__pre">{JSON.stringify(state.flags, null, 2)}</pre>
            <div className="director__section-label">visits</div>
            <pre className="director__pre">{JSON.stringify(state.visits, null, 2)}</pre>
            <div className="director__section-label">fired</div>
            <pre className="director__pre">{JSON.stringify(Object.keys(state.fired), null, 2)}</pre>
          </>
        ) : null}
      </div>
    </aside>
  );
}
