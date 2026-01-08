import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, Phone, Pencil, MessageCircle, Mail, Building2, MapPin } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Lead {
  id: string;
  name: string | null;
  status: string | null;
  instancia: string | null;
  ultima_msg_conversa: string | null;
  email: string | null;
  empresa: string | null;
  cargo: string | null;
  endereco: string | null;
  cidade: string | null;
  estado: string | null;
  observacoes: string | null;
  valor_potencial: number | null;
  telefone_secundario: string | null;
}

export default function Contatos() {
  const [searchTerm, setSearchTerm] = useState("");
  const [editingContact, setEditingContact] = useState<Lead | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showInstanceDialog, setShowInstanceDialog] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Lead | null>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: contacts = [], isLoading } = useQuery({
    queryKey: ['contacts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('leads')
        .select('id, name, status, instancia, ultima_msg_conversa, email, empresa, cargo, endereco, cidade, estado, observacoes, valor_potencial, telefone_secundario')
        .order('ultima_msg_conversa', { ascending: false, nullsFirst: false });

      if (error) throw error;
      return data as Lead[];
    }
  });

  // Buscar instâncias disponíveis
  const { data: instances = [] } = useQuery({
    queryKey: ['instances'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('instancias')
        .select('id, name, profile_name, status')
        .order('name', { ascending: true });

      if (error) throw error;
      return data;
    }
  });

  const filteredContacts = contacts.filter(contact =>
    contact.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.id.includes(searchTerm.replace(/\D/g, '')) ||
    contact.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.empresa?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEditContact = (contact: Lead) => {
    setEditingContact({ ...contact });
    setShowEditDialog(true);
  };

  const handleSaveContact = async () => {
    if (!editingContact) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('leads')
        .update({
          name: editingContact.name,
          status: editingContact.status,
          email: editingContact.email,
          empresa: editingContact.empresa,
          cargo: editingContact.cargo,
          endereco: editingContact.endereco,
          cidade: editingContact.cidade,
          estado: editingContact.estado,
          observacoes: editingContact.observacoes,
          valor_potencial: editingContact.valor_potencial,
          telefone_secundario: editingContact.telefone_secundario
        })
        .eq('id', editingContact.id);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Contato atualizado!');
      setShowEditDialog(false);
      setEditingContact(null);
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast.error('Erro ao salvar contato');
    } finally {
      setSaving(false);
    }
  };

  const formatPhoneDisplay = (id: string) => {
    const numbers = id.replace(/\D/g, '');
    if (numbers.length >= 12) {
      return `+${numbers.slice(0, 2)} (${numbers.slice(2, 4)}) ${numbers.slice(4, 9)}-${numbers.slice(9, 13)}`;
    }
    return id;
  };

  const formatPhoneInput = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length === 0) return '';
    if (numbers.length <= 2) return `+${numbers}`;
    if (numbers.length <= 4) return `+${numbers.slice(0, 2)} (${numbers.slice(2)}`;
    if (numbers.length <= 9) return `+${numbers.slice(0, 2)} (${numbers.slice(2, 4)}) ${numbers.slice(4)}`;
    return `+${numbers.slice(0, 2)} (${numbers.slice(2, 4)}) ${numbers.slice(4, 9)}-${numbers.slice(9, 13)}`;
  };

  const getInitials = (name: string | null, id: string) => {
    if (name) {
      return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    }
    return id.slice(-2);
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'open':
        return <Badge variant="default">Aberto</Badge>;
      case 'closed':
        return <Badge variant="secondary">Fechado</Badge>;
      case 'won':
        return <Badge className="bg-green-500 hover:bg-green-600">Ganho</Badge>;
      case 'lost':
        return <Badge variant="destructive">Perdido</Badge>;
      default:
        return <Badge variant="outline">{status || 'Sem status'}</Badge>;
    }
  };

  const formatCurrency = (value: number | null) => {
    if (!value) return '';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const handleOpenChat = (contact: Lead) => {
    setSelectedContact(contact);
    setShowInstanceDialog(true);
  };

  const handleSelectInstance = (instanceId: string) => {
    setShowInstanceDialog(false);
    // Navegar para o chat com o contato e instância selecionados
    navigate(`/chat?lead=${selectedContact?.id}&instance=${instanceId}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Contatos</h1>
          <p className="text-muted-foreground mt-1">Gerencie seus leads e contatos ({contacts.length})</p>
        </div>
        <Button onClick={() => navigate('/chat')}>
          <Plus className="h-4 w-4 mr-2" />
          Novo Contato
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, telefone, email ou empresa..."
              className="pl-9"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <Skeleton className="h-12 w-12 rounded-full" />
                      <div className="flex-1">
                        <Skeleton className="h-5 w-32 mb-2" />
                        <Skeleton className="h-4 w-48" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredContacts.map((contact) => (
                <Card key={contact.id} className="hover:border-primary/50 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="text-lg">
                          {getInitials(contact.name, contact.id)}
                        </AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h3 className="font-semibold text-lg">
                              {contact.name || formatPhoneDisplay(contact.id)}
                            </h3>
                            {contact.empresa && (
                              <p className="text-sm text-muted-foreground flex items-center gap-1">
                                <Building2 className="h-3 w-3" />
                                {contact.empresa}
                                {contact.cargo && ` • ${contact.cargo}`}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {contact.valor_potencial && (
                              <Badge variant="outline" className="text-green-600">
                                {formatCurrency(contact.valor_potencial)}
                              </Badge>
                            )}
                            {getStatusBadge(contact.status)}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenChat(contact)}
                              title="Ir para conversa"
                            >
                              <MessageCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditContact(contact)}
                              title="Editar contato"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Phone className="h-4 w-4" />
                            <span>{formatPhoneDisplay(contact.id)}</span>
                          </div>
                          {contact.email && (
                            <div className="flex items-center gap-1">
                              <Mail className="h-4 w-4" />
                              <span>{contact.email}</span>
                            </div>
                          )}
                          {(contact.cidade || contact.estado) && (
                            <div className="flex items-center gap-1">
                              <MapPin className="h-4 w-4" />
                              <span>{[contact.cidade, contact.estado].filter(Boolean).join(', ')}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {filteredContacts.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  {searchTerm ? 'Nenhum contato encontrado' : 'Nenhum contato cadastrado'}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog de Seleção de Instância */}
      <Dialog open={showInstanceDialog} onOpenChange={setShowInstanceDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Selecione a Instância</DialogTitle>
            <p className="text-sm text-muted-foreground mt-2">
              Escolha em qual instância deseja responder{' '}
              <span className="font-medium">{selectedContact?.name || 'este contato'}</span>
            </p>
          </DialogHeader>

          <div className="space-y-2 py-4">
            {instances.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>Nenhuma instância configurada</p>
                <Button
                  variant="link"
                  onClick={() => navigate('/integracoes/uazapi')}
                  className="mt-2"
                >
                  Configurar Instância
                </Button>
              </div>
            ) : (
              instances.map((instance: any) => (
                <Button
                  key={instance.id}
                  variant="outline"
                  className="w-full justify-start h-auto py-3 px-4"
                  onClick={() => handleSelectInstance(instance.id)}
                >
                  <div className="flex items-center gap-3 w-full">
                    <div className={`h-3 w-3 rounded-full ${instance.status === 'connected' ? 'bg-green-500' : 'bg-gray-400'
                      }`} />
                    <div className="flex-1 text-left">
                      <p className="font-medium">
                        {instance.profile_name || instance.name || 'Instância sem nome'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {instance.status === 'connected' ? 'Conectado' : 'Desconectado'}
                      </p>
                    </div>
                    <MessageCircle className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Button>
              ))
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowInstanceDialog(false)}>
              Cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de Edição */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Editar Contato</DialogTitle>
          </DialogHeader>

          {editingContact && (
            <ScrollArea className="max-h-[60vh] pr-4">
              <Tabs defaultValue="info" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="info">Informações</TabsTrigger>
                  <TabsTrigger value="empresa">Empresa</TabsTrigger>
                  <TabsTrigger value="outros">Outros</TabsTrigger>
                </TabsList>

                <TabsContent value="info" className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Nome</Label>
                      <Input
                        id="name"
                        value={editingContact.name || ''}
                        onChange={(e) => setEditingContact({ ...editingContact, name: e.target.value })}
                        placeholder="Nome do contato"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="status">Status</Label>
                      <Select
                        value={editingContact.status || 'open'}
                        onValueChange={(value) => setEditingContact({ ...editingContact, status: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="open">Aberto</SelectItem>
                          <SelectItem value="closed">Fechado</SelectItem>
                          <SelectItem value="won">Ganho</SelectItem>
                          <SelectItem value="lost">Perdido</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone">Telefone Principal</Label>
                      <Input
                        id="phone"
                        value={formatPhoneDisplay(editingContact.id)}
                        disabled
                        className="bg-muted"
                      />
                      <p className="text-xs text-muted-foreground">ID do contato (não editável)</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone2">Telefone Secundário</Label>
                      <Input
                        id="phone2"
                        value={editingContact.telefone_secundario ? formatPhoneInput(editingContact.telefone_secundario) : ''}
                        onChange={(e) => setEditingContact({ ...editingContact, telefone_secundario: e.target.value.replace(/\D/g, '') })}
                        placeholder="+55 (11) 99999-9999"
                        maxLength={19}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">E-mail</Label>
                    <Input
                      id="email"
                      type="email"
                      value={editingContact.email || ''}
                      onChange={(e) => setEditingContact({ ...editingContact, email: e.target.value })}
                      placeholder="email@exemplo.com"
                    />
                  </div>
                </TabsContent>

                <TabsContent value="empresa" className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="empresa">Empresa</Label>
                      <Input
                        id="empresa"
                        value={editingContact.empresa || ''}
                        onChange={(e) => setEditingContact({ ...editingContact, empresa: e.target.value })}
                        placeholder="Nome da empresa"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="cargo">Cargo</Label>
                      <Input
                        id="cargo"
                        value={editingContact.cargo || ''}
                        onChange={(e) => setEditingContact({ ...editingContact, cargo: e.target.value })}
                        placeholder="Cargo na empresa"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="endereco">Endereço</Label>
                    <Input
                      id="endereco"
                      value={editingContact.endereco || ''}
                      onChange={(e) => setEditingContact({ ...editingContact, endereco: e.target.value })}
                      placeholder="Rua, número, complemento"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="cidade">Cidade</Label>
                      <Input
                        id="cidade"
                        value={editingContact.cidade || ''}
                        onChange={(e) => setEditingContact({ ...editingContact, cidade: e.target.value })}
                        placeholder="Cidade"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="estado">Estado</Label>
                      <Input
                        id="estado"
                        value={editingContact.estado || ''}
                        onChange={(e) => setEditingContact({ ...editingContact, estado: e.target.value })}
                        placeholder="UF"
                        maxLength={2}
                      />
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="outros" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="valor">Valor Potencial</Label>
                    <Input
                      id="valor"
                      type="number"
                      value={editingContact.valor_potencial || ''}
                      onChange={(e) => setEditingContact({ ...editingContact, valor_potencial: e.target.value ? parseFloat(e.target.value) : null })}
                      placeholder="0.00"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="observacoes">Observações</Label>
                    <Textarea
                      id="observacoes"
                      value={editingContact.observacoes || ''}
                      onChange={(e) => setEditingContact({ ...editingContact, observacoes: e.target.value })}
                      placeholder="Anotações sobre o contato..."
                      rows={4}
                    />
                  </div>
                </TabsContent>
              </Tabs>
            </ScrollArea>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveContact} disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}