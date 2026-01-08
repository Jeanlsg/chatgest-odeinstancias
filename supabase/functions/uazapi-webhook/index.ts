import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Helper para logs estruturados
function logEvent(type: string, data: Record<string, unknown>) {
  const timestamp = new Date().toISOString();
  console.log(JSON.stringify({
    timestamp,
    type,
    ...data
  }, null, 2));
}

// Função para baixar URL de mídia do UAZAPI
async function downloadMediaUrl(
  baseUrl: string, 
  token: string, 
  messageId: string, 
  requestId: string
): Promise<string | null> {
  try {
    logEvent('MEDIA_DOWNLOAD_START', { requestId, baseUrl, messageId });
    
    const response = await fetch(`${baseUrl}/message/download`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'token': token
      },
      body: JSON.stringify({
        id: messageId,
        return_base64: false,
        return_link: true
      })
    });

    if (!response.ok) {
      logEvent('MEDIA_DOWNLOAD_ERROR', { 
        requestId, 
        status: response.status, 
        statusText: response.statusText 
      });
      return null;
    }

    const data = await response.json();
    
    // A resposta é um array com o objeto contendo fileURL
    if (Array.isArray(data) && data.length > 0 && data[0].fileURL) {
      logEvent('MEDIA_DOWNLOAD_SUCCESS', { requestId, fileURL: data[0].fileURL });
      return data[0].fileURL;
    }
    
    // Também verificar se é objeto direto
    if (data.fileURL) {
      logEvent('MEDIA_DOWNLOAD_SUCCESS', { requestId, fileURL: data.fileURL });
      return data.fileURL;
    }

    logEvent('MEDIA_DOWNLOAD_NO_URL', { requestId, data });
    return null;
  } catch (err) {
    logEvent('MEDIA_DOWNLOAD_EXCEPTION', { 
      requestId, 
      error: err instanceof Error ? err.message : 'Unknown' 
    });
    return null;
  }
}

// deno-lint-ignore no-explicit-any
type AnyRecord = Record<string, any>;

