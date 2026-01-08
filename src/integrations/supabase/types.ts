export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      agentes: {
        Row: {
          id_cliente: number
          prompt: string | null
        }
        Insert: {
          id_cliente: number
          prompt?: string | null
        }
        Update: {
          id_cliente?: number
          prompt?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agentes_id_cliente_fkey"
            columns: ["id_cliente"]
            isOneToOne: true
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      assinaturas: {
        Row: {
          criado_em: string | null
          desconto_isPercentual: boolean | null
          desconto_valor: number | null
          descricao: string | null
          forma_pgto: string | null
          id: string
          id_cliente: string
          primeiro_vencimento: string | null
          recorrencia: string | null
          valor: number | null
        }
        Insert: {
          criado_em?: string | null
          desconto_isPercentual?: boolean | null
          desconto_valor?: number | null
          descricao?: string | null
          forma_pgto?: string | null
          id: string
          id_cliente: string
          primeiro_vencimento?: string | null
          recorrencia?: string | null
          valor?: number | null
        }
        Update: {
          criado_em?: string | null
          desconto_isPercentual?: boolean | null
          desconto_valor?: number | null
          descricao?: string | null
          forma_pgto?: string | null
          id?: string
          id_cliente?: string
          primeiro_vencimento?: string | null
          recorrencia?: string | null
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "assinaturas_id_cliente_fkey"
            columns: ["id_cliente"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id_asaas"]
          },
        ]
      }
      atividades: {
        Row: {
          concluida: boolean | null
          concluida_em: string | null
          criada_em: string
          criada_por: number | null
          datetime: string | null
          id: number
          id_lead: string | null
          id_responsavel: number | null
          tipo: string | null
        }
        Insert: {
          concluida?: boolean | null
          concluida_em?: string | null
          criada_em?: string
          criada_por?: number | null
          datetime?: string | null
          id?: number
          id_lead?: string | null
          id_responsavel?: number | null
          tipo?: string | null
        }
        Update: {
          concluida?: boolean | null
          concluida_em?: string | null
          criada_em?: string
          criada_por?: number | null
          datetime?: string | null
          id?: number
          id_lead?: string | null
          id_responsavel?: number | null
          tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "atividades_criada_por_fkey"
            columns: ["criada_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "atividades_id_lead_fkey"
            columns: ["id_lead"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "atividades_id_responsavel_fkey"
            columns: ["id_responsavel"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      canais_origem: {
        Row: {
          id: number
          id_cliente: number | null
          nome: string | null
        }
        Insert: {
          id?: number
          id_cliente?: number | null
          nome?: string | null
        }
        Update: {
          id?: number
          id_cliente?: number | null
          nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "canais_origem_id_cliente_fkey"
            columns: ["id_cliente"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          ativo: boolean | null
          aviso_previo: boolean | null
          cnpj: string | null
          cpf: string | null
          criado_em: string | null
          email: string | null
          endereco_bairro: string | null
          endereco_cep: string | null
          endereco_cidade: string | null
          endereco_complemento: string | null
          endereco_completo: string | null
          endereco_estado: string | null
          endereco_numero: string | null
          endereco_pais: string | null
          endereco_rua: string | null
          free_trial: boolean | null
          id: number
          id_asaas: string | null
          id_plano: number | null
          inadimplente: boolean | null
          nome: string | null
          pessoa_fisica: boolean | null
          telefone: string | null
        }
        Insert: {
          ativo?: boolean | null
          aviso_previo?: boolean | null
          cnpj?: string | null
          cpf?: string | null
          criado_em?: string | null
          email?: string | null
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_cidade?: string | null
          endereco_complemento?: string | null
          endereco_completo?: string | null
          endereco_estado?: string | null
          endereco_numero?: string | null
          endereco_pais?: string | null
          endereco_rua?: string | null
          free_trial?: boolean | null
          id?: number
          id_asaas?: string | null
          id_plano?: number | null
          inadimplente?: boolean | null
          nome?: string | null
          pessoa_fisica?: boolean | null
          telefone?: string | null
        }
        Update: {
          ativo?: boolean | null
          aviso_previo?: boolean | null
          cnpj?: string | null
          cpf?: string | null
          criado_em?: string | null
          email?: string | null
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_cidade?: string | null
          endereco_complemento?: string | null
          endereco_completo?: string | null
          endereco_estado?: string | null
          endereco_numero?: string | null
          endereco_pais?: string | null
          endereco_rua?: string | null
          free_trial?: boolean | null
          id?: number
          id_asaas?: string | null
          id_plano?: number | null
          inadimplente?: boolean | null
          nome?: string | null
          pessoa_fisica?: boolean | null
          telefone?: string | null
        }
        Relationships: []
      }
      cobrancas: {
        Row: {
          antecipada: boolean | null
          data_criada: string | null
          data_pagamento: string | null
          data_recebimento: string | null
          data_vencimento: string | null
          desconto_isPercentual: boolean | null
          desconto_valor: number | null
          descricao: string | null
          forma_pgto: string | null
          id: string
          id_assinatura: string | null
          id_cliente: string | null
          id_parcelamento: string | null
          status: string | null
          valor: number | null
        }
        Insert: {
          antecipada?: boolean | null
          data_criada?: string | null
          data_pagamento?: string | null
          data_recebimento?: string | null
          data_vencimento?: string | null
          desconto_isPercentual?: boolean | null
          desconto_valor?: number | null
          descricao?: string | null
          forma_pgto?: string | null
          id: string
          id_assinatura?: string | null
          id_cliente?: string | null
          id_parcelamento?: string | null
          status?: string | null
          valor?: number | null
        }
        Update: {
          antecipada?: boolean | null
          data_criada?: string | null
          data_pagamento?: string | null
          data_recebimento?: string | null
          data_vencimento?: string | null
          desconto_isPercentual?: boolean | null
          desconto_valor?: number | null
          descricao?: string | null
          forma_pgto?: string | null
          id?: string
          id_assinatura?: string | null
          id_cliente?: string | null
          id_parcelamento?: string | null
          status?: string | null
          valor?: number | null
        }
        Relationships: []
      }
      convites: {
        Row: {
          aceito: boolean | null
          criado_em: string | null
          criado_por: string | null
          email: string
          expira_em: string
          id: string
          id_cliente: number
          role: Database["public"]["Enums"]["app_role"]
          token: string
        }
        Insert: {
          aceito?: boolean | null
          criado_em?: string | null
          criado_por?: string | null
          email: string
          expira_em: string
          id?: string
          id_cliente: number
          role?: Database["public"]["Enums"]["app_role"]
          token: string
        }
        Update: {
          aceito?: boolean | null
          criado_em?: string | null
          criado_por?: string | null
          email?: string
          expira_em?: string
          id?: string
          id_cliente?: number
          role?: Database["public"]["Enums"]["app_role"]
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "convites_id_cliente_fkey"
            columns: ["id_cliente"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      etapas: {
        Row: {
          id: number
          id_funil: number | null
          isLost: boolean | null
          isStart: boolean | null
          isWon: boolean | null
          nome: string | null
          posicao: number | null
        }
        Insert: {
          id?: number
          id_funil?: number | null
          isLost?: boolean | null
          isStart?: boolean | null
          isWon?: boolean | null
          nome?: string | null
          posicao?: number | null
        }
        Update: {
          id?: number
          id_funil?: number | null
          isLost?: boolean | null
          isStart?: boolean | null
          isWon?: boolean | null
          nome?: string | null
          posicao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "etapas_id_funil_fkey"
            columns: ["id_funil"]
            isOneToOne: false
            referencedRelation: "funis"
            referencedColumns: ["id"]
          },
        ]
      }
      followups: {
        Row: {
          caption: string | null
          content: string | null
          "enviar aos domingos": boolean | null
          "enviar aos sabados": boolean | null
          fup_number: number | null
          id: string
          id_cliente: number
          intervalo_entre_fup: string | null
          "quanto tempo após estar sem resposta?": string | null
          "somente horário comercial?": boolean | null
          "unidade de medida (hours / minutes)": string | null
        }
        Insert: {
          caption?: string | null
          content?: string | null
          "enviar aos domingos"?: boolean | null
          "enviar aos sabados"?: boolean | null
          fup_number?: number | null
          id?: string
          id_cliente: number
          intervalo_entre_fup?: string | null
          "quanto tempo após estar sem resposta?"?: string | null
          "somente horário comercial?"?: boolean | null
          "unidade de medida (hours / minutes)"?: string | null
        }
        Update: {
          caption?: string | null
          content?: string | null
          "enviar aos domingos"?: boolean | null
          "enviar aos sabados"?: boolean | null
          fup_number?: number | null
          id?: string
          id_cliente?: number
          intervalo_entre_fup?: string | null
          "quanto tempo após estar sem resposta?"?: string | null
          "somente horário comercial?"?: boolean | null
          "unidade de medida (hours / minutes)"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "followups_id_cliente_fkey"
            columns: ["id_cliente"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      funis: {
        Row: {
          id: number
          id_cliente: number | null
          nome: string | null
        }
        Insert: {
          id?: number
          id_cliente?: number | null
          nome?: string | null
        }
        Update: {
          id?: number
          id_cliente?: number | null
          nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "funis_id_cliente_fkey"
            columns: ["id_cliente"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      historico_alteracoes: {
        Row: {
          campo: string | null
          criado_em: string | null
          id: number
          id_lead: string | null
          id_usuario: number | null
          valor_anterior: string | null
          valor_atual: string | null
        }
        Insert: {
          campo?: string | null
          criado_em?: string | null
          id: number
          id_lead?: string | null
          id_usuario?: number | null
          valor_anterior?: string | null
          valor_atual?: string | null
        }
        Update: {
          campo?: string | null
          criado_em?: string | null
          id?: number
          id_lead?: string | null
          id_usuario?: number | null
          valor_anterior?: string | null
          valor_atual?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "historico_alteracoes_id_lead_fkey"
            columns: ["id_lead"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historico_alteracoes_id_usuario_fkey"
            columns: ["id_usuario"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      instancias: {
        Row: {
          id: string
          id_cliente: number | null
          id_funil: number | null
          name: string | null
          numeros_de_teste: Json[] | null
          owner: string | null
          producao: boolean | null
          profile_name: string | null
          profile_pic: string | null
          responsavel_padrao: number | null
          round_robin: boolean | null
          server_url: string | null
          status: string | null
          token: string | null
          webhook_ativo: boolean | null
          webhook_campos_personalizados: Json | null
          webhook_url: string | null
        }
        Insert: {
          id: string
          id_cliente?: number | null
          id_funil?: number | null
          name?: string | null
          numeros_de_teste?: Json[] | null
          owner?: string | null
          producao?: boolean | null
          profile_name?: string | null
          profile_pic?: string | null
          responsavel_padrao?: number | null
          round_robin?: boolean | null
          server_url?: string | null
          status?: string | null
          token?: string | null
          webhook_ativo?: boolean | null
          webhook_campos_personalizados?: Json | null
          webhook_url?: string | null
        }
        Update: {
          id?: string
          id_cliente?: number | null
          id_funil?: number | null
          name?: string | null
          numeros_de_teste?: Json[] | null
          owner?: string | null
          producao?: boolean | null
          profile_name?: string | null
          profile_pic?: string | null
          responsavel_padrao?: number | null
          round_robin?: boolean | null
          server_url?: string | null
          status?: string | null
          token?: string | null
          webhook_ativo?: boolean | null
          webhook_campos_personalizados?: Json | null
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "instancias_id_cliente_fkey"
            columns: ["id_cliente"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "instancias_id_funil_fkey"
            columns: ["id_funil"]
            isOneToOne: false
            referencedRelation: "funis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "instancias_responsavel_padrao_fkey"
            columns: ["responsavel_padrao"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          cargo: string | null
          cidade: string | null
          criado_em: string
          email: string | null
          empresa: string | null
          endereco: string | null
          estado: string | null
          etapa: number | null
          fase: number | null
          funil: number | null
          fup1: boolean | null
          fup2: boolean | null
          fup3: boolean | null
          fup4: boolean | null
          fup5: boolean | null
          fup6: boolean | null
          id: string
          Id_cliente: number | null
          id_externo1: string | null
          id_externo2: string | null
          id_externo3: string | null
          instancia: string | null
          name: string | null
          observacoes: string | null
          origem: number | null
          responsavel: number | null
          status: string | null
          telefone_secundario: string | null
          transferido: boolean | null
          ultima_msg_agente: string | null
          ultima_msg_conversa: string | null
          ultima_msg_lead: string | null
          ultima_msg_responsavel: string | null
          ultimo_fup: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_id: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          valor_potencial: number | null
        }
        Insert: {
          cargo?: string | null
          cidade?: string | null
          criado_em: string
          email?: string | null
          empresa?: string | null
          endereco?: string | null
          estado?: string | null
          etapa?: number | null
          fase?: number | null
          funil?: number | null
          fup1?: boolean | null
          fup2?: boolean | null
          fup3?: boolean | null
          fup4?: boolean | null
          fup5?: boolean | null
          fup6?: boolean | null
          id: string
          Id_cliente?: number | null
          id_externo1?: string | null
          id_externo2?: string | null
          id_externo3?: string | null
          instancia?: string | null
          name?: string | null
          observacoes?: string | null
          origem?: number | null
          responsavel?: number | null
          status?: string | null
          telefone_secundario?: string | null
          transferido?: boolean | null
          ultima_msg_agente?: string | null
          ultima_msg_conversa?: string | null
          ultima_msg_lead?: string | null
          ultima_msg_responsavel?: string | null
          ultimo_fup?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_id?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          valor_potencial?: number | null
        }
        Update: {
          cargo?: string | null
          cidade?: string | null
          criado_em?: string
          email?: string | null
          empresa?: string | null
          endereco?: string | null
          estado?: string | null
          etapa?: number | null
          fase?: number | null
          funil?: number | null
          fup1?: boolean | null
          fup2?: boolean | null
          fup3?: boolean | null
          fup4?: boolean | null
          fup5?: boolean | null
          fup6?: boolean | null
          id?: string
          Id_cliente?: number | null
          id_externo1?: string | null
          id_externo2?: string | null
          id_externo3?: string | null
          instancia?: string | null
          name?: string | null
          observacoes?: string | null
          origem?: number | null
          responsavel?: number | null
          status?: string | null
          telefone_secundario?: string | null
          transferido?: boolean | null
          ultima_msg_agente?: string | null
          ultima_msg_conversa?: string | null
          ultima_msg_lead?: string | null
          ultima_msg_responsavel?: string | null
          ultimo_fup?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_id?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          valor_potencial?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_Id_cliente_fkey"
            columns: ["Id_cliente"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_origem_fkey"
            columns: ["origem"]
            isOneToOne: false
            referencedRelation: "canais_origem"
            referencedColumns: ["id"]
          },
        ]
      }
      mensagens: {
        Row: {
          caption: string | null
          content: string | null
          criada_em: string | null
          fromAgent: boolean | null
          fromMe: boolean | null
          id: string
          id_instancia: string | null
          id_lead: string | null
          mediaURL: string | null
          quoted_id: string | null
          status: string | null
          type: string | null
        }
        Insert: {
          caption?: string | null
          content?: string | null
          criada_em?: string | null
          fromAgent?: boolean | null
          fromMe?: boolean | null
          id: string
          id_instancia?: string | null
          id_lead?: string | null
          mediaURL?: string | null
          quoted_id?: string | null
          status?: string | null
          type?: string | null
        }
        Update: {
          caption?: string | null
          content?: string | null
          criada_em?: string | null
          fromAgent?: boolean | null
          fromMe?: boolean | null
          id?: string
          id_instancia?: string | null
          id_lead?: string | null
          mediaURL?: string | null
          quoted_id?: string | null
          status?: string | null
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mensagens_id_instancia_fkey"
            columns: ["id_instancia"]
            isOneToOne: false
            referencedRelation: "instancias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mensagens_id_lead_fkey"
            columns: ["id_lead"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      motivos_perda: {
        Row: {
          id_cliente: number
          nome: string
        }
        Insert: {
          id_cliente?: number
          nome: string
        }
        Update: {
          id_cliente?: number
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "motivos_perda_id_cliente_fkey"
            columns: ["id_cliente"]
            isOneToOne: true
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      n8n_chat_histories: {
        Row: {
          id: number
          message: Json
          session_id: string
        }
        Insert: {
          id?: number
          message: Json
          session_id: string
        }
        Update: {
          id?: number
          message?: Json
          session_id?: string
        }
        Relationships: []
      }
      notificacoes: {
        Row: {
          criada_em: string | null
          descricao: string | null
          id: string
          id_cliente: number
          id_lead: string | null
          lida: boolean | null
          tipo: string
          titulo: string
        }
        Insert: {
          criada_em?: string | null
          descricao?: string | null
          id?: string
          id_cliente: number
          id_lead?: string | null
          lida?: boolean | null
          tipo: string
          titulo: string
        }
        Update: {
          criada_em?: string | null
          descricao?: string | null
          id?: string
          id_cliente?: number
          id_lead?: string | null
          lida?: boolean | null
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_id_lead_fkey"
            columns: ["id_lead"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      parcelamentos: {
        Row: {
          desconto_isPercentual: boolean | null
          desconto_valor: number | null
          descricao: string | null
          forma_pgto: string | null
          gerado_em: string
          id: string
          id_cliente: string | null
          primeiro_vencimento: string | null
          qtd_parcelas: number | null
          valor_parcela: number | null
          valor_total: number | null
        }
        Insert: {
          desconto_isPercentual?: boolean | null
          desconto_valor?: number | null
          descricao?: string | null
          forma_pgto?: string | null
          gerado_em?: string
          id: string
          id_cliente?: string | null
          primeiro_vencimento?: string | null
          qtd_parcelas?: number | null
          valor_parcela?: number | null
          valor_total?: number | null
        }
        Update: {
          desconto_isPercentual?: boolean | null
          desconto_valor?: number | null
          descricao?: string | null
          forma_pgto?: string | null
          gerado_em?: string
          id?: string
          id_cliente?: string | null
          primeiro_vencimento?: string | null
          qtd_parcelas?: number | null
          valor_parcela?: number | null
          valor_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "parcelamentos_id_cliente_fkey"
            columns: ["id_cliente"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id_asaas"]
          },
        ]
      }
      profiles: {
        Row: {
          atualizado_em: string | null
          avatar_url: string | null
          criado_em: string | null
          empresa: string | null
          id: string
          id_cliente: number | null
          nome: string | null
          primeiro_acesso: boolean | null
          senha_provisoria: boolean | null
          telefone: string | null
        }
        Insert: {
          atualizado_em?: string | null
          avatar_url?: string | null
          criado_em?: string | null
          empresa?: string | null
          id: string
          id_cliente?: number | null
          nome?: string | null
          primeiro_acesso?: boolean | null
          senha_provisoria?: boolean | null
          telefone?: string | null
        }
        Update: {
          atualizado_em?: string | null
          avatar_url?: string | null
          criado_em?: string | null
          empresa?: string | null
          id?: string
          id_cliente?: number | null
          nome?: string | null
          primeiro_acesso?: boolean | null
          senha_provisoria?: boolean | null
          telefone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_cliente_fkey"
            columns: ["id_cliente"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      round_robin: {
        Row: {
          id_cliente: number | null
          ultimo_index: number | null
        }
        Insert: {
          id_cliente?: number | null
          ultimo_index?: number | null
        }
        Update: {
          id_cliente?: number | null
          ultimo_index?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "round_robin_id_cliente_fkey"
            columns: ["id_cliente"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "round_robin_ultimo_index_fkey"
            columns: ["ultimo_index"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      usuarios: {
        Row: {
          criado_em: string | null
          email: string | null
          id: number
          id_cliente: number | null
          instancias: string | null
          isAdmin: boolean | null
          nome: string | null
        }
        Insert: {
          criado_em?: string | null
          email?: string | null
          id?: number
          id_cliente?: number | null
          instancias?: string | null
          isAdmin?: boolean | null
          nome?: string | null
        }
        Update: {
          criado_em?: string | null
          email?: string | null
          id?: number
          id_cliente?: number | null
          instancias?: string | null
          isAdmin?: boolean | null
          nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "usuarios_id_cliente_fkey"
            columns: ["id_cliente"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuarios_instancias_fkey"
            columns: ["instancias"]
            isOneToOne: false
            referencedRelation: "instancias"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_logs: {
        Row: {
          created_at: string
          error_message: string | null
          event_type: string | null
          id: string
          id_cliente: number | null
          instance_name: string | null
          owner: string | null
          payload: Json | null
          processing_time_ms: number | null
          request_id: string
          status: string | null
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          event_type?: string | null
          id?: string
          id_cliente?: number | null
          instance_name?: string | null
          owner?: string | null
          payload?: Json | null
          processing_time_ms?: number | null
          request_id: string
          status?: string | null
        }
        Update: {
          created_at?: string
          error_message?: string | null
          event_type?: string | null
          id?: string
          id_cliente?: number | null
          instance_name?: string | null
          owner?: string | null
          payload?: Json | null
          processing_time_ms?: number | null
          request_id?: string
          status?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_client_id: { Args: never; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
