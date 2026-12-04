import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AdminAuthGuard } from "@/components/admin-auth-guard";
import { AdminNavbar } from "@/components/admin-navbar";
import { AdminRealtimeNotifications } from "@/components/admin-realtime-notifications";
import { AdminSidebar } from "@/components/admin-sidebar";
import { ReduxProvider } from "@/provider/redux-provider";
import { SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Administration | Présence",
  description: "Espace d’administration de la gestion des présences.",
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ReduxProvider>
          <AdminAuthGuard>
            <AdminRealtimeNotifications />
            <TooltipProvider>
              <SidebarProvider defaultOpen>
                <AdminSidebar />
                <div className="flex min-w-0 flex-1 flex-col">
                  <AdminNavbar />
                  <div className="min-w-0 flex-1">{children}</div>
                </div>
              </SidebarProvider>
            </TooltipProvider>
          </AdminAuthGuard>
        </ReduxProvider>
      </body>
    </html>
  );
}
