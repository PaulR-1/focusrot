/** Sits where the camera video sits, while the mouse stands in for the eyes. The box is the safe area. */
export default function DemoStage() {
  return (
    <div className="demo-stage">
      <div className="demo-box" />
      <p className="demo-label">Demo: your mouse is your eyes. Keep it in the box.</p>
    </div>
  );
}
