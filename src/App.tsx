import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AuthProvider } from "./hooks/useAuth";
import { ProtectedRoute } from "./components/ProtectedRoute";
import Chat from "./pages/Chat";
import Contatos from "./pages/Contatos";
import ConfiguracoesIntegracoes from "./pages/ConfiguracoesIntegracoes";
import IntegracoesUazapi from "./pages/IntegracoesUazapi";
import Auth from "./pages/Auth";
import AceitarConvite from "./pages/AceitarConvite";
import NotFound from "./pages/NotFound";
import WebhookLogs from "./pages/WebhookLogs";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/aceitar-convite" element={<AceitarConvite />} />
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Routes>
                      <Route path="/" element={<Navigate to="/chat" replace />} />
                      <Route path="/chat" element={<Chat />} />
                      <Route path="/contatos" element={<Contatos />} />
                      <Route path="/integracoes/uazapi" element={<IntegracoesUazapi />} />
                      <Route path="/configuracoes/integracoes" element={<ConfiguracoesIntegracoes />} />
                      <Route path="/integracoes/webhook-logs" element={<WebhookLogs />} />
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Layout>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
