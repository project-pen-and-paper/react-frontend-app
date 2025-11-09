export interface ChatMessage {
    id: string;
    sender: string;
    content: string;
    image: string | undefined;
    timestamp: Date;
}

export function newMessage(sender: string, content: string, image?: string): ChatMessage {
    return {
        id: crypto.randomUUID(),
        sender,
        content,
        timestamp: new Date(),
        image: image ?? "",
    };
}