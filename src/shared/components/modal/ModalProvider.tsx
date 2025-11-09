import { createPortal } from 'react-dom';
import { ModalTypesRegistry, type EModal, type ModalTypesParametersRegistry } from './modalTypesRegister';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { ModalContext } from './modalContext';

type ModalStateUnion = {
  [K in keyof ModalTypesParametersRegistry]: {
    content: K;
    params: ModalTypesParametersRegistry[K];
    id: string;
  };
};

export interface ModalContextType {
  openModal: (content: EModal, params: ModalTypesParametersRegistry[EModal]) => string;
  closeModal: (id: string) => void;
}

export default function ModalProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<ModalStateUnion[EModal][]>([]);

  const openModal = useCallback(<ModalType extends EModal>(
    content: ModalType,
    params: ModalTypesParametersRegistry[ModalType]
  ) => {
    const id = crypto.randomUUID();
    setConfig(prev => [...prev, { content, params, id } as ModalStateUnion[ModalType]]);
    return id;
  }, []);

  const closeModal = useCallback((id: string) => {
    setConfig(prev => prev.filter(item => item.id !== id));
  }, []);

  const value = useMemo(() => ({ openModal, closeModal }), [openModal, closeModal]);

  return (
    <ModalContext.Provider value={value}>
      {children}
      {createPortal(
        <Modals config={config} />,
        document.body
      )}
    </ModalContext.Provider>
  );
}

const Modals = ({ config }: { config: ModalStateUnion[EModal][] }) => {
  return (
    <>
      {config.map(({ content, params, id }, index) => {
        const ModalComponent = ModalTypesRegistry[content];
        return (
          <div key={id} style={{ zIndex: 1000 + index }}>
            {/* @ts-expect-error: dynamic registry call, types asserted at runtime */}
            <ModalComponent {...params[0]} />
          </div>
        );
      })}
    </>
  );
};
