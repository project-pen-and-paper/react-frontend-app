import { useState } from "react";
import { newMessage, type ChatMessage } from "../entities/ChatMessage";
import type { TextareaHTMLAttributes } from "react";
import { useAppSelector } from "@/app/storeHooks";

interface ChatTextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    onSendMessage?: (message: ChatMessage) => void;
};

function ChatTextArea({ onSendMessage, ...props }: ChatTextAreaProps) {
    const { username, image } = useAppSelector(state => state.user);
    const [message, setMessage] = useState("");

    const handleSend = () => {
        if (onSendMessage) {
            onSendMessage(newMessage(username ?? "user", message, image ?? undefined));
            setMessage("");
        }
    };

    const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const onChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setMessage(e.target.value);
    };

    return (
        <textarea placeholder="Type a message..." 
        className="w-full h-26 resize-none outline-none rounded-md p-3 bg-theme-fg text-theme-txt"
        value={message}
        onKeyDown={onKeyDown}
        onChange={onChange}
        {...props}/>
    )
}

export default ChatTextArea