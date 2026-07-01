import Sidebar from "@/components/layout/Sidebar";
import Navbar from "@/components/layout/Navbar";
import { AuthProvider } from "@/lib/AuthContext";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-dark-bg transition-colors duration-300">
        <Sidebar />
        <div className="pl-64 flex flex-col min-h-screen">
          <Navbar />
          <main className="flex-1 p-10 animate-fade-in">
            {children}
          </main>
        </div>
      </div>
    </AuthProvider>
  );
}
