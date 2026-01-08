import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Save, MessageSquare, Plus, Trash2, Play, Loader2, Info, Wifi, WifiOff, QrCode, Power, RefreshCw, FlaskConical, Database } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { MigracaoInstancias } from "@/components/MigracaoInstancias";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

interface CustomField {
  id: string;
  key: string;
  value: string;
}

interface UazapiStatus {
  connected: boolean;
  status: string;
  profileName?: string;
  profilePic?: string;
  phone?: string;
}

export default function ConfiguracoesIntegracoes() {
  const { toast } = useToast();

  // Webhook states
  const [webhookUrl, setWebhookUrl] = useState("");
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [notificarMensagensRecebidas, setNotificarMensagensRecebidas] = useState(false);
  const [webhookMensagensRecebidas, setWebhookMensagensRecebidas] = useState("");

  // UAZAPI states
  const [uazapiUrl, setUazapiUrl] = useState("");
  const [uazapiToken, setUazapiToken] = useState("");
  const [uazapiStatus, setUazapiStatus] = useState<UazapiStatus | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [isSavingUazapi, setIsSavingUazapi] = useState(false);

  useEffect(() => {
    // Load webhook settings
    const savedUrl = localStorage.getItem("chat_webhook_url");
    if (savedUrl) {
      setWebhookUrl(savedUrl);
    } else {
      setWebhookUrl("https://webhook.overflows.io/webhook/envioMensagens");
    }

    const savedFields = localStorage.getItem("chat_webhook_custom_fields");
    if (savedFields) {
      try {
        setCustomFields(JSON.parse(savedFields));
      } catch {
        setCustomFields([]);
      }
    }

    const savedNotificar = localStorage.getItem("chat_notificar_mensagens_recebidas");
    setNotificarMensagensRecebidas(savedNotificar === "true");

    const savedWebhookRecebidas = localStorage.getItem("chat_webhook_mensagens_recebidas");
    if (savedWebhookRecebidas) {
      setWebhookMensagensRecebidas(savedWebhookRecebidas);
    }

    // Load UAZAPI settings
    const savedUazapiUrl = localStorage.getItem("uazapi_url");
    const savedUazapiToken = localStorage.getItem("uazapi_token");
    if (savedUazapiUrl) setUazapiUrl(savedUazapiUrl);
    if (savedUazapiToken) setUazapiToken(savedUazapiToken);
  }, []);

  const handleAddField = () => {
    setCustomFields(prev => [
      ...prev,
      { id: `field-${Date.now()}`, key: "", value: "" }
    ]);
  };

  const handleRemoveField = (id: string) => {
    setCustomFields(prev => prev.filter(field => field.id !== id));
  };

  const handleFieldChange = (id: string, type: "key" | "value", newValue: string) => {
    setCustomFields(prev =>
      prev.map(field =>
        field.id === id ? { ...field, [type]: newValue } : field
      )
    );
  };

  const handleSave = () => {
    setIsSaving(true);
    localStorage.setItem("chat_webhook_url", webhookUrl);
    localStorage.setItem("chat_webhook_custom_fields", JSON.stringify(customFields));
    localStorage.setItem("chat_notificar_mensagens_recebidas", notificarMensagensRecebidas.toString());
    localStorage.setItem("chat_webhook_mensagens_recebidas", webhookMensagensRecebidas);

    setTimeout(() => {
      setIsSaving(false);
      toast({
        title: "Configurações salvas",
        description: "As configurações do webhook foram atualizadas com sucesso.",
      });
    }, 500);
  };

  const handleTest = async () => {
    if (!webhookUrl.trim()) {
      toast({
        title: "URL não informada",
        description: "Informe a URL do webhook para testar.",
        variant: "destructive",
      });
      return;
    }

    setIsTesting(true);
    setTestResult(null);

    const customFieldsPayload: Record<string, string> = {};
    customFields.forEach(field => {
      if (field.key.trim()) {
        customFieldsPayload[field.key.trim()] = field.value;
      }
    });

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id_lead: "teste_id_lead",
          mensagem: "Mensagem de teste do webhook",
          instancia: "teste_instancia",
          ...customFieldsPayload
        })
      });

      if (response.ok) {
        setTestResult({
          success: true,
          message: `Webhook respondeu com sucesso (Status: ${response.status})`
        });
      } else {
        setTestResult({
          success: false,
          message: `Webhook retornou erro (Status: ${response.status})`
        });
      }
    } catch (error) {
      setTestResult({
        success: false,
        message: `Erro ao conectar: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      });
    } finally {
      setIsTesting(false);
    }
  };

  // UAZAPI Functions
  const handleSaveUazapi = () => {
    setIsSavingUazapi(true);
    localStorage.setItem("uazapi_url", uazapiUrl);
    localStorage.setItem("uazapi_token", uazapiToken);

    setTimeout(() => {
      setIsSavingUazapi(false);
      toast({
        title: "Configurações UAZAPI salvas",
        description: "URL e Token foram salvos com sucesso.",
      });
    }, 500);
  };

  const isUazapiConfigured = uazapiUrl.trim() && uazapiToken.trim();

  const checkUazapiStatus = async () => {
    if (!isUazapiConfigured) {
      toast({
        title: "Configuração incompleta",
        description: "Preencha a URL e o Token do UAZAPI primeiro.",
        variant: "destructive",
      });
      return;
    }

    setIsCheckingStatus(true);
    setQrCode(null);

    try {
      const response = await fetch(`${uazapiUrl}/status/${uazapiToken}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${uazapiToken}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUazapiStatus({
          connected: data.status === 'connected' || data.connected === true,
          status: data.status || (data.connected ? 'connected' : 'disconnected'),
          profileName: data.profileName || data.pushName || data.name,
          profilePic: data.profilePic || data.profilePicUrl,
          phone: data.phone || data.wid?.user
        });
      } else {
        setUazapiStatus({
          connected: false,
          status: 'error'
        });
        toast({
          title: "Erro ao verificar status",
          description: `Status: ${response.status}`,
          variant: "destructive",
        });
      }
    } catch (error) {
      setUazapiStatus({
        connected: false,
        status: 'error'
      });
      toast({
        title: "Erro de conexão",
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: "destructive",
      });
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const connectUazapi = async () => {
    if (!isUazapiConfigured) {
      toast({
        title: "Configuração incompleta",
        description: "Preencha a URL e o Token do UAZAPI primeiro.",
        variant: "destructive",
      });
      return;
    }

    setIsConnecting(true);
    setQrCode(null);

    try {
      const response = await fetch(`${uazapiUrl}/start/${uazapiToken}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${uazapiToken}`
        }
      });

      if (response.ok) {
        const data = await response.json();

        if (data.qrcode || data.qr) {
          const qrData = data.qrcode || data.qr;
          // Se for base64, usar diretamente, senão criar URL
          if (qrData.startsWith('data:image')) {
            setQrCode(qrData);
          } else {
            setQrCode(`data:image/png;base64,${qrData}`);
          }
          toast({
            title: "QR Code gerado",
            description: "Escaneie o QR Code com seu WhatsApp.",
          });
        } else if (data.status === 'connected' || data.connected) {
          toast({
            title: "Já conectado",
            description: "A instância já está conectada.",
          });
          checkUazapiStatus();
        } else {
          toast({
            title: "Aguardando conexão",
            description: "Verifique o status em alguns segundos.",
          });
        }
      } else {
        toast({
          title: "Erro ao conectar",
          description: `Status: ${response.status}`,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erro de conexão",
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: "destructive",
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnectUazapi = async () => {
    if (!isUazapiConfigured) return;

    setIsDisconnecting(true);

    try {
      const response = await fetch(`${uazapiUrl}/logout/${uazapiToken}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${uazapiToken}`
        }
      });

      if (response.ok) {
        setUazapiStatus({
          connected: false,
          status: 'disconnected'
        });
        setQrCode(null);
        toast({
          title: "Desconectado",
          description: "A instância foi desconectada com sucesso.",
        });
      } else {
        toast({
          title: "Erro ao desconectar",
          description: `Status: ${response.status}`,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erro de conexão",
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: "destructive",
      });
    } finally {
      setIsDisconnecting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <NavLink to="/configuracoes">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </NavLink>
        <div>
          <h1 className="text-3xl font-bold">Integrações</h1>
          <p className="text-muted-foreground mt-1">Conecte com outras ferramentas</p>
        </div>
      </div>

      <Tabs defaultValue="webhook" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="webhook" className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            Webhook
          </TabsTrigger>
          <TabsTrigger value="beta" className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4" />
            Beta
            <Badge variant="secondary" className="ml-1 text-xs">Novo</Badge>
          </TabsTrigger>
          <TabsTrigger value="migracao" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Migração Externa
          </TabsTrigger>
        </TabsList>

        {/* Webhook Tab */}
        <TabsContent value="webhook">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <MessageSquare className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">Webhook do Chat</CardTitle>
                  <CardDescription>
                    Configure a URL do webhook para envio de mensagens do chat
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="webhook-url">URL do Webhook</Label>
                <Input
                  id="webhook-url"
                  type="url"
                  placeholder="https://exemplo.com/webhook"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                />
                <p className="text-sm text-muted-foreground">
                  Esta URL será chamada sempre que uma mensagem for enviada pelo chat.
                </p>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Notificar mensagens recebidas</Label>
                    <p className="text-sm text-muted-foreground">
                      Enviar webhook quando receber mensagens do lead (não enviadas pelo CRM)
                    </p>
                  </div>
                  <Switch
                    checked={notificarMensagensRecebidas}
                    onCheckedChange={setNotificarMensagensRecebidas}
                  />
                </div>

                {notificarMensagensRecebidas && (
                  <div className="space-y-2 pl-4 border-l-2 border-primary/20">
                    <Label htmlFor="webhook-recebidas">URL do Webhook para mensagens recebidas</Label>
                    <Input
                      id="webhook-recebidas"
                      type="url"
                      placeholder="https://exemplo.com/webhook-recebidas"
                      value={webhookMensagensRecebidas}
                      onChange={(e) => setWebhookMensagensRecebidas(e.target.value)}
                    />
                    <p className="text-sm text-muted-foreground">
                      Deixe em branco para usar a mesma URL do webhook de envio
                    </p>
                  </div>
                )}

                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    As mensagens enviadas pelo CRM incluem <code className="bg-muted px-1 rounded">enviado_pelo_crm: true</code> e <code className="bg-muted px-1 rounded">origem: "chat_crm"</code> para diferenciá-las.
                  </AlertDescription>
                </Alert>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Campos Personalizados</Label>
                    <p className="text-sm text-muted-foreground">
                      Adicione variáveis extras para enviar junto com o webhook
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleAddField}>
                    <Plus className="h-4 w-4 mr-2" />
                    Adicionar
                  </Button>
                </div>

                {customFields.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic py-4 text-center border border-dashed rounded-lg">
                    Nenhum campo personalizado adicionado
                  </p>
                ) : (
                  <div className="space-y-3">
                    {customFields.map((field) => (
                      <div key={field.id} className="flex gap-3 items-start">
                        <div className="flex-1 space-y-1">
                          <Label className="text-xs text-muted-foreground">Chave</Label>
                          <Input
                            placeholder="nome_do_campo"
                            value={field.key}
                            onChange={(e) => handleFieldChange(field.id, "key", e.target.value)}
                          />
                        </div>
                        <div className="flex-1 space-y-1">
                          <Label className="text-xs text-muted-foreground">Valor</Label>
                          <Input
                            placeholder="valor"
                            value={field.value}
                            onChange={(e) => handleFieldChange(field.id, "value", e.target.value)}
                          />
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="mt-6 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => handleRemoveField(field.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {testResult && (
                <Alert variant={testResult.success ? "default" : "destructive"}>
                  <AlertDescription>
                    {testResult.message}
                  </AlertDescription>
                </Alert>
              )}

              <div className="flex gap-3">
                <Button onClick={handleSave} disabled={isSaving}>
                  <Save className="h-4 w-4 mr-2" />
                  {isSaving ? "Salvando..." : "Salvar"}
                </Button>
                <Button variant="outline" onClick={handleTest} disabled={isTesting}>
                  {isTesting ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Play className="h-4 w-4 mr-2" />
                  )}
                  {isTesting ? "Testando..." : "Testar Webhook"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Beta Tab */}
        <TabsContent value="beta" className="space-y-6">
          <Tabs defaultValue="status" className="space-y-4">
            <TabsList>
              <TabsTrigger value="status" className="flex items-center gap-2">
                {uazapiStatus?.connected ? (
                  <Wifi className="h-4 w-4 text-green-500" />
                ) : (
                  <WifiOff className="h-4 w-4" />
                )}
                Status de Conexão
              </TabsTrigger>
            </TabsList>

            <TabsContent value="status">
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <FlaskConical className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2">
                        UAZAPI
                        <Badge variant="outline" className="text-xs">Beta</Badge>
                      </CardTitle>
                      <CardDescription>
                        Configure sua instância do UAZAPI para gerenciar conexões do WhatsApp
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Configuração */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="uazapi-url">URL do UAZAPI *</Label>
                      <Input
                        id="uazapi-url"
                        type="url"
                        placeholder="https://seu-servidor.uazapi.com"
                        value={uazapiUrl}
                        onChange={(e) => setUazapiUrl(e.target.value)}
                      />
                      <p className="text-sm text-muted-foreground">
                        URL base do seu servidor UAZAPI (sem barra no final)
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="uazapi-token">Token da Instância *</Label>
                      <Input
                        id="uazapi-token"
                        type="password"
                        placeholder="seu-token-da-instancia"
                        value={uazapiToken}
                        onChange={(e) => setUazapiToken(e.target.value)}
                      />
                      <p className="text-sm text-muted-foreground">
                        Token de autenticação da sua instância (usado como ID)
                      </p>
                    </div>

                    <Button onClick={handleSaveUazapi} disabled={isSavingUazapi || !uazapiUrl.trim() || !uazapiToken.trim()}>
                      <Save className="h-4 w-4 mr-2" />
                      {isSavingUazapi ? "Salvando..." : "Salvar Configurações"}
                    </Button>
                  </div>

                  <Separator />

                  {/* Status e Controles */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-base">Status da Conexão</Label>
                      {uazapiStatus && (
                        <Badge variant={uazapiStatus.connected ? "default" : "secondary"}>
                          {uazapiStatus.connected ? (
                            <>
                              <Wifi className="h-3 w-3 mr-1" />
                              Conectado
                            </>
                          ) : (
                            <>
                              <WifiOff className="h-3 w-3 mr-1" />
                              {uazapiStatus.status === 'error' ? 'Erro' : 'Desconectado'}
                            </>
                          )}
                        </Badge>
                      )}
                    </div>

                    {uazapiStatus?.connected && uazapiStatus.profileName && (
                      <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50">
                        {uazapiStatus.profilePic && (
                          <img
                            src={uazapiStatus.profilePic}
                            alt="Profile"
                            className="h-12 w-12 rounded-full object-cover"
                          />
                        )}
                        <div>
                          <p className="font-medium">{uazapiStatus.profileName}</p>
                          {uazapiStatus.phone && (
                            <p className="text-sm text-muted-foreground">{uazapiStatus.phone}</p>
                          )}
                        </div>
                      </div>
                    )}

                    {qrCode && (
                      <div className="flex flex-col items-center gap-4 p-6 rounded-lg border bg-background">
                        <p className="text-sm text-muted-foreground">Escaneie o QR Code com seu WhatsApp</p>
                        <img
                          src={qrCode}
                          alt="QR Code"
                          className="h-64 w-64 rounded-lg"
                        />
                        <Button variant="outline" size="sm" onClick={checkUazapiStatus}>
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Verificar Conexão
                        </Button>
                      </div>
                    )}

                    {!isUazapiConfigured && (
                      <Alert>
                        <Info className="h-4 w-4" />
                        <AlertDescription>
                          Preencha a URL e o Token acima para habilitar as funcionalidades de conexão.
                        </AlertDescription>
                      </Alert>
                    )}

                    <div className="flex flex-wrap gap-3">
                      <Button
                        variant="outline"
                        onClick={checkUazapiStatus}
                        disabled={!isUazapiConfigured || isCheckingStatus}
                      >
                        {isCheckingStatus ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4 mr-2" />
                        )}
                        {isCheckingStatus ? "Verificando..." : "Verificar Status"}
                      </Button>

                      <Button
                        onClick={connectUazapi}
                        disabled={!isUazapiConfigured || isConnecting}
                        variant={uazapiStatus?.connected ? "outline" : "default"}
                      >
                        {isConnecting ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <QrCode className="h-4 w-4 mr-2" />
                        )}
                        {isConnecting ? "Conectando..." : "Conectar via QR Code"}
                      </Button>

                      {uazapiStatus?.connected && (
                        <Button
                          variant="destructive"
                          onClick={disconnectUazapi}
                          disabled={isDisconnecting}
                        >
                          {isDisconnecting ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <Power className="h-4 w-4 mr-2" />
                          )}
                          {isDisconnecting ? "Desconectando..." : "Desconectar"}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* Migracao Tab */}
        <TabsContent value="migracao">
          <MigracaoInstancias />
        </TabsContent>
      </Tabs>
    </div>
  );
}
