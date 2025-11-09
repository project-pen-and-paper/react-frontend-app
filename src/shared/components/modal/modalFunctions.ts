import { EModal, type ModalTypesParametersRegistry } from "./modalTypesRegister";

type openModalFunc = { openModal: (content: EModal, params: ModalTypesParametersRegistry[EModal]) => string, closeModal: (id: string) => void;};

export function confirmDialog({ openModal, closeModal }: openModalFunc) {
    return new Promise<boolean | null>((resolve) => {
        let id: string;

        // eslint-disable-next-line prefer-const
        id = openModal(EModal.YesNo, [{
            ok: () => {
                resolve(true);
                closeModal(id);
            },
            no: () => {
                resolve(false);
                closeModal(id);
            },
            cancel: () => {
                resolve(null);
                closeModal(id);
            }
        }]);
    })
}