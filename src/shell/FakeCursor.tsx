import { useEffect, useState } from "react";

export function FakeCursor() {
  const [pos, setPos] = useState({ x: -100, y: -100 });

  useEffect(() => {
    const onMove = (event: MouseEvent) => setPos({ x: event.clientX, y: event.clientY });
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return <div className="fake-cursor" style={{ left: pos.x, top: pos.y }} aria-hidden="true" />;
}
