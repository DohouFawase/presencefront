import { EmployeeAuthGuard } from "@/components/employee-auth-guard";
import { EmployeeNavbar } from "@/components/employee-navbar";
import { EmployeeSidebar } from "@/components/employee-sidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";

export default function EmployeeLayout({
  children,
}: LayoutProps<"/employee">) {
  return (
    <EmployeeAuthGuard>
      <TooltipProvider>
        <SidebarProvider defaultOpen>
          <EmployeeSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <EmployeeNavbar />
            <div className="min-w-0 flex-1">{children}</div>
          </div>
        </SidebarProvider>
      </TooltipProvider>
    </EmployeeAuthGuard>
  );
}
