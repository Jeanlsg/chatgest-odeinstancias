import { supabase } from "@/integrations/supabase/client";

interface UazapiInstance {
  id: string;
  server_url: string | null;
  token: string | null;
}

interface SendTextOptions {
  delay?: number;
  presence?: 'composing' | 'recording' | 'available';
  linkPreview?: boolean;
}

interface SendMediaOptions {
  delay?: number;
  presence?: 'composing' | 'recording' | 'available';
}

// Cache da instância
let cachedInstance: UazapiInstance | null = null;
let cacheExpiry = 0;
let cachedToken: string | null = null;

// Buscar instância do banco de dados com cache de 30 segundos
// Prioriza a instância selecionada pelo usuário (salva no localStorage)
export const getUazapiInstance = async (): Promise<UazapiInstance | null> => {
  const now = Date.now();
  const preferredToken = localStorage.getItem('uazapi_preferred_token');
  
  // Se o token preferido mudou, invalidar cache
  if (preferredToken !== cachedToken) {
    cachedInstance = null;
    cacheExpiry = 0;
    cachedToken = preferredToken;
  }
  
  if (cachedInstance && cacheExpiry > now) {
    return cachedInstance;
  }
  
  let data: UazapiInstance[] | null = null;
  let error: unknown = null;
  
  // Se há um token preferido, buscar por ele primeiro
  if (preferredToken) {
    const result = await supabase
      .from('instancias')
      .select('id, server_url, token')
      .eq('token', preferredToken)
      .limit(1);
    
    data = result.data as UazapiInstance[] | null;
    error = result.error;
  }
  
  // Se não encontrou pelo token preferido, buscar a primeira instância
  if (!data || data.length === 0) {
    const result = await supabase
      .from('instancias')
      .select('id, server_url, token')
      .order('id', { ascending: true })
      .limit(1);
    
    data = result.data as UazapiInstance[] | null;
    error = result.error;
  }
  
  if (error || !data || data.length === 0) {
    console.error('Erro ao buscar instância UAZAPI:', error);
    return null;
  }
  
  cachedInstance = data[0] as UazapiInstance;
  cacheExpiry = now + 30000; // Cache por 30 segundos
  cachedToken = preferredToken;
  
  return cachedInstance;
};

// Limpar cache da instância
export const clearInstanceCache = () => {
  cachedInstance = null;
  cacheExpiry = 0;
};

// Formatar número para envio
const formatNumber = (leadId: string): string => {
  // Remove @s.whatsapp.net se presente
  return leadId.replace('@s.whatsapp.net', '');
};

// Headers padrão para requisições UAZAPI
const getHeaders = (token: string) => ({
  'Accept': 'application/json',
  'Content-Type': 'application/json',
  'token': token
});

// Enviar mensagem de texto
export const sendTextMessage = async (
  leadId: string,
  text: string,
  options: SendTextOptions = {}
): Promise<{ success: boolean; error?: string; data?: Record<string, unknown> }> => {
  const instance = await getUazapiInstance();
  
  if (!instance || !instance.server_url || !instance.token) {
    return { success: false, error: 'Instância UAZAPI não configurada' };
  }
  
  const number = formatNumber(leadId);
  
  try {
    const response = await fetch(`${instance.server_url}/send/text`, {
      method: 'POST',
      headers: getHeaders(instance.token),
      body: JSON.stringify({
        number,
        text,
        options: {
          delay: options.delay ?? 1200,
          presence: options.presence ?? 'composing',
          linkPreview: options.linkPreview ?? true
        }
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false, error: errorData.message || `Erro HTTP ${response.status}` };
    }
    
    const data = await response.json().catch(() => ({}));
    return { success: true, data };
  } catch (error) {
    console.error('Erro ao enviar mensagem de texto:', error);
    return { success: false, error: 'Erro de conexão com UAZAPI' };
  }
};

// Enviar mídia (imagem, vídeo, documento)
export const sendMediaMessage = async (
  leadId: string,
  mediaUrl: string,
  mediaType: 'image' | 'video' | 'document',
  caption?: string,
  options: SendMediaOptions = {}
): Promise<{ success: boolean; error?: string; data?: Record<string, unknown> }> => {
  const instance = await getUazapiInstance();
  
  if (!instance || !instance.server_url || !instance.token) {
    return { success: false, error: 'Instância UAZAPI não configurada' };
  }
  
  const number = formatNumber(leadId);
  
  try {
    const response = await fetch(`${instance.server_url}/send/media`, {
      method: 'POST',
      headers: getHeaders(instance.token),
      body: JSON.stringify({
        number,
        options: {
          delay: options.delay ?? 1200,
          presence: options.presence ?? 'composing'
        },
        mediaMessage: {
          mediatype: mediaType,
          caption: caption || '',
          media: mediaUrl
        }
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false, error: errorData.message || `Erro HTTP ${response.status}` };
    }
    
    const data = await response.json().catch(() => ({}));
    return { success: true, data };
  } catch (error) {
    console.error('Erro ao enviar mídia:', error);
    return { success: false, error: 'Erro de conexão com UAZAPI' };
  }
};

// Enviar áudio (PTT - Push to Talk)
export const sendAudioMessage = async (
  leadId: string,
  audioUrl: string,
  options: SendMediaOptions = {}
): Promise<{ success: boolean; error?: string; data?: Record<string, unknown> }> => {
  const instance = await getUazapiInstance();
  
  if (!instance || !instance.server_url || !instance.token) {
    return { success: false, error: 'Instância UAZAPI não configurada' };
  }
  
  const number = formatNumber(leadId);
  
  try {
    const response = await fetch(`${instance.server_url}/send/whatsappAudio`, {
      method: 'POST',
      headers: getHeaders(instance.token),
      body: JSON.stringify({
        number,
        options: {
          delay: options.delay ?? 1200,
          presence: options.presence ?? 'recording'
        },
        audioMessage: {
          audio: audioUrl
        }
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false, error: errorData.message || `Erro HTTP ${response.status}` };
    }
    
    const data = await response.json().catch(() => ({}));
    return { success: true, data };
  } catch (error) {
    console.error('Erro ao enviar áudio:', error);
    return { success: false, error: 'Erro de conexão com UAZAPI' };
  }
};

// Determinar tipo de mídia baseado na extensão do arquivo
export const getMediaTypeFromFile = (fileName: string): 'image' | 'video' | 'document' => {
  const ext = fileName.toLowerCase().split('.').pop();
  
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext || '')) {
    return 'image';
  }
  
  if (['mp4', 'webm', 'mov', 'avi'].includes(ext || '')) {
    return 'video';
  }
  
  return 'document';
};
