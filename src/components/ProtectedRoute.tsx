import { ReactNode, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { TrocarSenhaDialog } from "./TrocarSenhaDialog";

interface ProtectedRouteProps {
  children: ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [primeiroAcesso, setPrimeiroAcesso] = useState(false);
  const [checkingProfile, setCheckingProfile] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      checkPrimeiroAcesso();
    }
  }, [user]);

  const checkPrimeiroAcesso = async () => {
    try {
      const { data } = await supabase
        .from("profiles")
        .select("primeiro_acesso, senha_provisoria")
        .eq("id", user?.id)
        .single();

      if (data && (data.primeiro_acesso || data.senha_provisoria)) {
        setPrimeiroAcesso(true);
      }
    } catch (error) {
      console.error("Erro ao verificar primeiro acesso:", error);
    } finally {
      setCheckingProfile(false);
    }
  };

  if (loading || checkingProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <>
      <TrocarSenhaDialog open={primeiroAcesso} primeiroAcesso={primeiroAcesso} />
      {children}
    </>
  );
}
