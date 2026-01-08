import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, Loader2, Send, Check, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface CustomField {
  key: string;
  value: string;
}

interface WebhookConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  instanceId: string;
  instanceName: string;
  webhookUrl: string | null;
  webhookCamposPersonalizados: CustomField[];
  webhookAtivo: boolean;
  onSave: () => void;
}

export function WebhookConfigDialog({
  open,
  onOpenChange,
  instanceId,
  instanceName,
  webhookUrl: initialUrl,
  webhookCamposPersonalizados: initialCampos,
  webhookAtivo: initialAtivo,
  onSave,
}: WebhookConfigDialogProps) {
  const { toast } = useToast();
  const [url, setUrl] = useState(initialUrl || "");
  const [campos, setCampos] = useState<CustomField[]>(initialCampos || []);
  const [ativo, setAtivo] = useState(initialAtivo);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<"success" | "error" | null>(null);

  // Reset state when dialog opens
  useEffect(() => {
    if (open) {
      setUrl(initialUrl || "");
      setCampos(initialCampos || []);
      setAtivo(initialAtivo);
      setTestResult(null);
    }
  }, [open, initialUrl, initialCampos, initialAtivo]);

  const handleAddField = () => {
    setCampos([...campos, { key: "", value: "" }]);
  };

  const handleRemoveField = (index: number) => {
    setCampos(campos.filter((_, i) => i !== index));
  };

  const handleFieldChange = (index: number, field: "key" | "value", value: string) => {
    const newCampos = [...campos];
    newCampos[index][field] = value;
    setCampos(newCampos);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Filter empty fields
      const validCampos = campos.filter(c => c.key.trim() && c.value.trim());
      
      const { error } = await supabase
        .from("instancias")
        .update({
          webhook_url: url.trim() || null,
          webhook_campos_personalizados: validCampos as unknown as null,
          webhook_ativo: ativo,
        })
        .eq("id", instanceId);

      if (error) throw error;

      toast({
        title: "Webhook salvo",
        description: "Configuração de webhook atualizada com sucesso.",
      });
      onSave();
      onOpenChange(false);
    } catch (error) {
      console.error("Erro ao salvar webhook:", error);
      toast({
        title: "Erro ao salvar",
        description: error instanceof Error ? error.message : "Erro desconhecido",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTest = async () => {
    if (!url.trim()) {
      toast({
        title: "URL necessária",
        description: "Preencha a URL do webhook para testar.",
        variant: "destructive",
      });
      return;
    }

    setIsTesting(true);
    setTestResult(null);

    try {
      // Create test payload
      const validCampos = campos.filter(c => c.key.trim() && c.value.trim());
      const testPayload: Record<string, unknown> = {
        evento: "teste",
        mensagem: "Teste de conexão do webhook",
        instancia: instanceName,
        criada_em: new Date().toISOString(),
        teste: true,
      };

      // Add custom fields
      for (const campo of validCampos) {
        testPayload[campo.key] = campo.value;
      }

      const response = await fetch(url.trim(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(testPayload),
      });

      if (response.ok) {
        setTestResult("success");
        toast({
          title: "Teste bem-sucedido",
          description: "O webhook respondeu corretamente.",
        });
      } else {
        setTestResult("error");
        toast({
          title: "Erro no teste",
          description: `O webhook retornou status ${response.status}`,
          variant: "destructive",
        });
      }
    } catch (error) {
      setTestResult("error");
      toast({
        title: "Erro ao testar",
        description: error instanceof Error ? error.message : "Não foi possível conectar ao webhook",
        variant: "destructive",
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Webhook Externo</DialogTitle>
          <DialogDescription>
            Configure o webhook para a instância <strong>{instanceName}</strong>. 
            Mensagens recebidas serão enviadas para esta URL.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Toggle Ativo */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Webhook Ativo</Label>
              <p className="text-sm text-muted-foreground">
                Ativar envio de eventos para o webhook
              </p>
            </div>
            <Switch checked={ativo} onCheckedChange={setAtivo} />
          </div>

          {/* URL do Webhook */}
          <div className="space-y-2">
            <Label htmlFor="webhook-url">URL do Webhook</Label>
            <div className="flex gap-2">
              <Input
                id="webhook-url"
                type="url"
                placeholder="https://seu-webhook.com/endpoint"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="flex-1"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={handleTest}
                disabled={isTesting || !url.trim()}
                className="shrink-0"
              >
                {isTesting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : testResult === "success" ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : testResult === "error" ? (
                  <X className="h-4 w-4 text-destructive" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Exemplo: n8n, Make, Zapier ou qualquer endpoint HTTP
            </p>
          </div>

          {/* Campos Personalizados */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Campos Personalizados</Label>
              <Button variant="ghost" size="sm" onClick={handleAddField}>
                <Plus className="h-4 w-4 mr-1" />
                Adicionar
              </Button>
            </div>
            
            {campos.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-2">
                Nenhum campo personalizado
              </p>
            ) : (
              <div className="space-y-2">
                {campos.map((campo, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      placeholder="Chave"
                      value={campo.key}
                      onChange={(e) => handleFieldChange(index, "key", e.target.value)}
                      className="flex-1"
                    />
                    <Input
                      placeholder="Valor"
                      value={campo.value}
                      onChange={(e) => handleFieldChange(index, "value", e.target.value)}
                      className="flex-1"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveField(index)}
                      className="shrink-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Estes campos serão incluídos em cada payload enviado ao webhook
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Salvando...
              </>
            ) : (
              "Salvar"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
