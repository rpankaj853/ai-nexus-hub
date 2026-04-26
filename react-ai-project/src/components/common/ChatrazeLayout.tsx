import { Outlet } from "react-router-dom";
import LoginBackground from "@/components/common/LoginBackground";

export default function ChatrazeLayout() {
  return (
    <div className="relative flex h-screen overflow-hidden bg-transparent">
      <LoginBackground />
      <Outlet />
    </div>
  );
}
