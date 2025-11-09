const configuration = {
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
};

interface DataChannelObj {
    channel: RTCDataChannel;
    open: boolean;
}

interface VanillaOfferOrAnswer {
    ice: string[];
    offerOrAnswer: string;
}

export default class P2pConn {
    private RTCObject: RTCPeerConnection;
    private iceFound: boolean = false;
    private ICECandidates: string[] = [];
    private connectionType: 'host' | 'guest' | null = null;
    private offerOrAnswer: string | null = null;
    private disposed: boolean = false;
    private channels: Map<string, DataChannelObj> = new Map();
    private channelHandlers: Map<string, (message: string) => void> = new Map();
    private onFinishedIceGatheringHandler: (() => void) | null = null;

    private constructor() {
        this.RTCObject = new RTCPeerConnection(configuration);
        
        this.RTCObject.onicecandidate = (event) => {
            if (!event.candidate && this.ICECandidates.length > 0) {
                this.iceFound = true;
                if (this.onFinishedIceGatheringHandler) this.onFinishedIceGatheringHandler();
                return;
            }

            if (event.candidate) {
                this.ICECandidates.push(JSON.stringify(event.candidate));
                this.ICECandidates = Array.from(new Set(this.ICECandidates)); // remove duplicates
            }
        };

        this.RTCObject.ondatachannel = (event) => {
            const channel = event.channel;
            if (this.channels.has(channel.label)) {
                this.channels.delete(channel.label);
            }

            this.channels.set(channel.label, { channel: channel, open: false });

            channel.onopen = () => {
                const channelObj = this.channels.get(channel.label);
                if (channelObj) {
                    channelObj.open = true;
                }
            }

            if (this.channelHandlers.has(channel.label)) {
                const handler = this.channelHandlers.get(channel.label);
                if (handler) {
                    channel.onmessage = (event) => handler(event.data);
                }
            }
        };
    }

    public async host(): Promise<void> {
        if (this.connectionType) throw new Error("Connection type already set");
        if (this.channels.size === 0) throw new Error("No channels created");

        this.connectionType = 'host';
        const offer = await this.RTCObject.createOffer();
        await this.RTCObject.setLocalDescription(offer);
        this.offerOrAnswer = JSON.stringify(offer);
    }

    public async receiveAnswer(answerString: string): Promise<void> {
        if (this.connectionType !== 'host') throw new Error("Only host can add guests");
        if (!answerString.trim()) throw new Error("Answer string is empty");
        if (!P2pConn.isRTCSessionDescriptionInit(answerString)) throw new Error("Invalid answer");

        const answer: RTCSessionDescriptionInit = JSON.parse(answerString);
        await this.RTCObject.setRemoteDescription(new RTCSessionDescription(answer));
    }

    public async guest(offerString: string): Promise<void> {
        if (this.connectionType) throw new Error("Connection type already set");
        if (!offerString.trim()) throw new Error("Offer string is empty");
        if (!P2pConn.isRTCSessionDescriptionInit(offerString)) throw new Error("Invalid offer");

        this.connectionType = 'guest';
        const offer: RTCSessionDescriptionInit = JSON.parse(offerString);
        await this.RTCObject.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await this.RTCObject.createAnswer();
        await this.RTCObject.setLocalDescription(answer);
        this.offerOrAnswer = JSON.stringify(answer);
    }

    public addIceCandidate(iceCandidate: string | string[]): void {
        if (!this.connectionType) throw new Error("Connection type not set");
        if (!iceCandidate || (Array.isArray(iceCandidate) && iceCandidate.length === 0)) throw new Error("ICE candidate is empty");

        if (!Array.isArray(iceCandidate)) {
            iceCandidate = [iceCandidate];
        }

        iceCandidate.forEach(candidate => {
            if (!P2pConn.isRTCIceCandidate(candidate)) throw new Error("Invalid ICE candidate");
            this.RTCObject.addIceCandidate(new RTCIceCandidate(JSON.parse(candidate)));
        });
    }

