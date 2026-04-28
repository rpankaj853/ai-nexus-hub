import { Outlet } from "react-router-dom";
import LightRaysBackground from "@/components/common/LightRaysBackground";

export default function ChatrazeLayout() {
  return (
    <div className="relative flex h-screen overflow-hidden bg-[#09090b]">
      <LightRaysBackground />
      <div className="relative z-10 flex flex-1 w-full h-full">
        <Outlet />
      </div>
    </div>
  );
}
