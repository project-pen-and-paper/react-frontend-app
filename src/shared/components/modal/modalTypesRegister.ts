import RTCModal from "./types/RTCModal";
import YesNoModal from "./types/YesNoModal";

export const ModalTypesRegistry = {
    RTC: RTCModal,
    YesNo: YesNoModal
};

export type ModalTypesParametersRegistry = {
  [K in keyof typeof ModalTypesRegistry]: Parameters<(typeof ModalTypesRegistry)[K]>
}

export enum EModal {
  RTC = "RTC",
  YesNo = "YesNo",
}