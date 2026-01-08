import { MessageSquare, Users, Settings, LogOut, Sun, Moon, Zap, ChevronDown, Smartphone, User } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "next-themes";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useState, useEffect } from "react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";

const mainItems = [
  { title: "Chat", url: "/chat", icon: MessageSquare },
  { title: "Contatos", url: "/contatos", icon: Users },
];

const integracoesSubItems = [
  { title: "WhatsApp UAZAPI", url: "/integracoes/uazapi", icon: Smartphone },
];

const configSubItems = [
  { title: "Integrações", url: "/configuracoes/integracoes", icon: Zap },
];

import { usePinnedChats } from "@/hooks/usePinnedChats";

export function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const { signOut } = useAuth();
  const { unreadCount } = useNotifications();
  const { theme, setTheme } = useTheme();
  const { pinnedChats } = usePinnedChats();

  // Listen for updates from other components
  const [_, setTick] = useState(0);
  useEffect(() => {
    const handleUpdate = () => setTick(t => t + 1);
    window.addEventListener("pinned_chats_updated", handleUpdate);
    return () => window.removeEventListener("pinned_chats_updated", handleUpdate);
  }, []);

  const isConfigRoute = location.pathname.startsWith("/configuracoes");
  const isIntegracoesRoute = location.pathname.startsWith("/integracoes");

  const [configOpen, setConfigOpen] = useState(isConfigRoute);
  const [integracoesOpen, setIntegracoesOpen] = useState(isIntegracoesRoute);

  useEffect(() => {
    if (isConfigRoute) setConfigOpen(true);
    if (isIntegracoesRoute) setIntegracoesOpen(true);
  }, [isConfigRoute, isIntegracoesRoute]);

  return (
    <Sidebar
      className={state === "collapsed" ? "w-16" : "w-64"}
      collapsible="icon"
    >
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === "/"}
                      className="hover:bg-accent/50 transition-colors relative"
                      activeClassName="bg-accent text-accent-foreground font-medium"
                    >
                      <item.icon className="h-5 w-5" />
                      {state === "expanded" && <span>{item.title}</span>}
                      {item.url === "/notificacoes" && unreadCount > 0 && (
                        <Badge
                          variant="destructive"
                          className="ml-auto h-5 min-w-5 px-1 flex items-center justify-center text-xs"
                        >
                          {unreadCount}
                        </Badge>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}

              {/* Pinned Chats */}
              {pinnedChats.length > 0 && (
                <>
                  <div className="my-2 px-4">
                    <div className="h-[1px] bg-border" />
                  </div>
                  {state === "expanded" && <div className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Atalhos</div>}
                  {pinnedChats.map((chat) => (
                    <SidebarMenuItem key={chat.id}>
                      <SidebarMenuButton asChild>
                        <a
                          href={`/chat?instance_id=${chat.id}`}
                          className="hover:bg-accent/50 transition-colors cursor-pointer"
                          onClick={(e) => {
                            e.preventDefault();
                            // Manually handle navigation to force reload or context switch if needed
                            // But query param change should trigger effect in Chat.tsx
                            window.location.href = `/chat?instance_id=${chat.id}`;
                          }}
                        >
                          <MessageSquare className="h-4 w-4 text-primary" />
                          {state === "expanded" && <span>{chat.name}</span>}
                        </a>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </>
              )}

              {/* Integrações com submenu */}
              <Collapsible open={integracoesOpen} onOpenChange={setIntegracoesOpen}>
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton
                      className={`hover:bg-accent/50 transition-colors cursor-pointer w-full ${isIntegracoesRoute ? "bg-accent text-accent-foreground font-medium" : ""
                        }`}
                    >
                      <Zap className="h-5 w-5" />
                      {state === "expanded" && (
                        <>
                          <span className="flex-1">Integrações</span>
                          <ChevronDown className={`h-4 w-4 transition-transform ${integracoesOpen ? "rotate-180" : ""}`} />
                        </>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  {state === "expanded" && (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {integracoesSubItems.map((subItem) => (
                          <SidebarMenuSubItem key={subItem.url}>
                            <SidebarMenuSubButton asChild>
                              <NavLink
                                to={subItem.url}
                                className="hover:bg-accent/50 transition-colors"
                                activeClassName="bg-accent text-accent-foreground font-medium"
                              >
                                <subItem.icon className="h-4 w-4" />
                                <span>{subItem.title}</span>
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  )}
                </SidebarMenuItem>
              </Collapsible>

              {/* Configurações com submenu */}
              <Collapsible open={configOpen} onOpenChange={setConfigOpen}>
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton
                      className={`hover:bg-accent/50 transition-colors cursor-pointer w-full ${isConfigRoute ? "bg-accent text-accent-foreground font-medium" : ""
                        }`}
                    >
                      <Settings className="h-5 w-5" />
                      {state === "expanded" && (
                        <>
                          <span className="flex-1">Configurações</span>
                          <ChevronDown className={`h-4 w-4 transition-transform ${configOpen ? "rotate-180" : ""}`} />
                        </>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  {state === "expanded" && (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {configSubItems.map((subItem) => (
                          <SidebarMenuSubItem key={subItem.url}>
                            <SidebarMenuSubButton asChild>
                              <NavLink
                                to={subItem.url}
                                className="hover:bg-accent/50 transition-colors"
                                activeClassName="bg-accent text-accent-foreground font-medium"
                              >
                                <subItem.icon className="h-4 w-4" />
                                <span>{subItem.title}</span>
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  )}
                </SidebarMenuItem>
              </Collapsible>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="hover:bg-accent/50 transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
              {state === "expanded" && <span>{theme === "dark" ? "Modo Claro" : "Modo Escuro"}</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <NavLink
                to="/minha-conta"
                className="hover:bg-accent/50 transition-colors"
                activeClassName="bg-accent text-accent-foreground font-medium"
              >
                <User className="h-5 w-5" />
                {state === "expanded" && <span>Minha Conta</span>}
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={signOut} className="hover:bg-destructive/10 hover:text-destructive transition-colors cursor-pointer">
              <LogOut className="h-5 w-5" />
              {state === "expanded" && <span>Sair</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
