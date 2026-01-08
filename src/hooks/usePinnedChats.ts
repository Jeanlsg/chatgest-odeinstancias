import { useState, useEffect } from "react";

export interface PinnedChat {
    id: string; // Instance ID
    name: string; // Custom Name
    originalName: string;
}

const STORAGE_KEY = "pinned_chats";

export function usePinnedChats() {
    const [pinnedChats, setPinnedChats] = useState<PinnedChat[]>([]);

    useEffect(() => {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            try {
                setPinnedChats(JSON.parse(saved));
            } catch (e) {
                console.error("Failed to parse pinned chats", e);
            }
        }
    }, []);

    const savePins = (pins: PinnedChat[]) => {
        setPinnedChats(pins);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(pins));
        // Dispatch event for other components (like Sidebar) to update
        window.dispatchEvent(new Event("pinned_chats_updated"));
    };

    const pinChat = (instanceId: string, name: string, originalName: string) => {
        const newPin = { id: instanceId, name: name || originalName, originalName };
        const exists = pinnedChats.find((p) => p.id === instanceId);

        if (exists) {
            // Update name if exists
            const updated = pinnedChats.map((p) =>
                p.id === instanceId ? { ...p, name: name || p.name } : p
            );
            savePins(updated);
        } else {
            savePins([...pinnedChats, newPin]);
        }
    };

    const unpinChat = (instanceId: string) => {
        const updated = pinnedChats.filter((p) => p.id !== instanceId);
        savePins(updated);
    };

    const isPinned = (instanceId: string) => {
        return pinnedChats.some((p) => p.id === instanceId);
    };

    const getPinnedName = (instanceId: string) => {
        return pinnedChats.find((p) => p.id === instanceId)?.name || "";
    };

    return {
        pinnedChats,
        pinChat,
        unpinChat,
        isPinned,
        getPinnedName
    };
}
