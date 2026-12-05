import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { message: string | null };

/**
 * A broken scene must never take the shell down with it: if the page unmounts,
 * so do the keyboard listeners that let the director recover (F10 / F2).
 */
export class SiteBoundary extends Component<Props, State> {
  state: State = { message: null };

  static getDerivedStateFromError(error: unknown): State {
    return { message: error instanceof Error ? error.message : String(error) };
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error("[site] render failed", error, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.message) {
      return (
        <div className="crash">
          <div className="crash__card">
            <h1>这个页面崩溃了</h1>
            <p>BLOCKNET_RENDER_FAILURE</p>
            <pre>{this.state.message}</pre>
            <p className="crash__hint">按 F10 重置进度，或换一个地址。</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
