import { type IConnectionObject } from "../connectionManager";

interface IOfferData { offer_obj: IConnectionObject, from: string }

interface IAnswerData { answer_obj: IConnectionObject, from: string };

interface IPartnerDisconnectedData { username: string };

export enum EErrorCodes {
    INVALID_JSON = "invalid-json",
    INVALID_OP = "invalid-op",
    NO_OP = "no-op",
    MISSING_USERNAME = "missing-username",
    MISSING_OFFER_OBJ = "missing-offer-obj",
    MISSING_ANSWER_OBJ = "missing-answer-obj",
    MISSING_ANSWER_OK_OBJ = "missing-answer-ok=obj",
    SELF_OFFER = "self-offer",
    USER_NOT_FOUND = "user-not-found",
    UNEXPECTED_ANSWER = "unexpected-answer",
    NOT_SYNCED = "not-synced",
    NO_DATA = "no-data",
}

export enum ESuccessCodes {
    OFFER = "offer",
    ANSWER = "answer",
    HEARTBEAT_ACK = "heartbeat-ack",
    SYNC_ACK = "sync-ack",
}

export enum ENotifyCodes {
    HEARTBEAT_TIMEOUT = "heartbeat-timeout",
    PARTNER_DISCONNECTED = "partner-disconnected",
}

type SuccessCodeDataMap = {
    [ESuccessCodes.OFFER]: IOfferData;
    [ESuccessCodes.ANSWER]: IAnswerData;
    [ESuccessCodes.HEARTBEAT_ACK]: object;
    [ESuccessCodes.SYNC_ACK]: object;
};

type NotifyCodeDataMap = {
    [ENotifyCodes.HEARTBEAT_TIMEOUT]: object;
    [ENotifyCodes.PARTNER_DISCONNECTED]: IPartnerDisconnectedData;
}

type ErrorCodeDataMap = {
    [key in EErrorCodes]: undefined;
};

type CodeDataMap = SuccessCodeDataMap & NotifyCodeDataMap & ErrorCodeDataMap;

type ResultCodeMap = 
    { [key in keyof SuccessCodeDataMap]: "success"; } & 
    { [key in keyof NotifyCodeDataMap]: "notify"; } & 
    { [key in keyof ErrorCodeDataMap]: "error"; }

interface ISignalingResponse<ResultCode extends keyof CodeDataMap, ResultType extends ResultCodeMap[ResultCode]> {
    result: ResultType;
    code: ResultCode;
    data: CodeDataMap[ResultCode];
}

type IUnknownResponse = ISignalingResponse<keyof CodeDataMap, ResultCodeMap[keyof ResultCodeMap]>;
type ISuccessResponse = ISignalingResponse<keyof SuccessCodeDataMap, "success">;
type INotifyResponse = ISignalingResponse<keyof NotifyCodeDataMap, "notify">
type IErrorResponse = ISignalingResponse<keyof ErrorCodeDataMap, "error">;

type IOfferResponse = ISignalingResponse<ESuccessCodes.OFFER, "success">;
type IAnswerResponse = ISignalingResponse<ESuccessCodes.ANSWER, "success">;
type IHeartbeatAckResponse = ISignalingResponse<ESuccessCodes.HEARTBEAT_ACK, "success">;
type ISyncAckResponse = ISignalingResponse<ESuccessCodes.SYNC_ACK, "success">;
type IPartnerDisconnectedResponse = ISignalingResponse<ENotifyCodes.PARTNER_DISCONNECTED, "notify">;
type IHeartbeatTimeoutResponse = ISignalingResponse<ENotifyCodes.HEARTBEAT_TIMEOUT, "notify">;

export default class SignalingResponse {
    public static create(response: string): IUnknownResponse | null {
        try {
            return JSON.parse(response) as IUnknownResponse;
        } catch {
            return null;
        }
    }

    public static isSuccessResponse(response: IUnknownResponse)
    : response is ISuccessResponse {
        return response.result === "success";
    }

    public static isNotifyResponse(response: IUnknownResponse)
    : response is INotifyResponse {
        return response.result === "notify";
    }

    public static isErrorResponse(response: IUnknownResponse)
    : response is IErrorResponse {
        return response.result === "error";
    }

    public static isOfferResponse(response: ISuccessResponse)
    : response is IOfferResponse {
        return response.code === ESuccessCodes.OFFER;
    }

    public static isAnswerResponse(response: ISuccessResponse)
    : response is IAnswerResponse {
        return response.code === ESuccessCodes.ANSWER;
    }

    public static isHeartbeatAckResponse(response: ISuccessResponse)
    : response is IHeartbeatAckResponse {
        return response.code === ESuccessCodes.HEARTBEAT_ACK;
    }

    public static isSyncAckResponse(response: ISuccessResponse)
    : response is ISyncAckResponse {
        return response.code === ESuccessCodes.SYNC_ACK;
    }

    public static isPartnerDisconnectedNotifyResponse(response: INotifyResponse)
    : response is IPartnerDisconnectedResponse {
        return response.code === ENotifyCodes.PARTNER_DISCONNECTED;
    }

    public static isHeartbeatTimeoutNotifyResponse(response: INotifyResponse)
    : response is IHeartbeatTimeoutResponse {
        return response.code === ENotifyCodes.HEARTBEAT_TIMEOUT;
    }
}