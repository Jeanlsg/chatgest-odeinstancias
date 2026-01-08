import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const cadastroSchema = z.object({
  nome: z.string().min(2, "Nome deve ter no mínimo 2 caracteres").max(100),
  password: z.string().min(6, "Senha deve ter no mínimo 6 caracteres").max(100),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "As senhas não coincidem",
  path: ["confirmPassword"],
});

export default function AceitarConvite() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(false);
  const [validando, setValidando] = useState(true);
  const [conviteValido, setConviteValido] = useState(false);
  const [email, setEmail] = useState("");
  const [idCliente, setIdCliente] = useState<number | null>(null);
  const [role, setRole] = useState<"admin" | "user">("user");
  
  const [dados, setDados] = useState({
    nome: "",
    password: "",
    confirmPassword: "",
  });

  useEffect(() => {
    validarConvite();
  }, []);

  const validarConvite = async () => {
    const token = searchParams.get("token");
    
    if (!token) {
      toast({
        variant: "destructive",
        title: "Link inválido",
        description: "Este link de convite não é válido.",
      });
      setValidando(false);
      return;
    }

    try {
      const { data: convite, error } = await supabase
        .from("convites")
        .select("email, id_cliente, role, expira_em, aceito")
        .eq("token", token)
        .maybeSingle();

      if (error || !convite) {
        throw new Error("Convite não encontrado");
      }

      if (convite.aceito) {
        throw new Error("Este convite já foi utilizado");
      }

      if (new Date(convite.expira_em) < new Date()) {
        throw new Error("Este convite expirou");
      }

      setEmail(convite.email);
      setIdCliente(convite.id_cliente);
      setRole(convite.role as "admin" | "user");
      setConviteValido(true);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Convite inválido",
        description: error.message,
      });
      setConviteValido(false);
    } finally {
      setValidando(false);
    }
  };

  const handleCadastro = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const validated = cadastroSchema.parse(dados);
      setLoading(true);

      // Criar usuário
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email,
        password: validated.password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            nome: validated.nome,
          },
        },
      });

      if (signUpError) throw signUpError;
      if (!authData.user) throw new Error("Erro ao criar usuário");

      // Atualizar perfil com id_cliente
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          id_cliente: idCliente,
          primeiro_acesso: false,
        })
        .eq("id", authData.user.id);

      if (profileError) throw profileError;

      // Criar role
      const { error: roleError } = await supabase
        .from("user_roles")
        .insert({
          user_id: authData.user.id,
          role: role,
        });

      if (roleError) throw roleError;

      // Marcar convite como aceito
      const token = searchParams.get("token");
      await supabase
        .from("convites")
        .update({ aceito: true })
        .eq("token", token);

      toast({
        title: "Conta criada com sucesso!",
        description: "Você será redirecionado...",
      });

      // Fazer login automático
      await supabase.auth.signInWithPassword({
        email,
        password: validated.password,
      });

      setTimeout(() => navigate("/"), 1000);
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
          title: "Erro ao criar conta",
          description: (error as Error).message,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  if (validando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Validando convite...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!conviteValido) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-center">Convite Inválido</CardTitle>
          </CardHeader>
          <CardContent>
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Este link de convite não é válido ou já expirou.
              </AlertDescription>
            </Alert>
            <Button 
              className="w-full mt-4" 
              onClick={() => navigate("/auth")}
            >
              Ir para Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl text-center">Aceitar Convite</CardTitle>
          <CardDescription className="text-center">
            Complete seu cadastro para acessar o sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCadastro} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                disabled
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nome">Nome Completo</Label>
              <Input
                id="nome"
                type="text"
                placeholder="Seu nome"
                value={dados.nome}
                onChange={(e) => setDados({ ...dados, nome: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="Mínimo 6 caracteres"
                value={dados.password}
                onChange={(e) => setDados({ ...dados, password: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">Confirmar Senha</Label>
              <Input
                id="confirm"
                type="password"
                placeholder="Repita a senha"
                value={dados.confirmPassword}
                onChange={(e) => setDados({ ...dados, confirmPassword: e.target.value })}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Criando conta..." : "Criar Conta"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