    public async vanillaGuest(offerAndIceString: string): Promise<void> {
        if (this.connectionType) throw new Error("Connection type already set");

        const { ice, offerOrAnswer }: VanillaOfferOrAnswer = JSON.parse(offerAndIceString);
        if (!P2pConn.isRTCSessionDescriptionInit(offerOrAnswer)) throw new Error("Invalid offer");

        this.connectionType = 'guest';
        const offer: RTCSessionDescriptionInit = JSON.parse(offerOrAnswer);
        await this.RTCObject.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await this.RTCObject.createAnswer();
        await this.RTCObject.setLocalDescription(answer);
        this.offerOrAnswer = JSON.stringify(answer);
        this.addIceCandidate(ice);
    }

    public async vanillaHost(answerAndIceString: string): Promise<void> {
        if (this.connectionType !== 'host') throw new Error("Only host can add guests");
        if (!answerAndIceString.trim()) throw new Error("answerAndIce string is empty");

        const { ice, offerOrAnswer }: VanillaOfferOrAnswer = JSON.parse(answerAndIceString);
        if (!P2pConn.isRTCSessionDescriptionInit(offerOrAnswer)) throw new Error("Invalid answer");
        const answer: RTCSessionDescriptionInit = JSON.parse(offerOrAnswer);
        await this.RTCObject.setRemoteDescription(new RTCSessionDescription(answer));
        this.addIceCandidate(ice);
    }

    public newChannel(label: string, handler: (message: string) => void, dataChannelOptions: RTCDataChannelInit): void {
        if (this.channels.has(label)) throw new Error("Channel with this label already exists");

        const channel = this.RTCObject.createDataChannel(label, dataChannelOptions);

        this.channelHandlers.set(label, handler);

        channel.onmessage = (event) => handler(event.data);
        this.channels.set(channel.label, { channel: channel, open: false });

        channel.onopen = () => {
            const channelObj = this.channels.get(channel.label);
            if (channelObj) {
                channelObj.open = true;
            }
        };
    }

    public setChannelHandler(label: string, handler: (message: string) => void): void {
        const channelObj = this.channels.get(label);
        
        if (channelObj) {
            channelObj.channel.onmessage = (event) => handler(event.data);
            this.channelHandlers.set(label, handler);
        } else {
            this.channelHandlers.set(label, handler);
        }
        
    }

    public sendMessage(label: string, message: string): void {
        const channelObj = this.channels.get(label);

        if (!channelObj) throw new Error(`Channel not found. Tried to send on label: ${label}. Message: ${message}`);

        if (!channelObj.open) throw new Error(`Channel is not open. Tried to send on label: ${label}. Message: ${message}`);

        channelObj.channel.send(message);
    }

    public onFinishedIceGathering(handler: () => void): void {
        this.onFinishedIceGatheringHandler = handler;
    }

    public getType(): 'host' | 'guest' | null {
        return this.connectionType;
    }

    public wasIceFound(): boolean {
        return this.iceFound;
    }

    public getICECandidates(): string[] {
        return this.ICECandidates;
    }

    public getOfferOrAnswer(): string | null {
        return this.offerOrAnswer;
    }

    public getVanillaOfferOrAnswer(): string {
        if (!this.connectionType) throw new Error("Connection type not set");
        if (!this.ICECandidates || !this.offerOrAnswer) throw new Error("ICE candidate or offer/answer not set");
        return JSON.stringify({ ice: this.ICECandidates, offerOrAnswer: this.offerOrAnswer });
    }

    public isDisposed(): boolean {
        return this.disposed;
    }

    public dispose(): void {
        this.RTCObject.close();
        this.disposed = true;
    }

    public static newP2pConn(): P2pConn {
        return new P2pConn();
    }

    public static isRTCSessionDescriptionInit(obj: string | object): obj is RTCSessionDescriptionInit {
        if (typeof obj === 'string') {
            try {
                obj = JSON.parse(obj) as object;
            } catch {
                return false;
            }
        }

        return (obj && typeof obj === 'object' && 'type' in obj && 'sdp' in obj);
    }

    public static isRTCIceCandidate(obj: string | object): obj is RTCIceCandidateInit {
        if (typeof obj === 'string') {
            try {
                obj = JSON.parse(obj) as object;
            } catch {
                return false;
            }
        }

        return (obj && typeof obj === 'object' && 'candidate' in obj);
    }
}