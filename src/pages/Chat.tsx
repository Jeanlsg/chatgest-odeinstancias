import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send, Search, ChevronDown, Paperclip, Image, FileVideo, FileAudio, File, Loader2, X, Mic, Video, Smile, Square, Plus, MessageSquarePlus, Smartphone, Wifi, WifiOff, MoreVertical, Trash2, MessageSquareX, Download } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format, isToday, isYesterday, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { sendTextMessage, sendMediaMessage, sendAudioMessage, getMediaTypeFromFile } from "@/services/uazapiService";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { InstanceSidebar } from "@/components/InstanceSidebar";

interface Lead {
  id: string;
  name: string | null;
  ultima_msg_conversa: string | null;
  instancia?: string | null;
  status?: string | null;
}

interface Mensagem {
  id: string;
  id_lead: string | null;
  content: string | null;
  criada_em: string | null;
  fromMe: boolean | null;
  fromAgent: boolean | null;
  type: string | null;
  mediaURL: string | null;
  caption: string | null;
  id_instancia: string | null;
  isTemp?: boolean;
  tempExpiry?: number;
}

type MessageType = 'text' | 'image' | 'video' | 'document' | 'audio' | 'myaudio' | 'ptt' | 'ptv' | 'sticker';

export default function Chat() {
  const [searchParams, setSearchParams] = useSearchParams();
  const leadIdFromUrl = searchParams.get("lead");
  const instanceIdFromUrl = searchParams.get("instance");

  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [cachedMessages, setCachedMessages] = useState<Mensagem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileType, setSelectedFileType] = useState<MessageType | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showNewChatDialog, setShowNewChatDialog] = useState(false);
  const [newChatPhone, setNewChatPhone] = useState("");
  const [newChatName, setNewChatName] = useState("");
  const [creatingChat, setCreatingChat] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteType, setDeleteType] = useState<'contact' | 'chat'>('chat');
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedInstanceFilter, setSelectedInstanceFilter] = useState<string | null>(() => {
    return instanceIdFromUrl || localStorage.getItem('chat_instance_filter') || null;
  });
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const queryClient = useQueryClient();

  // Update filter when URL changes
  useEffect(() => {
    if (instanceIdFromUrl) {
      setSelectedInstanceFilter(instanceIdFromUrl);
      localStorage.setItem('chat_instance_filter', instanceIdFromUrl);
    }
  }, [instanceIdFromUrl]);

  // Buscar leads com mensagens
  const { data: leads = [] } = useQuery({
    queryKey: ['chat-leads', selectedInstanceFilter], // Add filter to key
    queryFn: async () => {
      let query = supabase
        .from('leads')
        .select('id, name, ultima_msg_conversa, instancia, status')
        .order('ultima_msg_conversa', { ascending: false, nullsFirst: false });

      if (selectedInstanceFilter) {
        query = query.eq('instancia', selectedInstanceFilter);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as Lead[];
    },
    refetchInterval: 5000
  });

  // Buscar instância preferida do cliente (baseado no localStorage)
  const { data: instanciaAtiva } = useQuery({
    queryKey: ['instancia-ativa'],
    queryFn: async () => {
      // Primeiro verificar se há um token preferido no localStorage
      const preferredToken = localStorage.getItem('uazapi_preferred_token');

      if (preferredToken) {
        const { data: preferredInstance } = await supabase
          .from('instancias')
          .select('id, name, profile_name, profile_pic, status, owner')
          .eq('token', preferredToken)
          .maybeSingle();

        if (preferredInstance) {
          return preferredInstance;
        }
      }

      // Fallback: buscar primeira instância conectada do cliente
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data: profile } = await supabase
        .from('profiles')
        .select('id_cliente')
        .eq('id', user.id)
        .single();

      if (!profile?.id_cliente) return null;

      const { data: instancia } = await supabase
        .from('instancias')
        .select('id, name, profile_name, profile_pic, status, owner')
        .eq('id_cliente', profile.id_cliente)
        .eq('status', 'connected')
        .order('id', { ascending: true })
        .limit(1)
        .maybeSingle();

      return instancia || null;
    },
    refetchInterval: 10000 // Atualizar a cada 10 segundos
  });

  // Compat: manter instanciaPadrao como string para código legado
  const instanciaPadrao = instanciaAtiva?.id || null;

  // Buscar todas as instâncias para o filtro
  const { data: allInstances = [] } = useQuery({
    queryKey: ['chat-instances'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('instancias')
        .select('id, name, profile_name, status, profile_pic')
        .order('name', { ascending: true });

      if (error) throw error;
      return data;
    }
  });

  // Persistir filtro de instância no localStorage
  useEffect(() => {
    if (selectedInstanceFilter) {
      localStorage.setItem('chat_instance_filter', selectedInstanceFilter);
    } else {
      localStorage.removeItem('chat_instance_filter');
    }
  }, [selectedInstanceFilter]);

  // Efeito para selecionar lead e instância da URL
  useEffect(() => {
    if (leadIdFromUrl && instanceIdFromUrl && allInstances.length > 0) {
      // Definir filtro de instância
      setSelectedInstanceFilter(instanceIdFromUrl);

      // Buscar ou criar lead
      const checkAndCreateLead = async () => {
        // Verificar se lead existe nesta instância
        const { data: existingLead } = await supabase
          .from('leads')
          .select('id, name, ultima_msg_conversa, instancia, status')
          .eq('id', leadIdFromUrl)
          .eq('instancia', instanceIdFromUrl)
          .maybeSingle();

        if (existingLead) {
          // Lead já existe, selecionar
          setSelectedLead(existingLead);
        } else {
          // Lead não existe nesta instância, criar em branco
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) return;

          const { data: profile } = await supabase
            .from('profiles')
            .select('id_cliente')
            .eq('id', user.id)
            .single();

          if (!profile?.id_cliente) return;

          // Buscar nome em outras instâncias
          const { data: otherInstance } = await supabase
            .from('leads')
            .select('name')
            .eq('id', leadIdFromUrl)
            .limit(1)
            .maybeSingle();

          // Criar novo lead nesta instância
          const { data: newLead } = await supabase
            .from('leads')
            .insert({
              id: leadIdFromUrl,
              name: otherInstance?.name || leadIdFromUrl.replace(/@.*/, ''),
              instancia: instanceIdFromUrl,
              Id_cliente: profile.id_cliente,
              status: 'open',
              criado_em: new Date().toISOString()
            })
            .select('id, name, ultima_msg_conversa, instancia, status')
            .single();

          if (newLead) {
            setSelectedLead(newLead);
            queryClient.invalidateQueries({ queryKey: ['chat-leads'] });
          }
        }

        // Limpar parâmetros da URL
        setSearchParams({});
      };

      checkAndCreateLead();
    }
  }, [leadIdFromUrl, instanceIdFromUrl, allInstances, setSearchParams]);

  // Buscar mensagens do lead selecionado
  useEffect(() => {
    if (!selectedLead) {
      setMensagens([]);
      setCachedMessages([]);
      return;
    }

    const fetchMensagens = async () => {
      let query = supabase
        .from('mensagens')
        .select('*')
        .eq('id_lead', selectedLead.id);

      // Filtrar por instância se uma estiver selecionada
      if (selectedInstanceFilter) {
        query = query.eq('id_instancia', selectedInstanceFilter);
      }

      const { data, error } = await query.order('criada_em', { ascending: true });

      if (error) {
        console.error('Erro ao buscar mensagens:', error);
        return;
      }

      // Remover mensagens em cache que já existem no banco
      setCachedMessages(prev => {
        const dbIds = new Set((data || []).map(m => m.content));
        return prev.filter(m => !dbIds.has(m.content) && m.tempExpiry && m.tempExpiry > Date.now());
      });

      setMensagens(data || []);
    };

    fetchMensagens();

    // Polling a cada 5 segundos
    const interval = setInterval(fetchMensagens, 5000);

    // Função para enviar evento de mensagem recebida para o webhook
    const notificarMensagemRecebida = async (mensagem: Mensagem) => {
      const notificar = localStorage.getItem("chat_notificar_mensagens_recebidas") === "true";
      if (!notificar) return;

      // Se a mensagem foi enviada pelo CRM, não notificar novamente
      if (mensagem.fromMe && mensagem.fromAgent) return;

      const webhookRecebidas = localStorage.getItem("chat_webhook_mensagens_recebidas");
      const webhookPadrao = localStorage.getItem("chat_webhook_url") || 'https://webhook.overflows.io/webhook/envioMensagens';
      const webhookUrl = webhookRecebidas?.trim() || webhookPadrao;

      // Pegar campos personalizados
      let customFields: Record<string, string> = {};
      try {
        const savedFields = localStorage.getItem("chat_webhook_custom_fields");
        if (savedFields) {
          const fields = JSON.parse(savedFields) as { key: string; value: string }[];
          fields.forEach(field => {
            if (field.key.trim()) {
              customFields[field.key.trim()] = field.value;
            }
          });
        }
      } catch {
        // Ignorar erro de parse
      }

      try {
        await fetch(webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            evento: 'mensagem_recebida',
            id_lead: mensagem.id_lead,
            id_mensagem: mensagem.id,
            mensagem: mensagem.content,
            tipo: mensagem.type,
            mediaUrl: mensagem.mediaURL,
            caption: mensagem.caption,
            instancia: mensagem.id_instancia,
            criada_em: mensagem.criada_em,
            fromMe: mensagem.fromMe,
            fromAgent: mensagem.fromAgent,
            enviado_pelo_crm: false,
            origem: mensagem.fromMe ? 'usuario_whatsapp' : 'lead',
            ...customFields
          })
        });
        console.log('Webhook de mensagem recebida enviado');
      } catch (error) {
        console.error('Erro ao enviar webhook de mensagem recebida:', error);
      }
    };

    // Configurar listener em tempo real
    const channel = supabase
      .channel(`mensagens-${selectedLead.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'mensagens',
          filter: `id_lead=eq.${selectedLead.id}`
        },
        (payload) => {
          console.log('Nova mensagem recebida:', payload);
          const newMsg = payload.new as Mensagem;

          // Filtrar por instância se uma estiver selecionada
          if (selectedInstanceFilter && newMsg.id_instancia !== selectedInstanceFilter) {
            return; // Ignorar mensagens de outras instâncias
          }

          // Remover da cache se existir
          setCachedMessages(prev => prev.filter(m => m.content !== newMsg.content));

          setMensagens((prev) => {
            const exists = prev.some(m => m.id === newMsg.id);
            if (exists) return prev;
            return [...prev, newMsg];
          });

          // Notificar via webhook se configurado
          notificarMensagemRecebida(newMsg);
        }
      )
      .subscribe();

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [selectedLead]);

  // Limpar mensagens em cache expiradas
  useEffect(() => {
    const interval = setInterval(() => {
      setCachedMessages(prev => prev.filter(m => m.tempExpiry && m.tempExpiry > Date.now()));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Combinar mensagens do banco com as em cache
  const allMessages = [...mensagens, ...cachedMessages].sort((a, b) => {
    const dateA = new Date(a.criada_em || 0).getTime();
    const dateB = new Date(b.criada_em || 0).getTime();
    return dateA - dateB;
  });

  // Scroll para o final
  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior });
    }
  }, []);

  // Scroll automático para última mensagem quando abre chat ou recebe nova mensagem
  useEffect(() => {
    scrollToBottom('instant');
  }, [selectedLead, scrollToBottom]);

  useEffect(() => {
    scrollToBottom('smooth');
  }, [allMessages.length, scrollToBottom]);

  // Detectar se precisa mostrar botão de scroll
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.target as HTMLDivElement;
    const isNearBottom = target.scrollHeight - target.scrollTop - target.clientHeight < 100;
    setShowScrollButton(!isNearBottom);
  }, []);

  // Selecionar arquivo com tipo específico
  const handleFileSelectWithType = (accept: string, type: MessageType) => {
    setSelectedFileType(type);
    if (fileInputRef.current) {
      fileInputRef.current.accept = accept;
      fileInputRef.current.click();
    }
  };


  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setSelectedFileType(null);
  };

  // Formatar número de telefone com máscara
  const formatPhoneWithMask = (value: string): string => {
    // Remove tudo que não é número
    const numbers = value.replace(/\D/g, '');

    // Limita a 13 dígitos (código país + DDD + número)
    const limited = numbers.slice(0, 13);

    // Aplica a máscara: +55 (11) 99999-9999
    if (limited.length === 0) return '';
    if (limited.length <= 2) return `+${limited}`;
    if (limited.length <= 4) return `+${limited.slice(0, 2)} (${limited.slice(2)}`;
    if (limited.length <= 9) return `+${limited.slice(0, 2)} (${limited.slice(2, 4)}) ${limited.slice(4)}`;
    return `+${limited.slice(0, 2)} (${limited.slice(2, 4)}) ${limited.slice(4, 9)}-${limited.slice(9)}`;
  };

  // Handler para mudança do telefone com máscara
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneWithMask(e.target.value);
    setNewChatPhone(formatted);
  };

  // Formatar número de telefone para ID do WhatsApp
  const formatPhoneToWhatsAppId = (phone: string): string => {
    // Remove todos os caracteres não numéricos
    const cleanPhone = phone.replace(/\D/g, '');
    return `${cleanPhone}@s.whatsapp.net`;
  };

  // Criar novo chat
  const handleCreateNewChat = async () => {
    if (!newChatPhone.trim()) {
      toast.error("Informe o número de telefone");
      return;
    }

    const cleanPhone = newChatPhone.replace(/\D/g, '');
    if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      toast.error("Número de telefone inválido. Use o formato com DDD (ex: 11999998888)");
      return;
    }

    setCreatingChat(true);

    try {
      const leadId = formatPhoneToWhatsAppId(cleanPhone);

      // Verificar se já existe
      const { data: existingLead } = await supabase
        .from('leads')
        .select('id, name, ultima_msg_conversa')
        .eq('id', leadId)
        .maybeSingle();

      if (existingLead) {
        // Se já existe, apenas seleciona
        setSelectedLead(existingLead);
        setShowNewChatDialog(false);
        setNewChatPhone("");
        setNewChatName("");
        toast.info("Conversa já existe. Abrindo...");
        return;
      }

      // Buscar id_cliente do perfil do usuário
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Usuário não autenticado");
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('id_cliente')
        .eq('id', user.id)
        .single();

      if (!profile?.id_cliente) {
        toast.error("Perfil não encontrado");
        return;
      }

      // Criar novo lead
      const { data: newLead, error } = await supabase
        .from('leads')
        .insert({
          id: leadId,
          name: newChatName.trim() || cleanPhone,
          criado_em: new Date().toISOString(),
          Id_cliente: profile.id_cliente,
          status: 'open'
        })
        .select('id, name, ultima_msg_conversa')
        .single();

      if (error) {
        console.error('Erro ao criar lead:', error);
        toast.error("Erro ao criar conversa");
        return;
      }

      // Atualizar lista de leads
      queryClient.invalidateQueries({ queryKey: ['chat-leads'] });

      // Selecionar o novo lead
      setSelectedLead(newLead);
      setShowNewChatDialog(false);
      setNewChatPhone("");
      setNewChatName("");
      toast.success("Conversa criada com sucesso!");

    } catch (error) {
      console.error('Erro ao criar chat:', error);
      toast.error("Erro ao criar conversa");
    } finally {
      setCreatingChat(false);
    }
  };

  // Abrir diálogo de exclusão
  const openDeleteDialog = (lead: Lead, type: 'contact' | 'chat') => {
    setLeadToDelete(lead);
    setDeleteType(type);
    setDeleteDialogOpen(true);
  };

  // Excluir contato (lead + mensagens) - remove completamente do banco
  const handleDeleteContact = async () => {
    if (!leadToDelete) return;

    setDeleting(true);
    try {
      // Primeiro excluir as mensagens
      const { error: msgError } = await supabase
        .from('mensagens')
        .delete()
        .eq('id_lead', leadToDelete.id);

      if (msgError) {
        console.error('Erro ao excluir mensagens:', msgError);
      }

      // Excluir atividades do lead
      const { error: actError } = await supabase
        .from('atividades')
        .delete()
        .eq('id_lead', leadToDelete.id);

      if (actError) {
        console.error('Erro ao excluir atividades:', actError);
      }

      // Excluir histórico de alterações
      const { error: histError } = await supabase
        .from('historico_alteracoes')
        .delete()
        .eq('id_lead', leadToDelete.id);

      if (histError) {
        console.error('Erro ao excluir histórico:', histError);
      }

      // Por fim, excluir o lead completamente
      const { error: leadError } = await supabase
        .from('leads')
        .delete()
        .eq('id', leadToDelete.id);

      if (leadError) {
        throw leadError;
      }

      // Limpar seleção se era o lead selecionado
      if (selectedLead?.id === leadToDelete.id) {
        setSelectedLead(null);
        setMensagens([]);
      }

      // Atualizar lista de leads
      queryClient.invalidateQueries({ queryKey: ['chat-leads'] });

      toast.success("Contato excluído com sucesso!");
      setDeleteDialogOpen(false);
    } catch (error) {
      console.error('Erro ao excluir contato:', error);
      toast.error("Erro ao excluir contato");
    } finally {
      setDeleting(false);
    }
  };

  // Limpar chat (apenas mensagens)
  const handleClearChat = async () => {
    if (!leadToDelete) return;

    setDeleting(true);
    try {
      const { error } = await supabase
        .from('mensagens')
        .delete()
        .eq('id_lead', leadToDelete.id);

      if (error) {
        throw error;
      }

      // Limpar mensagens locais se era o lead selecionado
      if (selectedLead?.id === leadToDelete.id) {
        setMensagens([]);
        setCachedMessages([]);
      }

      // Atualizar última mensagem do lead
      await supabase
        .from('leads')
        .update({ ultima_msg_conversa: null })
        .eq('id', leadToDelete.id);

      // Atualizar lista
      queryClient.invalidateQueries({ queryKey: ['chat-leads'] });

      toast.success("Chat limpo com sucesso!");
      setDeleteDialogOpen(false);
    } catch (error) {
      console.error('Erro ao limpar chat:', error);
      toast.error("Erro ao limpar chat");
    } finally {
      setDeleting(false);
    }
  };

  // Formatar tempo de gravação
  const formatRecordingTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Iniciar gravação de áudio
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Tentar usar codec opus em container ogg, fallback para webm
      let mimeType = 'audio/ogg; codecs=opus';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/webm; codecs=opus';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'audio/webm';
        }
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType });

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const isOgg = mediaRecorder.mimeType.includes('ogg');
        const extension = isOgg ? 'ogg' : 'webm';
        const blobType = isOgg ? 'audio/ogg' : 'audio/webm';

        const audioBlob = new Blob(audioChunksRef.current, { type: blobType });
        const audioFile = new window.File([audioBlob], `audio_${Date.now()}.${extension}`, { type: blobType });

        // Parar stream
        stream.getTracks().forEach(track => track.stop());

        // Enviar áudio como PTT
        await sendVoiceMessage(audioFile);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      // Timer para mostrar tempo de gravação
      recordingTimerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

    } catch (error) {
      console.error('Erro ao acessar microfone:', error);
      toast.error("Não foi possível acessar o microfone");
    }
  };

  // Parar gravação de áudio
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);

      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
    }
  };

  // Cancelar gravação
  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      mediaRecorderRef.current = null;
      audioChunksRef.current = [];
      setIsRecording(false);

      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
    }
  };

  // Enviar mensagem de voz
  const sendVoiceMessage = async (audioFile: File) => {
    if (!selectedLead) return;

    setSending(true);
    setUploadingFile(true);

    // Pegar instância da última mensagem ou a instância do lead ou a instância padrão
    const ultimaInstancia = mensagens.length > 0
      ? mensagens[mensagens.length - 1].id_instancia
      : (selectedLead.instancia || instanciaPadrao || null);

    const mediaUrl = await uploadFile(audioFile);

    if (!mediaUrl) {
      toast.error("Erro ao fazer upload do áudio");
      setSending(false);
      setUploadingFile(false);
      return;
    }

    // Adicionar mensagem em cache
    const tempId = `temp-${Date.now()}`;
    const tempMessage: Mensagem = {
      id: tempId,
      id_lead: selectedLead.id,
      content: '🎤 Mensagem de voz',
      criada_em: new Date().toISOString(),
      fromMe: true,
      fromAgent: true,
      type: 'ptt',
      mediaURL: mediaUrl,
      caption: null,
      id_instancia: ultimaInstancia,
      isTemp: true,
      tempExpiry: Date.now() + 30000
    };

    setCachedMessages(prev => [...prev, tempMessage]);
    setUploadingFile(false);

    try {
      // Enviar via UAZAPI
      const result = await sendAudioMessage(selectedLead.id, mediaUrl);

      if (!result.success) {
        throw new Error(result.error || 'Erro ao enviar mensagem de voz');
      }

      // Salvar mensagem no Supabase após envio bem-sucedido
      const responseData = result.data as { id?: string; key?: { id?: string } } | undefined;
      const messageId = responseData?.id || responseData?.key?.id || `voice-${Date.now()}-${Math.random().toString(36).substring(7)}`;

      const { error: insertError } = await supabase
        .from('mensagens')
        .insert({
          id: messageId,
          id_lead: selectedLead.id,
          content: '🎤 Mensagem de voz',
          criada_em: new Date().toISOString(),
          fromMe: true,
          fromAgent: true,
          type: 'ptt',
          mediaURL: mediaUrl,
          caption: null,
          id_instancia: ultimaInstancia,
          status: 'sent'
        });

      if (insertError) {
        console.error('Erro ao salvar mensagem de voz no banco:', insertError);
        if (!insertError.message.includes('duplicate') && !insertError.message.includes('unique')) {
          console.warn('Mensagem de voz enviada mas não salva no banco');
        }
      } else {
        // Remover da cache pois já foi salva no banco
        setCachedMessages(prev => prev.filter(m => m.id !== tempId));
      }

      // Atualizar última mensagem do lead
      await supabase
        .from('leads')
        .update({
          ultima_msg_conversa: new Date().toISOString(),
          ultima_msg_responsavel: new Date().toISOString()
        })
        .eq('id', selectedLead.id);

      toast.success("Mensagem de voz enviada!");
    } catch (error) {
      console.error('Erro ao enviar mensagem de voz:', error);
      toast.error(error instanceof Error ? error.message : "Erro ao enviar mensagem de voz");
      setCachedMessages(prev => prev.filter(m => m.id !== tempId));
    } finally {
      setSending(false);
    }
  };

  // Upload arquivo para Supabase Storage
  const uploadFile = async (file: File): Promise<string | null> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `chat/${fileName}`;

    const { error } = await supabase.storage
      .from('midias')
      .upload(filePath, file);

    if (error) {
      console.error('Erro ao fazer upload:', error);
      return null;
    }

    const { data: publicUrl } = supabase.storage
      .from('midias')
      .getPublicUrl(filePath);

    return publicUrl.publicUrl;
  };

  // Enviar mensagem via webhook
  const handleSendMessage = async () => {
    if (!selectedLead || sending) return;
    if (!newMessage.trim() && !selectedFile) return;

    setSending(true);
    setUploadingFile(!!selectedFile);

    // Pegar instância da última mensagem ou a instância do lead ou a instância padrão
    const ultimaInstancia = mensagens.length > 0
      ? mensagens[mensagens.length - 1].id_instancia
      : (selectedLead.instancia || instanciaPadrao || null);

    let messageType: MessageType = 'text';
    let mediaUrl: string | null = null;
    let messageContent = newMessage.trim();

    // Upload de arquivo se selecionado
    if (selectedFile && selectedFileType) {
      messageType = selectedFileType;
      mediaUrl = await uploadFile(selectedFile);

      if (!mediaUrl) {
        toast.error("Erro ao fazer upload do arquivo");
        setSending(false);
        setUploadingFile(false);
        return;
      }
    }

    // Adicionar mensagem em cache por 30 segundos
    const tempId = `temp-${Date.now()}`;
    const tempMessage: Mensagem = {
      id: tempId,
      id_lead: selectedLead.id,
      content: messageContent || (selectedFile ? selectedFile.name : null),
      criada_em: new Date().toISOString(),
      fromMe: true,
      fromAgent: true,
      type: messageType,
      mediaURL: mediaUrl,
      caption: selectedFile && messageContent ? messageContent : null,
      id_instancia: ultimaInstancia,
      isTemp: true,
      tempExpiry: Date.now() + 30000 // 30 segundos
    };

    setCachedMessages(prev => [...prev, tempMessage]);
    setNewMessage("");
    setSelectedFile(null);
    setSelectedFileType(null);
    setUploadingFile(false);

    try {
      let result;

      if (messageType === 'text') {
        // Enviar mensagem de texto via UAZAPI
        result = await sendTextMessage(selectedLead.id, messageContent);
      } else if (mediaUrl) {
        // Determinar tipo de mídia
        const uazapiMediaType = getMediaTypeFromFile(selectedFile?.name || '');

        // Enviar mídia via UAZAPI
        result = await sendMediaMessage(
          selectedLead.id,
          mediaUrl,
          uazapiMediaType,
          messageContent || undefined
        );
      } else {
        throw new Error('Tipo de mensagem não suportado');
      }

      if (!result.success) {
        throw new Error(result.error || 'Erro ao enviar mensagem');
      }

      // Salvar mensagem no Supabase após envio bem-sucedido
      const responseData = result.data as { id?: string; key?: { id?: string } } | undefined;
      const messageId = responseData?.id || responseData?.key?.id || `sent-${Date.now()}-${Math.random().toString(36).substring(7)}`;

      const { error: insertError } = await supabase
        .from('mensagens')
        .insert({
          id: messageId,
          id_lead: selectedLead.id,
          content: messageContent || null,
          criada_em: new Date().toISOString(),
          fromMe: true,
          fromAgent: true,
          type: messageType,
          mediaURL: mediaUrl,
          caption: selectedFile && messageContent ? messageContent : null,
          id_instancia: ultimaInstancia,
          status: 'sent'
        });

      if (insertError) {
        console.error('Erro ao salvar mensagem no banco:', insertError);
        // Não falhar se a mensagem já existe (conflito de ID)
        if (!insertError.message.includes('duplicate') && !insertError.message.includes('unique')) {
          console.warn('Mensagem enviada mas não salva no banco');
        }
      } else {
        // Remover da cache pois já foi salva no banco
        setCachedMessages(prev => prev.filter(m => m.id !== tempId));
      }

      // Atualizar última mensagem do lead
      await supabase
        .from('leads')
        .update({
          ultima_msg_conversa: new Date().toISOString(),
          ultima_msg_responsavel: new Date().toISOString()
        })
        .eq('id', selectedLead.id);

      toast.success("Mensagem enviada!");
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      toast.error(error instanceof Error ? error.message : "Erro ao enviar mensagem");
      // Remover mensagem da cache em caso de erro
      setCachedMessages(prev => prev.filter(m => m.id !== tempId));
      setNewMessage(messageContent);
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Filtrar leads por busca e instância
  const filteredLeads = leads.filter((lead) => {
    const matchesSearch = lead.name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesInstance = !selectedInstanceFilter || lead.instancia === selectedInstanceFilter;
    return matchesSearch && matchesInstance;
  });

  // Formatar hora da última mensagem na lista
  const formatListTime = (dateStr: string | null) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays === 0) return format(date, 'HH:mm');
      if (diffDays === 1) return 'Ontem';
      if (diffDays < 7) return format(date, 'EEEE', { locale: ptBR });
      return format(date, 'dd/MM/yyyy');
    } catch {
      return '';
    }
  };

  // Formatar hora da mensagem (apenas HH:mm)
  const formatMessageTime = (dateStr: string | null) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return format(date, 'HH:mm');
    } catch {
      return '';
    }
  };

  // Formatar divisor de data estilo WhatsApp
  const formatDateDivider = (dateStr: string | null) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      if (isToday(date)) return 'Hoje';
      if (isYesterday(date)) return 'Ontem';
      return format(date, "d 'de' MMMM 'de' yyyy", { locale: ptBR });
    } catch {
      return '';
    }
  };

  // Verificar se precisa mostrar divisor de data
  const shouldShowDateDivider = (currentMsg: Mensagem, prevMsg: Mensagem | null) => {
    if (!currentMsg.criada_em) return false;
    if (!prevMsg || !prevMsg.criada_em) return true;

    const currentDate = new Date(currentMsg.criada_em);
    const prevDate = new Date(prevMsg.criada_em);

    return !isSameDay(currentDate, prevDate);
  };

  const getInitials = (name: string | null) => {
    if (!name) return '??';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  // Verificar se a mídia tem mais de 2 dias
  const isMediaOlderThan2Days = (criada_em: string | null) => {
    if (!criada_em) return false;
    try {
      const messageDate = new Date(criada_em);
      const now = new Date();
      const diffDays = Math.floor((now.getTime() - messageDate.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays >= 2;
    } catch {
      return false;
    }
  };

  // Renderizar conteúdo da mensagem baseado no tipo
  const renderMessageContent = (msg: Mensagem) => {
    const type = msg.type?.toLowerCase() || 'text';

    // Tipos de áudio (audio, ptt, voice)
    if (type === 'audio' || type === 'ptt' || type === 'voice') {
      if (msg.mediaURL) {
        return (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="bg-primary/10 rounded-full p-2">
                <Mic className="h-4 w-4 text-primary" />
              </div>
              <audio controls className="max-w-[250px] h-10">
                <source src={msg.mediaURL} type="audio/ogg" />
                <source src={msg.mediaURL} type="audio/mpeg" />
                <source src={msg.mediaURL} type="audio/mp4" />
                Seu navegador não suporta o elemento de áudio.
              </audio>
            </div>
            {msg.caption && <p className="text-sm opacity-75">{msg.caption}</p>}
          </div>
        );
      }
      // Fallback se não tiver URL
      return <p className="text-sm whitespace-pre-wrap italic text-muted-foreground">🎤 Mensagem de voz</p>;
    }

    // Tipo imagem
    if (type === 'image') {
      if (msg.mediaURL) {
        return (
          <div className="space-y-2">
            <img src={msg.mediaURL} alt="Imagem" className="max-w-full max-h-[300px] rounded-lg object-contain" />
            {msg.caption && <p className="text-sm">{msg.caption}</p>}
          </div>
        );
      }
      return <p className="text-sm whitespace-pre-wrap italic text-muted-foreground">📷 Imagem</p>;
    }

    // Tipo vídeo
    if (type === 'video') {
      if (msg.mediaURL) {
        return (
          <div className="space-y-2">
            <video controls className="max-w-full max-h-[300px] rounded-lg">
              <source src={msg.mediaURL} type="video/mp4" />
              <source src={msg.mediaURL} type="video/webm" />
              Seu navegador não suporta o elemento de vídeo.
            </video>
            {msg.caption && <p className="text-sm">{msg.caption}</p>}
          </div>
        );
      }
      return <p className="text-sm whitespace-pre-wrap italic text-muted-foreground">🎥 Vídeo</p>;
    }

    // Tipo sticker
    if (type === 'sticker') {
      if (msg.mediaURL) {
        return (
          <div className="space-y-2">
            <img src={msg.mediaURL} alt="Figurinha" className="max-w-[150px] max-h-[150px] object-contain" />
          </div>
        );
      }
      return <p className="text-sm whitespace-pre-wrap italic text-muted-foreground">🎭 Figurinha</p>;
    }

    // Tipo documento - com preview e download
    if (type === 'document') {
      if (msg.mediaURL) {
        const url = msg.mediaURL;
        const fileName = msg.caption || 'Documento';
        const isPdf = url.toLowerCase().endsWith('.pdf');
        const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(url);

        return (
          <div className="space-y-2">
            {/* Preview para PDF */}
            {isPdf && (
              <iframe
                src={url}
                className="w-full h-[300px] rounded-lg border border-border"
                title="Preview PDF"
              />
            )}

            {/* Preview para imagens */}
            {isImage && (
              <img src={url} alt={fileName} className="max-w-full max-h-[300px] rounded-lg object-contain" />
            )}

            {/* Botão de download */}
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              download={fileName}
              className="flex items-center gap-2 text-sm bg-primary/10 hover:bg-primary/20 text-primary px-3 py-2 rounded-lg transition-colors"
            >
              <Download className="h-4 w-4" />
              {fileName}
            </a>
          </div>
        );
      }
      return <p className="text-sm whitespace-pre-wrap italic text-muted-foreground">📎 Documento</p>;
    }

    // Tipo media genérico (compatibilidade)
    if (type === 'media') {
      // Se a mídia tem mais de 2 dias, exibir transcrição
      if (isMediaOlderThan2Days(msg.criada_em) && msg.content) {
        return (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground italic opacity-75">📝 Transcrição de mídia</p>
            <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
            {msg.caption && <p className="text-sm opacity-75">{msg.caption}</p>}
          </div>
        );
      }

      // Mídia recente - exibir player
      if (msg.mediaURL) {
        const url = msg.mediaURL;
        const isAudio = url.toLowerCase().includes('.mp3') || url.toLowerCase().includes('.ogg') || url.toLowerCase().includes('.wav');
        const isVideo = url.toLowerCase().includes('.mp4') || url.toLowerCase().includes('.webm');
        const isImage = url.toLowerCase().includes('.jpg') || url.toLowerCase().includes('.jpeg') || url.toLowerCase().includes('.png') || url.toLowerCase().includes('.gif') || url.toLowerCase().includes('.webp');

        if (isAudio) {
          return (
            <div className="space-y-2">
              <audio controls className="max-w-full">
                <source src={url} type="audio/mpeg" />
                Seu navegador não suporta o elemento de áudio.
              </audio>
              {msg.caption && <p className="text-sm">{msg.caption}</p>}
            </div>
          );
        }

        if (isVideo) {
          return (
            <div className="space-y-2">
              <video controls className="max-w-full rounded-lg">
                <source src={url} type="video/mp4" />
                Seu navegador não suporta o elemento de vídeo.
              </video>
              {msg.caption && <p className="text-sm">{msg.caption}</p>}
            </div>
          );
        }

        if (isImage) {
          return (
            <div className="space-y-2">
              <img src={url} alt="Imagem" className="max-w-full rounded-lg" />
              {msg.caption && <p className="text-sm">{msg.caption}</p>}
            </div>
          );
        }

        // Fallback para outros tipos de mídia
        return (
          <div className="space-y-2">
            <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm underline">
              Baixar arquivo
            </a>
            {msg.caption && <p className="text-sm">{msg.caption}</p>}
          </div>
        );
      }

      // Se não tem mediaURL mas é tipo media, exibir content como fallback
      return <p className="text-sm whitespace-pre-wrap">{msg.content}</p>;
    }

    // Tipo text ou fallback
    return <p className="text-sm whitespace-pre-wrap">{msg.content}</p>;
  };

  return (
    <div className="flex h-[calc(100vh-120px)]">
      {/* Barra Lateral de Instâncias */}
      <InstanceSidebar
        instances={allInstances}
        selectedInstanceId={selectedInstanceFilter}
        onSelectInstance={(instanceId) => {
          setSelectedInstanceFilter(instanceId);
          setSelectedLead(null); // Limpar seleção ao trocar de instância
        }}
      />

      {/* Conteúdo Principal */}
      <div className="flex flex-col flex-1 min-w-0">
        <div className="mb-4 flex items-center justify-between px-4 pt-4">
          <div className="flex items-center justify-between w-full">
            <div>
              <h1 className="text-2xl font-bold">Chat</h1>
              <p className="text-sm text-muted-foreground mt-1">
                {selectedInstanceFilter
                  ? allInstances.find(i => i.id === selectedInstanceFilter)?.profile_name ||
                  allInstances.find(i => i.id === selectedInstanceFilter)?.name ||
                  'Instância'
                  : 'Todas as conversas'}
              </p>
            </div>

            {/* Badge de Status da Instância Selecionada */}
            {selectedInstanceFilter && (() => {
              const instance = allInstances.find(i => i.id === selectedInstanceFilter);
              return instance ? (
                <Badge variant={instance.status === 'connected' ? 'default' : 'secondary'} className="text-xs">
                  {instance.status === 'connected' ? (
                    <><Wifi className="h-3 w-3 mr-1" />Conectado</>
                  ) : (
                    <><WifiOff className="h-3 w-3 mr-1" />Desconectado</>
                  )}
                </Badge>
              ) : null;
            })()}
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4 flex-1 min-h-0">
          {/* Lista de conversas */}
          <Card className="md:col-span-1 flex flex-col min-h-0 overflow-hidden">
            <CardContent className="p-4 flex flex-col flex-1 min-h-0">
              <div className="flex gap-2 mb-4 flex-shrink-0">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar conversas..."
                    className="pl-9"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Dialog open={showNewChatDialog} onOpenChange={setShowNewChatDialog}>
                  <DialogTrigger asChild>
                    <Button size="icon" variant="outline" title="Novo chat">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <MessageSquarePlus className="h-5 w-5" />
                        Nova Conversa
                      </DialogTitle>
                      <DialogDescription>
                        Digite o número de telefone para iniciar uma nova conversa
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="phone">Número de telefone *</Label>
                        <Input
                          id="phone"
                          placeholder="+55 (11) 99999-9999"
                          value={newChatPhone}
                          onChange={handlePhoneChange}
                          maxLength={19}
                        />
                        <p className="text-xs text-muted-foreground">
                          Digite o número com código do país e DDD
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="name">Nome do contato (opcional)</Label>
                        <Input
                          id="name"
                          placeholder="Ex: João Silva"
                          value={newChatName}
                          onChange={(e) => setNewChatName(e.target.value)}
                          maxLength={100}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setShowNewChatDialog(false)}>
                        Cancelar
                      </Button>
                      <Button onClick={handleCreateNewChat} disabled={creatingChat}>
                        {creatingChat ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Criando...
                          </>
                        ) : (
                          <>
                            <MessageSquarePlus className="h-4 w-4 mr-2" />
                            Criar Conversa
                          </>
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto">
                <div className="space-y-2 pr-2">
                  {filteredLeads.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Nenhuma conversa encontrada
                    </p>
                  ) : (
                    filteredLeads.map((lead) => (
                      <div
                        key={lead.id}
                        onClick={() => setSelectedLead(lead)}
                        className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors group ${selectedLead?.id === lead.id
                          ? 'bg-accent'
                          : 'hover:bg-accent/50'
                          }`}
                      >
                        <Avatar>
                          <AvatarFallback>{getInitials(lead.name)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="font-semibold text-sm truncate">
                              {lead.name || 'Sem nome'}
                            </p>
                            <div className="flex items-center gap-1">
                              {lead.instancia && (
                                <Badge variant="outline" className="text-xs px-1 py-0 font-normal">
                                  {allInstances.find(i => i.id === lead.instancia)?.name?.slice(0, 4) || '?'}
                                </Badge>
                              )}
                              <span className="text-xs text-muted-foreground flex-shrink-0">
                                {formatListTime(lead.ultima_msg_conversa)}
                              </span>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                  >
                                    <MoreVertical className="h-3 w-3" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openDeleteDialog(lead, 'chat');
                                    }}
                                  >
                                    <MessageSquareX className="h-4 w-4 mr-2" />
                                    Limpar chat
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openDeleteDialog(lead, 'contact');
                                    }}
                                    className="text-destructive focus:text-destructive"
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Excluir contato
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Área de mensagens */}
          <Card className="md:col-span-2 flex flex-col min-h-0 overflow-hidden">
            <CardContent className="p-4 flex flex-col flex-1 min-h-0">
              {selectedLead ? (
                <>
                  <div className="flex items-center gap-3 pb-4 border-b flex-shrink-0">
                    <Avatar>
                      <AvatarFallback>{getInitials(selectedLead.name)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{selectedLead.name || 'Sem nome'}</p>
                      <p className="text-xs text-muted-foreground">Lead</p>
                    </div>
                  </div>

                  <div className="relative flex-1 min-h-0">
                    <div
                      ref={messagesContainerRef}
                      onScroll={handleScroll}
                      className="absolute inset-0 overflow-y-auto py-4"
                    >
                      <div className="space-y-4 pr-2">
                        {allMessages.length === 0 ? (
                          <p className="text-sm text-muted-foreground text-center py-8">
                            Nenhuma mensagem ainda
                          </p>
                        ) : (
                          allMessages.map((msg, index) => {
                            const prevMsg = index > 0 ? allMessages[index - 1] : null;
                            const showDivider = shouldShowDateDivider(msg, prevMsg);

                            return (
                              <div key={msg.id}>
                                {showDivider && (
                                  <div className="flex justify-center my-4">
                                    <span className="bg-muted text-muted-foreground text-xs px-3 py-1 rounded-full">
                                      {formatDateDivider(msg.criada_em)}
                                    </span>
                                  </div>
                                )}
                                <div
                                  className={`flex ${msg.fromAgent ? 'justify-end' : 'justify-start'}`}
                                >
                                  <div className={`max-w-[70%]`}>
                                    <div
                                      className={`rounded-lg p-3 ${msg.fromAgent
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-muted'
                                        } ${msg.isTemp ? 'opacity-70' : ''}`}
                                    >
                                      {renderMessageContent(msg)}
                                    </div>
                                    <p className={`text-xs text-muted-foreground mt-1 px-1 ${msg.fromAgent ? 'text-right' : 'text-left'}`}>
                                      {formatMessageTime(msg.criada_em)}
                                      {msg.isTemp && ' • Enviando...'}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                        <div ref={messagesEndRef} />
                      </div>
                    </div>

                    {/* Botão de scroll para baixo */}
                    {showScrollButton && (
                      <button
                        onClick={() => scrollToBottom('smooth')}
                        className="absolute bottom-4 right-4 p-2 bg-background/80 backdrop-blur-sm border rounded-full shadow-md hover:bg-accent transition-colors"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* Input de arquivo oculto */}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {/* Preview de mídia selecionada */}
                  {selectedFile && (
                    <div className="flex flex-col gap-2 p-3 bg-muted rounded-lg border">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          {selectedFile.type.startsWith('image/') && <Image className="h-4 w-4 text-primary" />}
                          {selectedFile.type.startsWith('video/') && <FileVideo className="h-4 w-4 text-primary" />}
                          {selectedFile.type.startsWith('audio/') && <FileAudio className="h-4 w-4 text-primary" />}
                          {!selectedFile.type.startsWith('image/') && !selectedFile.type.startsWith('video/') && !selectedFile.type.startsWith('audio/') && <File className="h-4 w-4 text-primary" />}
                          <span className="text-sm truncate">{selectedFile.name}</span>
                        </div>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={clearSelectedFile}>
                          <X className="h-3 w-3" />
                        </Button>
                      </div>

                      {/* Preview da mídia */}
                      {selectedFile.type.startsWith('image/') && (
                        <div className="relative w-full max-h-48 overflow-hidden rounded-md">
                          <img
                            src={URL.createObjectURL(selectedFile)}
                            alt="Preview"
                            className="w-full h-full object-contain max-h-48"
                          />
                        </div>
                      )}

                      {selectedFile.type.startsWith('video/') && (
                        <div className="relative w-full max-h-48 overflow-hidden rounded-md">
                          <video
                            src={URL.createObjectURL(selectedFile)}
                            controls
                            className="w-full h-full object-contain max-h-48"
                          />
                        </div>
                      )}

                      {selectedFile.type.startsWith('audio/') && (
                        <div className="w-full">
                          <audio
                            src={URL.createObjectURL(selectedFile)}
                            controls
                            className="w-full h-10"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2 pt-4 border-t flex-shrink-0">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="icon" disabled={sending}>
                          <Paperclip className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start">
                        <DropdownMenuItem onClick={() => handleFileSelectWithType('image/*,.webp', 'image')}>
                          <Image className="h-4 w-4 mr-2" />
                          Imagem (JPG, PNG)
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleFileSelectWithType('video/mp4', 'video')}>
                          <FileVideo className="h-4 w-4 mr-2" />
                          Vídeo (MP4)
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleFileSelectWithType('.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt', 'document')}>
                          <File className="h-4 w-4 mr-2" />
                          Documento (PDF, DOCX, etc)
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleFileSelectWithType('audio/mpeg,audio/ogg,.mp3,.ogg', 'audio')}>
                          <FileAudio className="h-4 w-4 mr-2" />
                          Áudio comum (MP3, OGG)
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleFileSelectWithType('audio/mpeg,audio/ogg,.mp3,.ogg', 'myaudio')}>
                          <Mic className="h-4 w-4 mr-2" />
                          Mensagem de voz (myaudio)
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleFileSelectWithType('audio/mpeg,audio/ogg,.mp3,.ogg', 'ptt')}>
                          <Mic className="h-4 w-4 mr-2" />
                          Push-to-Talk (PTT)
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleFileSelectWithType('video/mp4', 'ptv')}>
                          <Video className="h-4 w-4 mr-2" />
                          Push-to-Video (PTV)
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleFileSelectWithType('image/webp,.webp', 'sticker')}>
                          <Smile className="h-4 w-4 mr-2" />
                          Sticker (Figurinha)
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    {isRecording ? (
                      <>
                        <div className="flex items-center gap-2 flex-1 px-3 py-2 bg-destructive/10 rounded-md">
                          <div className="h-2 w-2 bg-destructive rounded-full animate-pulse" />
                          <span className="text-sm font-medium text-destructive">
                            Gravando... {formatRecordingTime(recordingTime)}
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={cancelRecording}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          onClick={stopRecording}
                          className="bg-destructive hover:bg-destructive/90"
                        >
                          <Square className="h-4 w-4" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <Input
                          placeholder={selectedFile ? "Adicione uma legenda (opcional)..." : "Digite sua mensagem..."}
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          onKeyPress={handleKeyPress}
                          disabled={sending}
                          className="flex-1"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={startRecording}
                          disabled={sending || !!selectedFile}
                          title="Gravar mensagem de voz"
                        >
                          <Mic className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          onClick={handleSendMessage}
                          disabled={sending || (!newMessage.trim() && !selectedFile)}
                        >
                          {uploadingFile ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Send className="h-4 w-4" />
                          )}
                        </Button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-muted-foreground">
                  <p>Selecione uma conversa para visualizar</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Diálogo de confirmação de exclusão */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {deleteType === 'contact' ? 'Excluir contato' : 'Limpar chat'}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {deleteType === 'contact'
                  ? `Tem certeza que deseja excluir o contato "${leadToDelete?.name || 'Sem nome'}"? Todas as mensagens e dados associados serão removidos. Esta ação não pode ser desfeita.`
                  : `Tem certeza que deseja limpar todo o histórico de chat com "${leadToDelete?.name || 'Sem nome'}"? Esta ação não pode ser desfeita.`
                }
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={deleteType === 'contact' ? handleDeleteContact : handleClearChat}
                disabled={deleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {deleteType === 'contact' ? 'Excluindo...' : 'Limpando...'}
                  </>
                ) : (
                  <>
                    {deleteType === 'contact' ? <Trash2 className="h-4 w-4 mr-2" /> : <MessageSquareX className="h-4 w-4 mr-2" />}
                    {deleteType === 'contact' ? 'Excluir' : 'Limpar'}
                  </>
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
