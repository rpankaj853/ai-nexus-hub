import LightRays from "@/components/LightRays";

export default function LightRaysBackground() {
  return (
    <div className="absolute inset-0 z-0">
      <LightRays
        raysOrigin="top-center"
        raysColor="#a78bfa"
        raysSpeed={1}
        lightSpread={0.4}
        rayLength={3}
        followMouse={true}
        mouseInfluence={0.15}
        pulsating={false}
        fadeDistance={1.2}
        saturation={1.2}
      />
    </div>
  );
}
