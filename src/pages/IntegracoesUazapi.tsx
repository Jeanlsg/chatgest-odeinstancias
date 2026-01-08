import { useState, useEffect } from "react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Save, Wifi, WifiOff, QrCode, Power, RefreshCw, Loader2, Info, Smartphone, Copy, Check, Webhook, FileText, Settings2, ChevronDown, Users, GitBranch } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NavLink } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { WebhookConfigDialog } from "@/components/WebhookConfigDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface UazapiStatus {
  connected: boolean;
  status: string;
  profileName?: string;
  profilePic?: string;
  phone?: string;
}

const WEBHOOK_URL = "https://drmwvxpsviwdqnibxsga.supabase.co/functions/v1/uazapi-webhook";

function WebhookUrlSection() {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(WEBHOOK_URL);
      setCopied(true);
      toast({
        title: "URL copiada!",
        description: "A URL do webhook foi copiada para a área de transferência.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "Erro ao copiar",
        description: "Não foi possível copiar a URL.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Webhook className="h-4 w-4 text-primary" />
        <Label className="text-base">URL do Webhook</Label>
      </div>
      <p className="text-sm text-muted-foreground">
        Configure esta URL no painel do UAZAPI para receber mensagens e atualizações de status.
      </p>
      <div className="flex gap-2">
        <Input
          value={WEBHOOK_URL}
          readOnly
          className="font-mono text-xs"
        />
        <Button
          variant="outline"
          size="icon"
          onClick={handleCopy}
          className="shrink-0"
        >
          {copied ? (
            <Check className="h-4 w-4 text-green-500" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </Button>
      </div>
      <div className="flex items-center justify-between">
        <Alert className="flex-1">
          <Info className="h-4 w-4" />
          <AlertDescription>
            Esta URL recebe eventos de mensagens, status de conexão e atualizações de entrega.
          </AlertDescription>
        </Alert>
        <NavLink to="/integracoes/webhook-logs">
          <Button variant="outline" size="sm" className="ml-3">
            <FileText className="h-4 w-4 mr-2" />
            Ver Logs
          </Button>
        </NavLink>
      </div>
    </div>
  );
}

export default function IntegracoesUazapi() {
  const { toast } = useToast();
  const { user } = useAuth();

  const [uazapiUrl, setUazapiUrl] = useState("");
  const [uazapiToken, setUazapiToken] = useState("");
  const [instanceId, setInstanceId] = useState<string | null>(null);
  const [instanceName, setInstanceName] = useState("");
  const [uazapiStatus, setUazapiStatus] = useState<UazapiStatus | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [isSavingUazapi, setIsSavingUazapi] = useState(false);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);
  const [lastCheckDisplay, setLastCheckDisplay] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [isDevModeOpen, setIsDevModeOpen] = useState(false);
  const [allInstances, setAllInstances] = useState<Array<{
    id: string;
    name: string | null;
    token: string | null;
    server_url: string | null;
    profile_name: string | null;
    status: string | null;
    id_funil: number | null;
    webhook_url: string | null;
    webhook_campos_personalizados: Array<{ key: string; value: string }> | null;
    webhook_ativo: boolean | null;
  }>>([]);
  const [webhookDialogOpen, setWebhookDialogOpen] = useState(false);
  const [funis, setFunis] = useState<Array<{ id: number; nome: string }>>([]);

  // Carregar todas as instâncias e a configuração preferida
  useEffect(() => {
    const loadConfig = async () => {
      if (!user) {
        setIsLoading(false);
        return;
      }

      try {
        // Buscar todas as instâncias do cliente com campos de webhook
        const { data: instances, error: instancesError } = await supabase
          .from('instancias')
          .select('id, name, token, server_url, profile_name, status, id_funil, webhook_url, webhook_campos_personalizados, webhook_ativo')
          .order('id', { ascending: true });

        if (!instancesError && instances) {
          // Cast webhook_campos_personalizados to the expected type
          const typedInstances = instances.map(i => ({
            ...i,
            webhook_campos_personalizados: (i.webhook_campos_personalizados as Array<{ key: string; value: string }> | null) || []
          }));
          setAllInstances(typedInstances);
        }

        // Buscar funis disponíveis
        const { data: funisData } = await supabase
          .from('funis')
          .select('id, nome')
          .order('nome');

        if (funisData) {
          setFunis(funisData);
        }

        // Verificar se há um token salvo no localStorage
        const savedToken = localStorage.getItem('uazapi_preferred_token');

        let selectedInstance = null;

        if (savedToken && instances) {
          // Buscar a instância pelo token salvo
          selectedInstance = instances.find(i => i.token === savedToken);
        }

        // Se não encontrou pelo token salvo, usar a primeira instância
        if (!selectedInstance && instances && instances.length > 0) {
          selectedInstance = instances[0];
        }

        if (selectedInstance) {
          setInstanceId(selectedInstance.id);
          setInstanceName(selectedInstance.name || '');
          setUazapiUrl(selectedInstance.server_url || '');
          setUazapiToken(selectedInstance.token || '');
          // Salvar no localStorage para manter consistência
          if (selectedInstance.token) {
            localStorage.setItem('uazapi_preferred_token', selectedInstance.token);
          }
        }
      } catch (error) {
        console.error('Erro ao carregar configurações:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadConfig();
  }, [user]);

  // Função para trocar de instância
  const handleInstanceChange = (selectedId: string) => {
    const selected = allInstances.find(i => i.id === selectedId);
    if (selected) {
      setInstanceId(selected.id);
      setInstanceName(selected.name || '');
      setUazapiUrl(selected.server_url || '');
      setUazapiToken(selected.token || '');
      setUazapiStatus(null);
      setQrCode(null);

      if (selected.token) {
        localStorage.setItem('uazapi_preferred_token', selected.token);
      }

      toast({
        title: "Instância alterada",
        description: `Agora usando: ${selected.profile_name || selected.name || 'Instância sem nome'}`,
      });
    }
  };

  const handleFunilChange = async (funilId: string) => {
    if (!instanceId) return;

    const newFunilId = funilId === 'none' ? null : parseInt(funilId);

    try {
      const { error } = await supabase
        .from('instancias')
        .update({ id_funil: newFunilId })
        .eq('id', instanceId);

      if (error) throw error;

      setAllInstances(prev =>
        prev.map(i => i.id === instanceId ? { ...i, id_funil: newFunilId } : i)
      );

      toast({
        title: "Funil atualizado",
        description: newFunilId
          ? `Novos leads serão adicionados ao funil selecionado.`
          : "Novos leads não serão vinculados a nenhum funil.",
      });
    } catch (error) {
      console.error('Erro ao atualizar funil:', error);
      toast({
        title: "Erro ao atualizar funil",
        description: "Não foi possível atualizar o funil da instância.",
        variant: "destructive",
      });
    }
  };

  const isUazapiConfigured = uazapiUrl.trim() && uazapiToken.trim();

  // Verificar status automaticamente a cada 1 segundo para maior precisão
  useEffect(() => {
    if (!uazapiUrl.trim() || !uazapiToken.trim()) return;

    // Variável para rastrear estado anterior e evitar notificações repetidas
    let wasConnected: boolean | null = null;
    let hasNotifiedDisconnection = false;

    const checkStatus = async () => {
      try {
        const response = await fetch(`${uazapiUrl}/instance/status`, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'token': uazapiToken
          }
        });

        if (response.ok) {
          const data = await response.json();
          // A API retorna: { instance: { status, profileName, profilePicUrl, owner }, status: { connected } }
          // Verificar se o status é exatamente "connected"
          const isConnected = data.instance?.status === 'connected';
          const apiInstanceId = data.instance?.id;
          const apiToken = data.instance?.token;

          // Detectar queda de conexão (era conectado e agora não está)
          if (wasConnected === true && !isConnected && !hasNotifiedDisconnection) {
            hasNotifiedDisconnection = true;
            toast({
              title: "⚠️ Conexão perdida!",
              description: "A conexão com o WhatsApp foi interrompida. Reconecte para continuar enviando mensagens.",
              variant: "destructive",
              duration: 10000, // Manter por 10 segundos
            });
          }

          // Se reconectou, resetar flag de notificação
          if (isConnected) {
            hasNotifiedDisconnection = false;
          }

          // Atualizar estado anterior
          wasConnected = isConnected;

          // Sincronizar dados com Supabase (apenas a cada 5 segundos para não sobrecarregar)
          const now = Date.now();
          const lastSync = parseInt(localStorage.getItem('uazapi_last_sync') || '0');
          const shouldSync = now - lastSync > 5000;

          if (shouldSync && user && apiToken) {
            localStorage.setItem('uazapi_last_sync', String(now));
            try {
              const { data: profile } = await supabase
                .from('profiles')
                .select('id_cliente')
                .eq('id', user.id)
                .maybeSingle();

              if (profile?.id_cliente) {
                // Usar o token que o USUÁRIO digitou, não o da API
                const tokenToUse = uazapiToken;

                // Verificar se instância existe pelo token que o usuário digitou
                const { data: existingInstance } = await supabase
                  .from('instancias')
                  .select('id, token')
                  .eq('token', tokenToUse)
                  .maybeSingle();

                const instanceData = {
                  server_url: uazapiUrl,
                  token: tokenToUse,
                  status: data.instance?.status || 'disconnected',
                  profile_name: data.instance?.profileName,
                  profile_pic: data.instance?.profilePicUrl,
                  owner: data.instance?.owner,
                  name: data.instance?.name || 'UAZAPI',
                  id_cliente: profile.id_cliente
                };

                if (existingInstance) {
                  // Atualizar instância existente com mesmo token
                  await supabase
                    .from('instancias')
                    .update(instanceData)
                    .eq('id', existingInstance.id);
                  setInstanceId(existingInstance.id);
                } else {
                  // Criar nova instância para o novo token
                  const newId = apiInstanceId || crypto.randomUUID();
                  await supabase
                    .from('instancias')
                    .insert({ id: newId, ...instanceData });
                  setInstanceId(newId);
                }
              }
            } catch (error) {
              console.error('Erro ao sincronizar com Supabase:', error);
            }
          }

          setUazapiStatus({
            connected: isConnected,
            status: data.instance?.status || 'disconnected',
            profileName: data.instance?.profileName || data.instance?.name,
            profilePic: data.instance?.profilePicUrl,
            phone: data.instance?.owner
          });
          setLastCheck(new Date());
        }
      } catch (error) {
        console.error('Erro ao verificar status:', error);
      }
    };

    // Verificar imediatamente
    checkStatus();

    // Verificar a cada 1 segundo para maior precisão
    const statusInterval = setInterval(checkStatus, 1000);

    return () => clearInterval(statusInterval);
  }, [uazapiUrl, uazapiToken, user, toast]);

  // Atualizar texto de "última verificação" a cada segundo
  useEffect(() => {
    if (!lastCheck) return;

    const updateDisplay = () => {
      setLastCheckDisplay(formatDistanceToNow(lastCheck, { addSuffix: false, locale: ptBR }));
    };

    updateDisplay();
    const displayInterval = setInterval(updateDisplay, 1000);

    return () => clearInterval(displayInterval);
  }, [lastCheck]);

  // Polling automático quando QR Code está visível
  useEffect(() => {
    if (!qrCode || !uazapiUrl.trim() || !uazapiToken.trim()) return;

    let pollCount = 0;

    const pollInterval = setInterval(async () => {
      pollCount++;

      try {
        const response = await fetch(`${uazapiUrl}/instance/status`, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'token': uazapiToken
          }
        });

        if (response.ok) {
          const data = await response.json();
          // Verificar se o status é exatamente "connected"
          const isConnected = data.instance?.status === 'connected';

          if (isConnected) {
            setUazapiStatus({
              connected: true,
              status: 'connected',
              profileName: data.instance?.profileName || data.instance?.name,
              profilePic: data.instance?.profilePicUrl,
              phone: data.instance?.owner
            });
            setQrCode(null);
            toast({
              title: "Conectado!",
              description: "WhatsApp conectado com sucesso.",
            });
            return;
          }
        }

        // A cada 30 segundos (6 polls de 5s), regenera o QR Code
        if (pollCount >= 6) {
          pollCount = 0;
          try {
            const qrResponse = await fetch(`${uazapiUrl}/instance/connect`, {
              method: 'POST',
              headers: {
                'Accept': 'application/json',
                'token': uazapiToken
              }
            });

            if (qrResponse.ok) {
              const qrData = await qrResponse.json();
              let newQrCode: string | null = null;

              if (Array.isArray(qrData) && qrData[0]?.instance?.qrcode) {
                newQrCode = qrData[0].instance.qrcode;
              } else if (qrData.instance?.qrcode) {
                newQrCode = qrData.instance.qrcode;
              } else if (qrData.qrcode) {
                newQrCode = qrData.qrcode;
              }

              if (newQrCode) {
                if (!newQrCode.startsWith('data:image')) {
                  newQrCode = `data:image/png;base64,${newQrCode}`;
                }
                setQrCode(newQrCode);
              }
            }
          } catch (error) {
            console.error('Erro ao regenerar QR Code:', error);
          }
        }
      } catch (error) {
        console.error('Erro no polling:', error);
      }
    }, 5000);

    return () => clearInterval(pollInterval);
  }, [qrCode, uazapiUrl, uazapiToken, toast]);

  const handleSaveUazapi = async () => {
    if (!user) {
      toast({
        title: "Erro",
        description: "Você precisa estar logado para salvar as configurações.",
        variant: "destructive",
      });
      return;
    }

    setIsSavingUazapi(true);

    try {
      // Buscar id_cliente do perfil do usuário
      const { data: profile } = await supabase
        .from('profiles')
        .select('id_cliente')
        .eq('id', user.id)
        .single();

      if (!profile?.id_cliente) {
        throw new Error('Cliente não encontrado');
      }

      if (instanceId) {
        // Atualizar instância existente
        const { error } = await supabase
          .from('instancias')
          .update({
            server_url: uazapiUrl,
            token: uazapiToken,
            name: instanceName || undefined
          })
          .eq('id', instanceId);

        if (error) throw error;

        // Atualizar a lista local
        setAllInstances(prev =>
          prev.map(i => i.id === instanceId ? { ...i, server_url: uazapiUrl, token: uazapiToken, name: instanceName || i.name } : i)
        );
      } else {
        // Criar nova instância
        const newId = crypto.randomUUID();
        const defaultName = instanceName || `Instância ${allInstances.length + 1}`;

        const { error } = await supabase
          .from('instancias')
          .insert({
            id: newId,
            server_url: uazapiUrl,
            token: uazapiToken,
            id_cliente: profile.id_cliente,
            name: defaultName
          });

        if (error) throw error;
        setInstanceId(newId);

        // Recarregar lista de instâncias
        const { data: instances } = await supabase
          .from('instancias')
          .select('id, name, token, server_url, profile_name, status, id_funil, webhook_url, webhook_campos_personalizados, webhook_ativo')
          .order('id', { ascending: true });

        if (instances) {
          const typedInstances = instances.map(i => ({
            ...i,
            webhook_campos_personalizados: (i.webhook_campos_personalizados as Array<{ key: string; value: string }> | null) || []
          }));
          setAllInstances(typedInstances);
        }
      }

      // Salvar token no localStorage para manter preferência do usuário
      localStorage.setItem('uazapi_preferred_token', uazapiToken);

      toast({
        title: "Configurações UAZAPI salvas",
        description: "URL e Token foram salvos com sucesso no servidor.",
      });
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast({
        title: "Erro ao salvar",
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: "destructive",
      });
    } finally {
      setIsSavingUazapi(false);
    }
  };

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
      const response = await fetch(`${uazapiUrl}/instance/status`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'token': uazapiToken
        }
      });

      if (response.ok) {
        const data = await response.json();
        // A API retorna: { instance: { status, profileName, profilePicUrl, owner }, status: { connected } }
        // Verificar se o status é exatamente "connected"
        const isConnected = data.instance?.status === 'connected';

        setUazapiStatus({
          connected: isConnected,
          status: data.instance?.status || 'disconnected',
          profileName: data.instance?.profileName || data.instance?.name,
          profilePic: data.instance?.profilePicUrl,
          phone: data.instance?.owner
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
      const response = await fetch(`${uazapiUrl}/instance/connect`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'token': uazapiToken
        }
      });

      if (response.ok) {
        const data = await response.json();

        // Extrair QR code de diferentes estruturas de resposta
        let qrcode: string | null = null;

        if (Array.isArray(data) && data[0]?.instance?.qrcode) {
          qrcode = data[0].instance.qrcode;
        } else if (data.instance?.qrcode) {
          qrcode = data.instance.qrcode;
        } else if (data.qrcode) {
          qrcode = data.qrcode;
        }

        if (qrcode) {
          // Garantir que tem o prefixo data:image
          if (!qrcode.startsWith('data:image')) {
            qrcode = `data:image/png;base64,${qrcode}`;
          }
          setQrCode(qrcode);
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
      const response = await fetch(`${uazapiUrl}/instance/disconnect`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'token': uazapiToken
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <NavLink to="/integracoes/uazapi">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </NavLink>
        <div>
          <h1 className="text-3xl font-bold">WhatsApp UAZAPI</h1>
          <p className="text-muted-foreground mt-1">Conecte seu WhatsApp via UAZAPI</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Smartphone className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <CardTitle className="text-lg flex items-center gap-2">
                Configuração UAZAPI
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
              </CardTitle>
              <CardDescription>
                Configure sua instância do UAZAPI para gerenciar conexões do WhatsApp
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Seletor de Instâncias - Sempre visível */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                <Label className="text-base">Instância Ativa</Label>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setInstanceId(null);
                  setInstanceName('');
                  setUazapiUrl('');
                  setUazapiToken('');
                  setUazapiStatus(null);
                  setQrCode(null);
                  localStorage.removeItem('uazapi_preferred_token');
                  toast({
                    title: "Nova instância",
                    description: "Preencha os dados abaixo para criar uma nova instância.",
                  });
                }}
              >
                <span className="mr-2">+</span>
                Nova Instância
              </Button>
            </div>
            {allInstances.length > 0 ? (
              <>
                <Select value={instanceId || 'new'} onValueChange={(value) => {
                  if (value === 'new') {
                    setInstanceId(null);
                    setInstanceName('');
                    setUazapiUrl('');
                    setUazapiToken('');
                    setUazapiStatus(null);
                    setQrCode(null);
                    localStorage.removeItem('uazapi_preferred_token');
                  } else {
                    handleInstanceChange(value);
                  }
                }}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecione uma instância ou crie uma nova" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-blue-500" />
                        <span className="font-medium">+ Nova Instância</span>
                      </div>
                    </SelectItem>
                    {allInstances.map((instance) => (
                      <SelectItem key={instance.id} value={instance.id}>
                        <div className="flex items-center gap-2">
                          <span className={`h-2 w-2 rounded-full ${instance.status === 'connected' ? 'bg-green-500' : 'bg-muted-foreground'}`} />
                          <span>{instance.profile_name || instance.name || 'Instância sem nome'}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {allInstances.length} instância{allInstances.length > 1 ? 's' : ''} configurada{allInstances.length > 1 ? 's' : ''}
                </p>
              </>
            ) : (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Nenhuma instância configurada. Preencha os dados abaixo para criar sua primeira instância.
                </AlertDescription>
              </Alert>
            )}
          </div>

          {allInstances.length > 0 && <Separator />}

          {/* Seletor de Funil */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-primary" />
              <Label className="text-base">Funil de Vendas</Label>
            </div>
            <Select
              value={allInstances.find(i => i.id === instanceId)?.id_funil?.toString() || 'none'}
              onValueChange={handleFunilChange}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecione um funil" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum funil vinculado</SelectItem>
                {funis.map((funil) => (
                  <SelectItem key={funil.id} value={funil.id.toString()}>
                    {funil.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Novos leads recebidos por esta instância serão automaticamente adicionados ao funil selecionado.
            </p>
          </div>

          <Separator />

          {/* Status e Controles - Sempre visível */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-base">Status da Conexão</Label>
              {lastCheckDisplay && (
                <span className="text-xs text-muted-foreground">
                  Última verificação: {lastCheckDisplay}
                </span>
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
                  Abra o "Modo Dev" abaixo para configurar a URL e o Token da sua instância UAZAPI.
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
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      disabled={isDisconnecting}
                    >
                      {isDisconnecting ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Power className="h-4 w-4 mr-2" />
                      )}
                      {isDisconnecting ? "Desconectando..." : "Desconectar"}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Desconectar WhatsApp?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Tem certeza que deseja desconectar esta instância do WhatsApp?
                        Você precisará escanear o QR Code novamente para reconectar.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={disconnectUazapi}>
                        Desconectar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </div>

          <Separator />

          {/* Webhook Externo por Instância */}
          {instanceId && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Webhook className="h-4 w-4 text-primary" />
                  <Label className="text-base">Webhook Externo</Label>
                </div>
                {(() => {
                  const currentInstance = allInstances.find(i => i.id === instanceId);
                  return currentInstance?.webhook_ativo ? (
                    <Badge variant="default" className="text-xs">
                      <Check className="h-3 w-3 mr-1" />
                      Ativo
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-xs">
                      Inativo
                    </Badge>
                  );
                })()}
              </div>
              <p className="text-sm text-muted-foreground">
                Configure uma URL para receber eventos desta instância (n8n, Make, Zapier, etc.)
              </p>
              <div className="flex items-center gap-3">
                {(() => {
                  const currentInstance = allInstances.find(i => i.id === instanceId);
                  return currentInstance?.webhook_url ? (
                    <div className="flex-1 flex items-center gap-2 p-3 rounded-lg bg-muted/50">
                      <Webhook className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-sm font-mono truncate">{currentInstance.webhook_url}</span>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center gap-2 p-3 rounded-lg bg-muted/30 border border-dashed">
                      <span className="text-sm text-muted-foreground">Nenhum webhook configurado</span>
                    </div>
                  );
                })()}
                <Button variant="outline" onClick={() => setWebhookDialogOpen(true)}>
                  <Settings2 className="h-4 w-4 mr-2" />
                  Configurar
                </Button>
              </div>
            </div>
          )}

          <Separator />

          {/* Modo Dev - Colapsável */}
          <Collapsible open={isDevModeOpen} onOpenChange={setIsDevModeOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full flex items-center justify-between p-4 h-auto hover:bg-muted/50 rounded-lg border border-dashed">
                <div className="flex items-center gap-2">
                  <Settings2 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium text-muted-foreground">Modo Dev</span>
                </div>
                <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isDevModeOpen ? 'rotate-180' : ''}`} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-4 space-y-6">
              {/* Configuração */}
              <div className="space-y-4 p-4 rounded-lg border bg-muted/30">
                <div className="flex items-center gap-2 mb-2">
                  <Settings2 className="h-4 w-4 text-primary" />
                  <Label className="text-base font-medium">Configurações da Instância</Label>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="instance-name">Nome da Instância (opcional)</Label>
                  <Input
                    id="instance-name"
                    type="text"
                    placeholder="Ex: WhatsApp Vendas, Suporte, etc."
                    value={instanceName}
                    onChange={(e) => setInstanceName(e.target.value)}
                  />
                  <p className="text-sm text-muted-foreground">
                    Nome personalizado para identificar esta instância
                  </p>
                </div>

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

              {/* Webhook URL */}
              <WebhookUrlSection />
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>

      {/* Webhook Config Dialog */}
      {instanceId && (
        <WebhookConfigDialog
          open={webhookDialogOpen}
          onOpenChange={setWebhookDialogOpen}
          instanceId={instanceId}
          instanceName={allInstances.find(i => i.id === instanceId)?.profile_name || allInstances.find(i => i.id === instanceId)?.name || 'Instância'}
          webhookUrl={allInstances.find(i => i.id === instanceId)?.webhook_url || null}
          webhookCamposPersonalizados={allInstances.find(i => i.id === instanceId)?.webhook_campos_personalizados || []}
          webhookAtivo={allInstances.find(i => i.id === instanceId)?.webhook_ativo || false}
          onSave={async () => {
            // Recarregar instâncias após salvar
            const { data: instances } = await supabase
              .from('instancias')
              .select('id, name, token, server_url, profile_name, status, id_funil, webhook_url, webhook_campos_personalizados, webhook_ativo')
              .order('id', { ascending: true });

            if (instances) {
              const typedInstances = instances.map(i => ({
                ...i,
                webhook_campos_personalizados: (i.webhook_campos_personalizados as Array<{ key: string; value: string }> | null) || []
              }));
              setAllInstances(typedInstances);
            }
          }}
        />
      )}
    </div>
  );
}
