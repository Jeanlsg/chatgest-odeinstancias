import { Smartphone, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { useNavigate } from "react-router-dom";

interface Instance {
    id: string;
    name: string | null;
    profile_name: string | null;
    status: string | null;
    profile_pic: string | null;
}

interface InstanceSidebarProps {
    instances: Instance[];
    selectedInstanceId: string | null;
    onSelectInstance: (instanceId: string) => void;
}

export function InstanceSidebar({
    instances,
    selectedInstanceId,
    onSelectInstance,
}: InstanceSidebarProps) {
    const navigate = useNavigate();

    const getInstanceInitials = (instance: Instance) => {
        const name = instance.profile_name || instance.name || 'WA';
        return name.substring(0, 2).toUpperCase();
    };

    const getInstanceDisplayName = (instance: Instance) => {
        return instance.profile_name || instance.name || 'Instância';
    };

    return (
        <div className="w-20 bg-muted/30 border-r flex flex-col items-center py-4 gap-3 overflow-y-auto">
            <TooltipProvider delayDuration={300}>
                {instances.map((instance) => (
                    <Tooltip key={instance.id}>
                        <TooltipTrigger asChild>
                            <button
                                onClick={() => onSelectInstance(instance.id)}
                                className={`relative w-14 h-14 rounded-xl flex items-center justify-center transition-all ${selectedInstanceId === instance.id
                                        ? 'bg-primary text-primary-foreground shadow-lg scale-110'
                                        : 'bg-background hover:bg-muted border border-border'
                                    }`}
                            >
                                {/* Avatar ou Iniciais */}
                                {instance.profile_pic ? (
                                    <img
                                        src={instance.profile_pic}
                                        alt={getInstanceDisplayName(instance)}
                                        className="w-full h-full rounded-xl object-cover"
                                    />
                                ) : (
                                    <div className="text-xs font-bold">
                                        {getInstanceInitials(instance)}
                                    </div>
                                )}

                                {/* Indicador de Status */}
                                <div
                                    className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background ${instance.status === 'connected' ? 'bg-green-500' : 'bg-gray-400'
                                        }`}
                                    title={instance.status === 'connected' ? 'Conectado' : 'Desconectado'}
                                />
                            </button>
                        </TooltipTrigger>
                        <TooltipContent side="right">
                            <div className="text-sm">
                                <p className="font-medium">{getInstanceDisplayName(instance)}</p>
                                <p className="text-xs text-muted-foreground">
                                    {instance.status === 'connected' ? '🟢 Conectado' : '⚪ Desconectado'}
                                </p>
                            </div>
                        </TooltipContent>
                    </Tooltip>
                ))}

                {/* Botão Adicionar Instância */}
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant="outline"
                            size="icon"
                            className="w-14 h-14 rounded-xl border-2 border-dashed hover:border-primary hover:bg-primary/10"
                            onClick={() => navigate('/integracoes/uazapi')}
                        >
                            <Plus className="h-5 w-5" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                        <p className="text-sm">Nova Instância</p>
                    </TooltipContent>
                </Tooltip>

                {/* Botão Configurações */}
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="w-14 h-14 rounded-xl mt-auto"
                            onClick={() => navigate('/integracoes/uazapi')}
                        >
                            <Smartphone className="h-5 w-5" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                        <p className="text-sm">Gerenciar Instâncias</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        </div>
    );
}
