import { useEffect, useState } from "react";
import { Check, ChevronsUpDown, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

export function InstanceSelector() {
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState("");

    // Recuperar seleção salva
    useEffect(() => {
        const saved = localStorage.getItem("uazapi_preferred_token");
        if (saved) setValue(saved);
    }, []);

    const { data: instances = [] } = useQuery({
        queryKey: ['instances-selector'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('instancias')
                .select('id, name, profile_name, token, server_url')
                .order('name');

            if (error) throw error;
            return data;
        }
    });

    const handleSelect = (token: string, serverUrl: string) => {
        setValue(token);
        localStorage.setItem("uazapi_preferred_token", token);
        localStorage.setItem("uazapi_preferred_url", serverUrl);
        setOpen(false);

        // Disparar evento para atualizar outros componentes se necessário
        window.dispatchEvent(new Event('storage'));
        // Opcional: recarregar para aplicar mudanças globais
        window.location.reload();
    };

    const selectedInstance = instances.find((i) => i.token === value);

    if (instances.length === 0) return null;

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="w-[250px] justify-between hidden md:flex"
                >
                    {selectedInstance ? (
                        <div className="flex items-center gap-2 overflow-hidden">
                            <Smartphone className="h-4 w-4 shrink-0 opacity-50" />
                            <span className="truncate">
                                {selectedInstance.profile_name || selectedInstance.name || "Sem nome"}
                            </span>
                        </div>
                    ) : (
                        "Selecione a instância..."
                    )}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[250px] p-0">
                <Command>
                    <CommandInput placeholder="Buscar instância..." />
                    <CommandList>
                        <CommandEmpty>Nenhuma instância encontrada.</CommandEmpty>
                        <CommandGroup>
                            {instances.map((instance) => (
                                <CommandItem
                                    key={instance.id}
                                    value={instance.token || ""}
                                    onSelect={() => handleSelect(instance.token || "", instance.server_url || "")}
                                >
                                    <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            value === instance.token ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                    <div className="flex flex-col">
                                        <span>{instance.profile_name || instance.name}</span>
                                        <span className="text-xs text-muted-foreground truncate max-w-[180px]">
                                            {instance.server_url}
                                        </span>
                                    </div>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
