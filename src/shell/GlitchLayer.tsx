type Props = { intensity: number };

export function GlitchLayer({ intensity }: Props) {
  const strength = Math.max(0.15, Math.min(1, intensity));
  return (
    <div className="glitch" style={{ opacity: 0.3 + strength * 0.55 }} aria-hidden="true">
      <div className="glitch__scanlines" />
      <div className="glitch__rgb" style={{ animationDuration: strength > 0.7 ? "0.1s" : "0.22s" }} />
      <div className="glitch__noise" />
    </div>
  );
}
