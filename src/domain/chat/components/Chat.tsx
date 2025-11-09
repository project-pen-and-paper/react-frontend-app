import { useEffect, useRef, useState } from "react";
import ChatTextArea from "./ChatTextArea";
import type { ChatMessage } from "../entities/ChatMessage";
import RefreshIcon from "@/shared/components/icons/RefreshIcon";
import IconButton from "@/shared/components/buttons/IconButton";
import ConnectionManager from "@/domain/rtc/services/connectionManager";

function Chat() {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [wasAtTheBottom, setWasAtTheBottom] = useState<boolean | null>(null);
    const endRef = useRef<HTMLDivElement>(null);
    

    useEffect(() => {
        const el = endRef.current;

        if (el && wasAtTheBottom) el.scrollIntoView({ behavior: "smooth" });
    }, [messages, wasAtTheBottom]);

    useEffect(() => {
        const handler = (msg: object) => {
            const { message: { id: messageId, sender, content, image, timestamp }, managerId, alreadySent } =
            msg as { message: ChatMessage & { timestamp: string }; managerId: string; alreadySent: string[] };

            if (content.trim() === "") return;

            const myIds = Array.from(new Set([
            ConnectionManager.getManagerId,
            ...ConnectionManager.getAllConnectionIds,
            ]));

            const alreadySentSet = new Set([ConnectionManager.getManagerId, ...alreadySent]);

            const toSend =  myIds.filter(id => !alreadySentSet.has(id));

            toSend.forEach((id) => {
            ConnectionManager.getInstance().sendMessage(id, "chat-message", {
                message: { id: messageId, sender, content, image, timestamp },
                senderId: managerId,
                alreadySent: Array.from(new Set([...alreadySent, ConnectionManager.getManagerId])),
            });
            });

            setWasAtTheBottom(isAtTheBottom());

            setMessages((prev) => [
            ...prev,
            { id: messageId, sender, content, image, timestamp: new Date(timestamp) },
            ]);
        };

        const cm = ConnectionManager.getInstance();
        cm.newLabelHandler("chat-message", handler);

        return () => {
            cm.removeLabelHandler("chat-message");
        };
    }, []);

    const addMessage = (message: ChatMessage) => {
        if (message.content.trim() == "")
            return;

        const allConnectionIds = ConnectionManager.getAllConnectionIds;

        const alreadySent = new Set([ConnectionManager.getManagerId, ...allConnectionIds]);

        ConnectionManager.getInstance().sendMessageAll("chat-message", {
            message: message,
            senderId: ConnectionManager.getManagerId,
            alreadySent: Array.from(alreadySent)
        });

        setWasAtTheBottom(isAtTheBottom());

        return message.content.trim() != "" ? setMessages(prev => [...prev, message]) : null;
    }

    const resetChat = () => setMessages([]);

    const isAtTheBottom = () => {
        const el = endRef.current;
        if (!el) return false;

        const parent = el.parentElement;
        if (!parent) return false;

        return parent.scrollHeight - parent.scrollTop <= parent.clientHeight + 50;
    };

    return (
        <div className="h-1/1 flex flex-col gap-3 p-3 text-lg">
            <div className="flex-1 overflow-y-auto scroll-smooth" >
                {messages.map((msg, i) => {
                    const prev = messages[i - 1];
                    const sameSenderAsPrev = prev && prev.sender === msg.sender;

                    return (
                        <div key={msg.id} className={`pb-1 break-all flex flex-row gap-2 ${sameSenderAsPrev ? 'mt-0 pl-14' : 'mt-2'}`}>
                            {!sameSenderAsPrev && msg.image && (
                                <img
                                src={msg.image}
                                alt={msg.sender}
                                className="w-12 h-12 rounded-full object-cover self-center"
                                />
                            )}
                            <div className="flex flex-col">
                                {!sameSenderAsPrev && (
                                <div className="font-bold">
                                    {msg.sender}{' '}
                                    <span className="text-sm font-normal text-theme-500">
                                        {msg.timestamp.toLocaleTimeString()}
                                    </span>
                                </div>
                                )}
                                <div>{msg.content}</div>
                            </div>
                        </div>
                    );
                })}
                <div ref={endRef} />
            </div>
            <div className="bg-theme-fg rounded-md">
                <ChatTextArea onSendMessage={addMessage} />

                <div className="flex align-center border-t-1 border-t-theme-500">
                    <IconButton  onClick={resetChat} >
                        <RefreshIcon />
                    </IconButton>
                </div>
                
            </div>
            
        </div>
    )
}

export default Chat