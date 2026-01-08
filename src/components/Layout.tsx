import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { InstanceSelector } from "@/components/InstanceSelector";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />

        <main className="flex-1 overflow-auto">
          <div className="p-2 flex items-center justify-between">
            <SidebarTrigger className="mb-4" />
            <div className="mr-8 mb-4">
              <InstanceSelector />
            </div>
          </div>
          <div className="px-8 pb-8">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
