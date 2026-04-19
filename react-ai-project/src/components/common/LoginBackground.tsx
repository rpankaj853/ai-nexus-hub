import { memo } from "react";
import FloatingLines from "@/components/FloatingLines";

const linesGradient = ["#5227FF", "#FF9FFC", "#B19EEF"];
const enabledWaves: Array<"top" | "middle" | "bottom"> = [
  "top",
  "middle",
  "bottom",
];
const bottomWavePosition = { x: 2.0, y: -0.7, rotate: -1 };

const LoginBackground = memo(function LoginBackground() {
  return (
    <div className="absolute inset-0 bg-transparent">
      <FloatingLines
        linesGradient={linesGradient}
        enabledWaves={enabledWaves}
        lineCount={5}
        lineDistance={5}
        bendRadius={5}
        bendStrength={-0.5}
        interactive={true}
        parallax={true}
        mixBlendMode="normal"
        bottomWavePosition={bottomWavePosition}
      />
    </div>
  );
});

export default LoginBackground;
