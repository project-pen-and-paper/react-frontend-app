import { useAppDispatch, useAppSelector } from "@/app/storeHooks";
import RTCSettings from "@/domain/rtc/components/RTCSettings";
import TextInput from "@/shared/components/inputs/TextInput";
import { setUser } from "@/shared/slices/userSlice";
import { useState } from "react";


function UserSettings() {
    const dispatch = useAppDispatch();
    const user = useAppSelector((state) => state.user);
    const [username, setUsername] = useState(user.username ?? undefined);
    const [image, setImage] = useState(user.image ?? undefined);
    
    const handleBlur = () => {
        dispatch(setUser({ username: username ?? null, image: image ?? null }));
    }

    return (
        <div className="p-12 flex flex-col w-1/1">
            <h2 className="text-4xl font-bold pb-12">User Settings</h2>
            <form className="flex flex-col gap-4">
                <TextInput
                    label="Nome de usuário" 
                    placeholder="Nome de usuário" 
                    value={username} 
                    onChange={(e) => setUsername(e.target.value)} 
                    onBlur={handleBlur} />
                <TextInput 
                    label="URL imagem" 
                    placeholder="Cole a URL da sua imagem" 
                    value={image} 
                    onChange={(e) => setImage(e.target.value)} 
                    onBlur={handleBlur} />
            </form>

            <div className="pt-12">
                <h2 className="text-4xl font-bold pb-12">RTC</h2>
                <RTCSettings />
            </div>
            
        </div>
    );
}

export default UserSettings