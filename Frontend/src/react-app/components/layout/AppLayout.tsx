import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import BottomNav from "./BottomNav";

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-background pb-16 lg:pb-0">
      <Sidebar />

      <main className="min-h-screen lg:ml-72">
        <TopBar />
        <div className="p-4 md:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
