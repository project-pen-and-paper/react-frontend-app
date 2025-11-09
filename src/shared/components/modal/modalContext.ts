import { createContext, useContext } from "react";
import { type ModalContextType } from "./ModalProvider";
import { confirmDialog } from "./modalFunctions";

export const ModalContext = createContext<ModalContextType | null>(null);

export function useModal() {
  const context = useContext(ModalContext);
  if (!context) throw new Error('useModal must be used within a ModalProvider');
  return { 
    ...context, 
    confirm: () => confirmDialog(context) 
  };
}