import { type IConnectionObject } from "../connectionManager";

interface ISyncData { username: string };

interface IOfferData { offer_obj: IConnectionObject, offer_to: string }
interface IAnswerData { answer_obj: IConnectionObject, answer_to: string };

interface IAnswerOkData { for: string };

type IHeartbeatData = object;

type SignalingRequestDataCodeMap = {
    "sync": ISyncData;
    "offer": IOfferData;
    "answer": IAnswerData;
    "answer-ok": IAnswerOkData;
    "heartbeat": IHeartbeatData;
}

interface ISignalingRequest<T extends keyof SignalingRequestDataCodeMap> {
    op: T;
    data: SignalingRequestDataCodeMap[T];
}

export default class SignalingRequest {
    public static create<T extends keyof SignalingRequestDataCodeMap>(
        op: T,
        data: SignalingRequestDataCodeMap[T]
    ): ISignalingRequest<T> {
        return { op, data };
    }
}