import type { Overlay as OverlayModel } from "../engine/types";

type Props = { overlay: OverlayModel; token: number };

export function Overlay({ overlay, token }: Props) {
  if (overlay.kind === "black") {
    return (
      <div className="overlay overlay--black" key={token}>
        <p>{overlay.body}</p>
      </div>
    );
  }
  return (
    <div className="overlay overlay--message" key={token}>
      <div className="overlay__card">
        {overlay.title ? <h2>{overlay.title}</h2> : null}
        {overlay.body ? <p>{overlay.body}</p> : null}
      </div>
    </div>
  );
}
