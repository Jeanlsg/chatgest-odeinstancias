import React, { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

const senhaSchema = z.object({
  novaSenha: z.string().min(6, "Senha deve ter no mínimo 6 caracteres").max(100),
  confirmarSenha: z.string(),
}).refine((data) => data.novaSenha === data.confirmarSenha, {
  message: "As senhas não coincidem",
  path: ["confirmarSenha"],
});

interface TrocarSenhaDialogProps {
  open: boolean;
  primeiroAcesso: boolean;
}

export function TrocarSenhaDialog({ open, primeiroAcesso }: TrocarSenhaDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [senhas, setSenhas] = useState({ novaSenha: "", confirmarSenha: "" });

  const handleTrocarSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const validated = senhaSchema.parse(senhas);
      setLoading(true);

      // Atualizar senha
      const { error: updateError } = await supabase.auth.updateUser({
        password: validated.novaSenha,
      });

      if (updateError) throw updateError;

      // Marcar que não é mais primeiro acesso
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error: profileError } = await supabase
          .from("profiles")
          .update({ 
            primeiro_acesso: false,
            senha_provisoria: false 
          })
          .eq("id", user.id);

        if (profileError) throw profileError;
      }

      toast({
        title: "Senha alterada com sucesso!",
        description: "Você já pode usar sua nova senha.",
      });

      // Recarregar a página para refletir as mudanças
      window.location.reload();
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          variant: "destructive",
          title: "Erro de validação",
          description: error.errors[0].message,
        });
      } else {
        toast({
          variant: "destructive",
          title: "Erro ao trocar senha",
          description: (error as Error).message,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={primeiroAcesso ? () => {} : undefined}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {primeiroAcesso ? "Defina sua senha" : "Trocar senha"}
          </DialogTitle>
          <DialogDescription>
            {primeiroAcesso 
              ? "Por segurança, defina uma nova senha antes de continuar."
              : "Digite sua nova senha abaixo."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleTrocarSenha} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nova-senha">Nova Senha</Label>
            <Input
              id="nova-senha"
              type="password"
              placeholder="Mínimo 6 caracteres"
              value={senhas.novaSenha}
              onChange={(e) => setSenhas({ ...senhas, novaSenha: e.target.value })}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmar-senha">Confirmar Senha</Label>
            <Input
              id="confirmar-senha"
              type="password"
              placeholder="Repita a senha"
              value={senhas.confirmarSenha}
              onChange={(e) => setSenhas({ ...senhas, confirmarSenha: e.target.value })}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Salvando..." : "Confirmar"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
