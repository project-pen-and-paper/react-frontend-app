import Chat from "../domain/chat/components/Chat";
import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "./storeHooks";
import IconButton from "@/shared/components/buttons/IconButton";
import LightModeIcon from "@/shared/components/icons/LightModeIcon";
import { toggleTheme } from "@/shared/slices/themeSlice";
import GearIcon from "@/shared/components/icons/GearIcon";
import UserSettings from "@/domain/userSettings/components/UserSettings";
import ChatIcon from "@/shared/components/icons/ChatIcon";
import { useModal } from "@/shared/components/modal/modalContext";
import LinkIcon from "@/shared/components/icons/LinkIcon";
// flex flex-col h-screen
function App() {
  const { mode } = useAppSelector(state => state.theme);
  const dispatch = useAppDispatch();
  const [left, setLeft] = useState(true);
  const modal = useModal();

  console.log("rerender");
    
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", mode);
  }, [mode])
  
  return (
    <>
    <div className="flex h-screen overflow-hidden bg-theme-bg text-theme-txt transition-colors duration-200">
      <div hidden={!left} className="flex-1">
        <Chat />
      </div>
      <div hidden={left} className="flex-1">
        <UserSettings />
      </div>
    </div>

    <div className="flex flex-col fixed top-1 right-1 z-50">
      <IconButton onClick={() => setLeft(!left)} >
        { left ? <GearIcon /> : <ChatIcon /> }
      </IconButton>
      <IconButton onClick={() => dispatch(toggleTheme())}>
        <LightModeIcon />
      </IconButton>
      <IconButton onClick={async () => {
          const result = await modal.confirm();

          if (result === true) {
            console.log("User clicked Yes");
          } else if (result === false) {
            console.log("User clicked No");
          } else {
            console.log("User clicked Cancel");
          }
        }}>
        <LinkIcon />
      </IconButton>
    </div>
    </>
  )
}

export default App