serve(async (req) => {
  const requestId = crypto.randomUUID().slice(0, 8);
  const startTime = Date.now();

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  let logStatus = 'received';
  let logError: string | null = null;
  let payload: AnyRecord = {};
  let idCliente: number | null = null;

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  try {
    payload = await req.json();
    
    const eventType = payload.event || payload.type || payload.EventType || 'unknown';
    const instanceName = payload.instanceName || payload.instance?.name || 'unknown';
    const owner = payload.owner || payload.instance?.owner || 'unknown';
    
    // Log detalhado do evento recebido
    logEvent('WEBHOOK_RECEIVED', {
      requestId,
      event: eventType,
      instanceName,
      owner,
      hasMessage: !!payload.message,
      hasChat: !!payload.chat,
      payloadKeys: Object.keys(payload)
    });

    // Log do payload completo para debug
    console.log(`[${requestId}] Full payload:`, JSON.stringify(payload, null, 2));

    // Buscar instância configurada pelo owner (número do WhatsApp conectado)
    // Prioriza a configuração salva no Supabase em vez do payload
    const ownerFromPayload = payload.owner || payload.instance?.owner || payload.message?.owner || '';
    let configuredInstance: { 
      id: string; 
      id_cliente: number | null; 
      server_url: string | null; 
      token: string | null; 
      id_funil: number | null;
      webhook_url: string | null;
      webhook_campos_personalizados: Array<{ key: string; value: string }> | null;
      webhook_ativo: boolean | null;
      name: string | null;
    } | null = null;
    
    if (ownerFromPayload) {
      const { data: instancia } = await supabase
        .from('instancias')
        .select('id, id_cliente, server_url, token, id_funil, webhook_url, webhook_campos_personalizados, webhook_ativo, name')
        .eq('owner', String(ownerFromPayload))
        .maybeSingle();
      
      if (instancia) {
        configuredInstance = instancia;
        idCliente = instancia.id_cliente;
        logEvent('INSTANCE_FOUND_BY_OWNER', { requestId, owner: ownerFromPayload, instanceId: instancia.id, webhookAtivo: instancia.webhook_ativo });
      }
    }
    
    // Fallback: buscar pelo token do payload se não encontrou pelo owner
    if (!configuredInstance) {
      const instanceIdFromPayload = payload.instance?.id || payload.instanceId || payload.token || payload.message?.owner;
      if (instanceIdFromPayload) {
        const { data: instancia } = await supabase
          .from('instancias')
          .select('id, id_cliente, server_url, token, id_funil, webhook_url, webhook_campos_personalizados, webhook_ativo, name')
          .eq('token', String(instanceIdFromPayload))
          .maybeSingle();
        
        if (instancia) {
          configuredInstance = instancia;
          idCliente = instancia.id_cliente;
          logEvent('INSTANCE_FOUND_BY_TOKEN', { requestId, token: instanceIdFromPayload, instanceId: instancia.id, webhookAtivo: instancia.webhook_ativo });
        }
      }
    }

    // Identificar o tipo de evento
    const eventTypeInternal = payload.event || payload.type || payload.EventType;

    // Processar eventos de mensagem
    if (eventTypeInternal === 'messages.upsert' || eventTypeInternal === 'message' || eventTypeInternal === 'messages') {
      logEvent('PROCESSING_MESSAGE', { requestId, eventType: eventTypeInternal });
      
      const messageData: AnyRecord = payload.data || payload.message || payload;
      
      // Extrair dados da mensagem
      const messageId = messageData.key?.id || messageData.id || messageData.messageId || messageData.messageid;
      const remoteJid = messageData.key?.remoteJid || messageData.remoteJid || messageData.from || messageData.to || messageData.chatid;
      const fromMe = messageData.key?.fromMe ?? messageData.fromMe ?? false;
      
      // Usar o ID da instância configurada no Supabase
      const msgInstanceId = configuredInstance?.id || payload.instance?.id || payload.instanceId || payload.token || messageData.owner;
      
      logEvent('MESSAGE_EXTRACTED', {
        requestId,
        messageId,
        remoteJid,
        fromMe,
        instanceId: msgInstanceId,
        usingConfiguredInstance: !!configuredInstance,
        senderName: messageData.senderName || payload.chat?.wa_name || 'unknown'
      });
      
      // Extrair conteúdo da mensagem seguindo a lógica UAZAPI
      // Prioridade 1: payload.mensagem (texto direto do UAZAPI)
      // Prioridade 2: payload.payload_original.message.id (para mídia, precisamos baixar)
      let content = '';
      let type = 'text';
      let mediaURL: string | null = null;
      let caption: string | null = null;

      // IMPORTANTE: Usar BaseUrl e token da configuração salva no Supabase (prioridade)
      // Isso garante que sempre usamos o token definido em "Configuração UAZAPI"
      const baseUrl = configuredInstance?.server_url || payload.BaseUrl || payload.baseUrl || payload.instance?.BaseUrl || '';
      const apiToken = configuredInstance?.token || payload.token || payload.instance?.token || msgInstanceId || '';
      
      // Determinar tipo de mensagem do payload_original
      const payloadOriginal = payload.payload_original || {};
      const originalMessage = payloadOriginal.message || {};
      const messageType = originalMessage.messageType || messageData.message?.messageType || messageData.messageType || payload.messageType || '';
      const msgType = messageData.message?.type || messageData.type || payloadOriginal.type || 'text';

      // ID da mensagem original para download de mídia
      const originalMessageId = originalMessage.id || payloadOriginal.id || messageId;

      logEvent('MESSAGE_TYPE_CHECK', {
        requestId,
        messageType,
        msgType,
        hasPayloadOriginal: !!payload.payload_original,
        hasMensagem: !!payload.mensagem,
        originalMessageId,
        payloadOriginalKeys: Object.keys(payloadOriginal),
        originalMessageKeys: Object.keys(originalMessage)
      });

      // Verificar se é texto ou mídia
      const isText = msgType === 'text' || 
                     messageType === 'ExtendedTextMessage' || 
                     messageType === 'Conversation' ||
                     messageType === 'conversation' ||
                     messageType === 'extendedTextMessage';

      // Verificar se é áudio/PTT
      const isAudio = messageType === 'audioMessage' || 
                      messageType === 'AudioMessage' || 
                      messageType === 'pttMessage' || 
                      messageType === 'PttMessage' ||
                      msgType === 'audio' ||
                      msgType === 'ptt';

      // PRIORIDADE 1: Usar payload.mensagem para texto (formato UAZAPI)
      if (payload.mensagem && typeof payload.mensagem === 'string') {
        content = payload.mensagem;
        type = 'text';
        logEvent('CONTENT_FROM_MENSAGEM', { requestId, content: content.substring(0, 100) });
      }
      // PRIORIDADE 2: Para áudio/PTT - NÃO tem payload.mensagem, usar payload_original.message.id
      else if (isAudio || (!payload.mensagem && originalMessageId && !isText)) {
        // É mídia (áudio ou outro tipo)
        const mediaId = originalMessageId;
        
        // Determinar tipo específico de mídia
        if (isAudio) {
          type = messageType.toLowerCase().includes('ptt') || msgType === 'ptt' ? 'ptt' : 'audio';
          content = '🎤 Mensagem de voz';
          logEvent('AUDIO_DETECTED', { requestId, mediaId, type, messageType, msgType });
        } else if (messageType === 'imageMessage' || messageType === 'ImageMessage') {
          type = 'image';
          caption = originalMessage.imageMessage?.caption || payloadOriginal.caption || '';
        } else if (messageType === 'videoMessage' || messageType === 'VideoMessage') {
          type = 'video';
          caption = originalMessage.videoMessage?.caption || payloadOriginal.caption || '';
        } else if (messageType === 'documentMessage' || messageType === 'DocumentMessage') {
          type = 'document';
          caption = originalMessage.documentMessage?.fileName || payloadOriginal.fileName || '';
        } else if (messageType === 'stickerMessage' || messageType === 'StickerMessage') {
          type = 'sticker';
        } else {
          type = messageType?.toLowerCase().replace('message', '') || 'media';
        }
        
        // Baixar URL da mídia usando o ID da mensagem
        if (baseUrl && apiToken && mediaId) {
          logEvent('DOWNLOADING_MEDIA', { requestId, mediaId, type, messageType, baseUrl: baseUrl.substring(0, 30) });
          mediaURL = await downloadMediaUrl(baseUrl, apiToken, mediaId, requestId);
          
          // Se conseguiu baixar a mídia
          if (mediaURL) {
            logEvent('MEDIA_URL_OBTAINED', { requestId, mediaURL: mediaURL.substring(0, 100), type });
            
            // Para DOCUMENTOS: usar diretamente a URL do UAZAPI (já tem extensão correta)
            if (type === 'document') {
              logEvent('DOCUMENT_USING_DIRECT_URL', { requestId, mediaURL });
              // Não faz upload, mantém a URL original do UAZAPI
            } 
            // Para outros tipos (audio, imagem, video, sticker): fazer upload para o Storage
            else {
              try {
                const fileResponse = await fetch(mediaURL);
                if (fileResponse.ok) {
                  const blob = await fileResponse.blob();
                  
                  // Determinar extensão correta baseada no tipo
                  let fileExt = 'bin';
                  if (type === 'audio' || type === 'ptt') {
                    fileExt = 'ogg';
                  } else if (type === 'image') {
                    fileExt = 'jpg';
                  } else if (type === 'video') {
                    fileExt = 'mp4';
                  } else if (type === 'sticker') {
                    fileExt = 'webp';
                  }
                  
                  const fileName = `webhook/${Date.now()}_${mediaId.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30)}.${fileExt}`;
                  
                  const { data: uploadData, error: uploadError } = await supabase.storage
                    .from('midias')
                    .upload(fileName, blob, {
                      contentType: blob.type || `${type === 'audio' || type === 'ptt' ? 'audio/ogg' : type + '/*'}`,
                      upsert: true
                    });

                  if (!uploadError && uploadData) {
                    const { data: publicUrlData } = supabase.storage
                      .from('midias')
                      .getPublicUrl(fileName);
                    
                    if (publicUrlData?.publicUrl) {
                      mediaURL = publicUrlData.publicUrl;
                      logEvent('MEDIA_UPLOADED_TO_STORAGE', { requestId, fileName, publicUrl: mediaURL });
                    }
                  } else {
                    logEvent('MEDIA_UPLOAD_ERROR', { requestId, error: uploadError?.message });
                  }
                }
              } catch (uploadErr) {
                logEvent('MEDIA_UPLOAD_EXCEPTION', { requestId, error: uploadErr instanceof Error ? uploadErr.message : 'Unknown' });
                // Continuar com a URL original se o upload falhar
              }
            }
          }
        } else {
          logEvent('MEDIA_DOWNLOAD_SKIPPED', { requestId, hasBaseUrl: !!baseUrl, hasToken: !!apiToken, hasMediaId: !!mediaId });
        }
      }
      // FALLBACK: Formatos antigos de extração
      else if (messageData.message) {
        if (messageData.message.conversation) {
          content = messageData.message.conversation;
          type = 'text';
        } else if (messageData.message.extendedTextMessage) {
          // Extrair apenas o texto, ignorando o objeto JSON
          const extendedText = messageData.message.extendedTextMessage;
          content = typeof extendedText === 'string' ? extendedText : (extendedText.text || '');
          type = 'text';
        } else if (messageData.message.imageMessage) {
          type = 'image';
          caption = messageData.message.imageMessage.caption || '';
          const mediaId = messageData.message.imageMessage.url || messageId;
          if (baseUrl && apiToken && mediaId) {
            mediaURL = await downloadMediaUrl(baseUrl, apiToken, mediaId, requestId);
          }
        } else if (messageData.message.videoMessage) {
          type = 'video';
          caption = messageData.message.videoMessage.caption || '';
          const mediaId = messageData.message.videoMessage.url || messageId;
          if (baseUrl && apiToken && mediaId) {
            mediaURL = await downloadMediaUrl(baseUrl, apiToken, mediaId, requestId);
          }
        } else if (messageData.message.audioMessage || messageData.message.pttMessage) {
          // Verificar se é PTT (Push to Talk - áudio de voz)
          const isPtt = !!messageData.message.pttMessage || messageData.message.audioMessage?.ptt === true;
          type = isPtt ? 'ptt' : 'audio';
          content = '🎤 Mensagem de voz';
          const audioMsg = messageData.message.pttMessage || messageData.message.audioMessage;
          const mediaId = audioMsg.url || messageId;
          if (baseUrl && apiToken && mediaId) {
            mediaURL = await downloadMediaUrl(baseUrl, apiToken, mediaId, requestId);
          }
        } else if (messageData.message.documentMessage) {
          type = 'document';
          caption = messageData.message.documentMessage.fileName || '';
          const mediaId = messageData.message.documentMessage.url || messageId;
          if (baseUrl && apiToken && mediaId) {
            mediaURL = await downloadMediaUrl(baseUrl, apiToken, mediaId, requestId);
          }
        } else if (messageData.message.stickerMessage) {
          type = 'sticker';
          const mediaId = messageData.message.stickerMessage.url || messageId;
          if (baseUrl && apiToken && mediaId) {
            mediaURL = await downloadMediaUrl(baseUrl, apiToken, mediaId, requestId);
          }
        }
      } else if (messageData.body || messageData.content || messageData.text) {
        // Formato alternativo do payload
        const rawContent = messageData.body || messageData.content || messageData.text || '';
        
        // Se rawContent é objeto com text, extrair
        if (typeof rawContent === 'object' && rawContent.text) {
          content = rawContent.text;
        } else if (typeof rawContent === 'string') {
          content = rawContent;
        }
        type = 'text';
        caption = messageData.caption || null;
      }

      // Também verificar content.text para formato UAZAPI
      if (!content && messageData.content?.text) {
        content = messageData.content.text;
        type = 'text';
      }

      // Se tiver mediaURL do payload original (já é URL válida)
      if (!mediaURL && (messageData.mediaUrl || messageData.mediaURL || payloadOriginal.mediaUrl)) {
        const existingUrl = messageData.mediaUrl || messageData.mediaURL || payloadOriginal.mediaUrl;
        // Verificar se já é uma URL válida
        if (existingUrl && (existingUrl.startsWith('http://') || existingUrl.startsWith('https://'))) {
          mediaURL = existingUrl;
        }
      }

      logEvent('MESSAGE_CONTENT', {
        requestId,
        type,
        hasContent: !!content,
        contentLength: content?.length || 0,
        hasMedia: !!mediaURL,
        hasCaption: !!caption,
        isText
      });

      // Extrair número do lead do payload_original do UAZAPI
      // Prioriza wa_chatid (formato completo) e phone (número limpo)
      const waChatId = payload.payload_original?.chat?.wa_chatid || '';
      const cleanPhone = payload.payload_original?.chat?.phone || '';
      
      // Usar wa_chatid como ID do lead, ou fallback para o remoteJid limpo
      const leadPhone = waChatId || cleanPhone || remoteJid?.replace('@s.whatsapp.net', '').replace('@g.us', '') || '';
      
      logEvent('LEAD_PHONE_EXTRACTED', { 
        requestId, 
        waChatId, 
        cleanPhone, 
        remoteJid, 
        finalLeadPhone: leadPhone 
      });
      
      // Função para normalizar número de telefone brasileiro
      // Adiciona o 9 se necessário e o sufixo @s.whatsapp.net
      function normalizePhoneNumber(phone: string): string {
        // Remover sufixos do WhatsApp se presentes
        let cleanPhone = phone.replace('@s.whatsapp.net', '').replace('@g.us', '');
        
        // Padrão brasileiro: código país (55) + DDD (2 dígitos) + número
        if (cleanPhone.startsWith('55') && cleanPhone.length >= 10) {
          const countryCode = '55';
          const ddd = cleanPhone.substring(2, 4);
          const rest = cleanPhone.substring(4);
          
          // Se o número tem 8 dígitos (sem o 9), adicionar o 9
          if (rest.length === 8) {
            cleanPhone = `${countryCode}${ddd}9${rest}`;
          }
        }
        
        // Adicionar sufixo @s.whatsapp.net
        return `${cleanPhone}@s.whatsapp.net`;
      }

      // Função para gerar variações do número (com e sem o 9) para busca
      function getPhoneVariations(phone: string): string[] {
        // Remover sufixos do WhatsApp
        const cleanPhone = phone.replace('@s.whatsapp.net', '').replace('@g.us', '');
        const variations: string[] = [
          cleanPhone,
          `${cleanPhone}@s.whatsapp.net`
        ];
        
        // Padrão brasileiro: código país (55) + DDD (2 dígitos) + número
        if (cleanPhone.startsWith('55') && cleanPhone.length >= 10) {
          const countryCode = '55';
          const ddd = cleanPhone.substring(2, 4);
          const rest = cleanPhone.substring(4);
          
          if (rest.length === 8) {
            // Número sem 9: adicionar variação com 9
            const withNine = `${countryCode}${ddd}9${rest}`;
            variations.push(withNine);
            variations.push(`${withNine}@s.whatsapp.net`);
          } else if (rest.length === 9 && rest.startsWith('9')) {
            // Número com 9: adicionar variação sem 9
            const withoutNine = `${countryCode}${ddd}${rest.substring(1)}`;
            variations.push(withoutNine);
            variations.push(`${withoutNine}@s.whatsapp.net`);
          }
        }
        
        return variations;
      }

      // Buscar o lead pelo número de telefone
      let leadId: string | null = null;
      if (leadPhone) {
        // Usar o id_cliente da instância configurada (já buscada no início)
        const clienteId = configuredInstance?.id_cliente || idCliente;

        if (clienteId) {
          // Gerar variações do número para buscar com/sem o 9 e com/sem sufixo
          const phoneVariations = getPhoneVariations(leadPhone);
          
          logEvent('PHONE_VARIATIONS', { requestId, leadPhone, variations: phoneVariations, clienteId });
          
          // Buscar lead por qualquer uma das variações do número
          const { data: lead } = await supabase
            .from('leads')
            .select('id')
            .in('id', phoneVariations)
            .eq('Id_cliente', clienteId)
            .maybeSingle();

          if (lead) {
            leadId = lead.id;
            logEvent('LEAD_FOUND', { requestId, leadId, leadPhone, matchedVariations: phoneVariations });
          } else {
            // Criar lead se não existir
            // IMPORTANTE: Normalizar o ID para formato padrão (com 9 e @s.whatsapp.net)
            const normalizedLeadId = normalizePhoneNumber(leadPhone);
            const leadName = messageData.senderName || payload.chat?.wa_name || payload.chat?.name || '';
            
            logEvent('CREATING_LEAD_WITH_NORMALIZED_ID', { 
              requestId, 
              originalPhone: leadPhone, 
              normalizedId: normalizedLeadId,
              leadName: String(leadName),
              id_funil: configuredInstance?.id_funil
            });
            
            // Buscar etapa inicial do funil vinculado à instância
            let etapaInicial: number | null = null;
            const funilId = configuredInstance?.id_funil;
            
            if (funilId) {
              const { data: primeiraEtapa } = await supabase
                .from('etapas')
                .select('id')
                .eq('id_funil', funilId)
                .eq('isStart', true)
                .maybeSingle();
              
              if (primeiraEtapa) {
                etapaInicial = primeiraEtapa.id;
                logEvent('FOUND_INITIAL_STAGE', { requestId, funilId, etapaInicial });
              } else {
                // Fallback: buscar primeira etapa por posição
                const { data: primeiraEtapaPosicao } = await supabase
                  .from('etapas')
                  .select('id')
                  .eq('id_funil', funilId)
                  .order('posicao', { ascending: true })
                  .limit(1)
                  .maybeSingle();
                
                if (primeiraEtapaPosicao) {
                  etapaInicial = primeiraEtapaPosicao.id;
                  logEvent('FOUND_INITIAL_STAGE_BY_POSITION', { requestId, funilId, etapaInicial });
                }
              }
            }
            
            const { data: newLead, error: leadError } = await supabase
              .from('leads')
              .insert({
                id: normalizedLeadId,
                name: String(leadName),
                Id_cliente: clienteId,
                instancia: msgInstanceId,
                criado_em: new Date().toISOString(),
                status: 'open',
                funil: funilId || null,
                etapa: etapaInicial
              })
              .select('id')
              .single();

            if (!leadError && newLead) {
              leadId = newLead.id;
              logEvent('LEAD_CREATED', { requestId, leadId, normalizedId: normalizedLeadId, leadName: String(leadName) });
            } else {
              logEvent('LEAD_CREATE_ERROR', { requestId, error: leadError?.message, normalizedId: normalizedLeadId });
            }
          }
        } else {
          logEvent('CLIENT_NOT_FOUND', { requestId, owner: ownerFromPayload, leadPhone });
        }
      }

      // Inserir ou atualizar mensagem
      if (messageId) {
        // Parsear timestamp corretamente
        let parsedDate = new Date().toISOString();
        
        // Tentar diferentes fontes de timestamp
        const timestamp = messageData.messageTimestamp || 
                         payloadOriginal.messageTimestamp || 
                         payload.timestamp ||
                         payloadOriginal.timestamp;
        
        if (timestamp) {
          // Verificar se é timestamp em segundos (10 dígitos) ou milissegundos (13 dígitos)
          const tsNum = parseInt(String(timestamp));
          if (!isNaN(tsNum)) {
            // Se for menor que um valor razoável em milissegundos (ano 2000 em ms), multiplicar por 1000
            const tsMs = tsNum < 10000000000 ? tsNum * 1000 : tsNum;
            const date = new Date(tsMs);
            // Validar se a data é razoável (entre 2020 e 2030)
            if (date.getFullYear() >= 2020 && date.getFullYear() <= 2030) {
              parsedDate = date.toISOString();
            } else {
              logEvent('INVALID_TIMESTAMP', { requestId, timestamp, parsedYear: date.getFullYear() });
            }
          }
        }

        const messageRecord = {
          id: messageId,
          content: content || null,
          caption: caption,
          type: type,
          mediaURL: mediaURL,
          fromMe: fromMe,
          fromAgent: false,
          id_lead: leadId,
          id_instancia: msgInstanceId,
          criada_em: parsedDate,
          status: messageData.status || 'received',
          quoted_id: messageData.message?.extendedTextMessage?.contextInfo?.stanzaId || null
        };

        logEvent('MESSAGE_INSERTING', { requestId, messageId, leadId, type, parsedDate });

        const { error: msgError } = await supabase
          .from('mensagens')
          .upsert(messageRecord, { onConflict: 'id' });

        if (msgError) {
          logEvent('MESSAGE_INSERT_ERROR', { requestId, messageId, error: msgError.message });
          return new Response(
            JSON.stringify({ success: false, error: msgError.message }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Atualizar última mensagem do lead
        if (leadId) {
          const updateData: Record<string, string> = {
            ultima_msg_conversa: new Date().toISOString()
          };

          if (fromMe) {
            updateData.ultima_msg_responsavel = new Date().toISOString();
          } else {
            updateData.ultima_msg_lead = new Date().toISOString();
          }

          await supabase
            .from('leads')
            .update(updateData)
            .eq('id', leadId);
            
          logEvent('LEAD_UPDATED', { requestId, leadId, fromMe });
        }

        const elapsed = Date.now() - startTime;
        logEvent('MESSAGE_SYNCED', { requestId, messageId, elapsed: `${elapsed}ms` });
      }
    }

    // Processar eventos de status de conexão
    if (eventTypeInternal === 'connection.update' || eventTypeInternal === 'status') {
      const status = payload.data?.status || payload.status;
      const connInstanceId = payload.instance?.id || payload.instanceId || payload.token;

      logEvent('CONNECTION_UPDATE', { requestId, eventType: eventTypeInternal, status, instanceId: connInstanceId });

      if (connInstanceId && status) {
        const { error } = await supabase
          .from('instancias')
          .update({ status: String(status) })
          .eq('token', String(connInstanceId));

        if (error) {
          logEvent('CONNECTION_UPDATE_ERROR', { requestId, error: error.message });
        } else {
          logEvent('CONNECTION_STATUS_UPDATED', { requestId, instanceId: connInstanceId, status });
        }
      }
    }

    // Processar eventos de status de mensagem (delivered, read, etc)
    if (eventTypeInternal === 'messages.update' || eventTypeInternal === 'message.update') {
      logEvent('MESSAGE_STATUS_UPDATE', { requestId, eventType: eventTypeInternal });
      
      const updates = payload.data || [payload];
      const updatesArray = Array.isArray(updates) ? updates : [updates];
      
      for (const update of updatesArray) {
        const messageId = update.key?.id || update.id;
        const status = update.update?.status || update.status;

        if (messageId && status) {
          const { error } = await supabase
            .from('mensagens')
            .update({ status: String(status) })
            .eq('id', String(messageId));

          if (error) {
            logEvent('MESSAGE_STATUS_ERROR', { requestId, messageId, error: error.message });
          } else {
            logEvent('MESSAGE_STATUS_UPDATED', { requestId, messageId, status });
          }
        }
      }
    }

    logStatus = 'success';
    const totalElapsed = Date.now() - startTime;
    logEvent('WEBHOOK_COMPLETED', { requestId, elapsed: `${totalElapsed}ms` });

    // Salvar log no banco
    await supabase.from('webhook_logs').insert({
      request_id: requestId,
      event_type: String(payload.event || payload.type || payload.EventType || 'unknown'),
      instance_name: payload.instanceName || payload.instance?.name || null,
      owner: payload.owner || payload.instance?.owner || null,
      payload: payload,
      status: logStatus,
      error_message: logError,
      processing_time_ms: totalElapsed,
      id_cliente: idCliente
    });

    // Redirecionar para webhook externo da instância (se configurado)
    if (configuredInstance?.webhook_ativo && configuredInstance?.webhook_url) {
      try {
        const eventTypeInternal = payload.event || payload.type || payload.EventType;
        
        // Só redirecionar eventos de mensagens
        if (eventTypeInternal === 'messages.upsert' || eventTypeInternal === 'message' || eventTypeInternal === 'messages') {
          const messageData = payload.data || payload.message || payload;
          const fromMe = messageData.key?.fromMe ?? messageData.fromMe ?? false;
          
          // Preparar payload para webhook externo
          const externalPayload: Record<string, unknown> = {
            evento: fromMe ? 'mensagem_enviada' : 'mensagem_recebida',
            id_lead: messageData.key?.remoteJid || messageData.remoteJid || messageData.from || messageData.to || messageData.chatid,
            id_mensagem: messageData.key?.id || messageData.id || messageData.messageId || messageData.messageid,
            mensagem: payload.mensagem || messageData.content?.text || messageData.text || messageData.body || '',
            tipo: messageData.type || messageData.messageType || 'text',
            mediaUrl: messageData.mediaUrl || messageData.mediaURL || null,
            caption: messageData.caption || null,
            instancia: configuredInstance.name || payload.instanceName || payload.instance?.name || '',
            instancia_id: configuredInstance.id,
            owner: payload.owner || '',
            criada_em: new Date().toISOString(),
            fromMe: fromMe,
            fromAgent: false,
            enviado_pelo_crm: false,
            origem: fromMe ? 'whatsapp_enviado' : 'whatsapp_recebido',
            payload_original: payload
          };

          // Adicionar campos personalizados da instância
          const camposPersonalizados = configuredInstance.webhook_campos_personalizados || [];
          if (Array.isArray(camposPersonalizados)) {
            for (const campo of camposPersonalizados) {
              if (campo.key && campo.value) {
                externalPayload[campo.key] = campo.value;
              }
            }
          }
          
          // Enviar para webhook da instância de forma assíncrona (não bloqueia a resposta)
          fetch(configuredInstance.webhook_url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(externalPayload)
          }).then(() => {
            logEvent('INSTANCE_WEBHOOK_SENT', { 
              requestId, 
              instanceId: configuredInstance!.id,
              url: configuredInstance!.webhook_url 
            });
          }).catch((webhookErr) => {
            logEvent('INSTANCE_WEBHOOK_ERROR', { 
              requestId, 
              instanceId: configuredInstance!.id,
              error: webhookErr.message 
            });
          });
        }
      } catch (webhookErr) {
        logEvent('INSTANCE_WEBHOOK_ERROR', { requestId, error: webhookErr instanceof Error ? webhookErr.message : 'Unknown' });
      }
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Webhook processed successfully', requestId }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (err) {
    logStatus = 'error';
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    logError = errorMessage;
    logEvent('WEBHOOK_ERROR', { requestId, error: errorMessage, stack: err instanceof Error ? err.stack : undefined });
    
    // Salvar log de erro no banco
    try {
      await supabase.from('webhook_logs').insert({
        request_id: requestId,
        event_type: 'error',
        payload: payload,
        status: logStatus,
        error_message: logError,
        processing_time_ms: Date.now() - startTime,
        id_cliente: idCliente
      });
    } catch (logErr) {
      console.error('Failed to save error log:', logErr);
    }

    return new Response(
      JSON.stringify({ success: false, error: errorMessage, requestId }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});