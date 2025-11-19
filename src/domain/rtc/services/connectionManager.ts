import P2pConn from "./p2pConn";

type SystemDataChannelMessageType = 'sync-id';

interface ISystemDataChannelMessage {
    type: SystemDataChannelMessageType;
    senderId: string;
    payload: string;
}

export interface IConnectionObject {
    id: string;
    offerOrAnswer: string;
    ice?: string[];
}

export interface IOpenConnection {
    connObj: IConnectionObject;
    getP2pConnId: () => string;
}

interface IConnection {
    id: string;
    conn: P2pConn;
    synced: boolean;
}

export default class ConnectionManager {
    private static instance: ConnectionManager;
    private static managerId: string = crypto.randomUUID();
    private p2pConnInstances: IConnection[] = [];
    private labelHandlers: Map<string, (message: object) => void> = new Map();

    public static get getManagerId(): string {
        return ConnectionManager.managerId;
    }

    public static get getAllConnectionIds(): string[] {
        return ConnectionManager.getInstance().p2pConnInstances.map(conn => conn.id);
    }

    private constructor() {}

    public static getInstance(): ConnectionManager {
        if (!ConnectionManager.instance) {
            ConnectionManager.instance = new ConnectionManager();
        }
        return ConnectionManager.instance;
    }

    // First step in creating a P2P connection as host
    public p2pConnAsHost(vanilla?: boolean): Promise<IOpenConnection> {
        return new Promise((resolve) => {
            const tempId = crypto.randomUUID();
            const conn = P2pConn.newP2pConn();
            const p2pConnInstance: IConnection = { id: tempId, conn, synced: false };
            const openConnection: IOpenConnection = { connObj: { id: tempId, offerOrAnswer: "" }, getP2pConnId: () => p2pConnInstance.id };

            if (vanilla) {
                conn.onFinishedIceGathering(() => {
                    openConnection.connObj.offerOrAnswer = conn.getOfferOrAnswer()!;
                    openConnection.connObj.ice = conn.getICECandidates();

                    resolve(openConnection);
                });
            }

            this.p2pConnInstances.push(p2pConnInstance);
            this.setDataChannels(conn);

            conn.host().then(() => {
                if (!vanilla) {
                    openConnection.connObj.offerOrAnswer = conn.getOfferOrAnswer()!;

                    resolve(openConnection);
                }
            });
        });
    }

    // Second step as guest, after receiving the offer from the host
    public p2pConnAsGuest(offerConnectionObject: IConnectionObject): Promise<IOpenConnection> {
        return new Promise((resolve) => {
            const vanilla = offerConnectionObject.ice != null;
            const tempId = crypto.randomUUID();
            const conn = P2pConn.newP2pConn();
            const p2pConnInstance: IConnection = { id: tempId, conn, synced: false };
            const openConnection: IOpenConnection = { connObj: { id: tempId, offerOrAnswer: "" }, getP2pConnId: () => tempId };


            if (vanilla) {
                conn.onFinishedIceGathering(() => {
                    conn.addIceCandidate(offerConnectionObject.ice ?? []);
                    openConnection.connObj.offerOrAnswer = conn.getOfferOrAnswer()!;
                    openConnection.connObj.ice = conn.getICECandidates();

                    resolve(openConnection);
                });
            }

            this.p2pConnInstances.push(p2pConnInstance);
            this.setDataChannels(conn);
            conn.guest(offerConnectionObject.offerOrAnswer).then(() => {
                if (!vanilla) {
                    openConnection.connObj.offerOrAnswer = conn.getOfferOrAnswer()!;

                    resolve(openConnection);
                }
            });
        });
    }

    // Final step as host, after receiving the answer from the guest. Next step is not needed if ice candidates are passed here.
    public async acceptAnswerAsHost(answerConnectionObject: IConnectionObject): Promise<void> {
        const P2pConnInstance = this.p2pConnInstances.find(conn => conn.id === answerConnectionObject.id);

        if (!P2pConnInstance) throw new Error(`No P2P connection found for ID: ${answerConnectionObject.id}`);

        if (P2pConnInstance.conn.getType() !== 'host') throw new Error(`P2P connection with ID ${answerConnectionObject.id} is not a host`);

        await P2pConnInstance.conn.receiveAnswer(answerConnectionObject.offerOrAnswer);

        if (answerConnectionObject.ice) P2pConnInstance.conn.addIceCandidate(answerConnectionObject.ice);

        setTimeout(() => {
            this.syncIds();
        })
    }

    // Add ICE candidates as they are found, for both host and guest
    public addIceCandidate(id: string, iceCandidate: string | string[]): void {
        const P2pConnInstance = this.p2pConnInstances.find(conn => conn.id === id);

        if (!P2pConnInstance) throw new Error(`No P2P connection found for ID: ${id}`);

        P2pConnInstance.conn.addIceCandidate(iceCandidate);
    }

    // Sends the id of this connection on the host, so the guest can send it back so the host knows who it is.
    public syncIds(): void {
        this.p2pConnInstances.forEach(({ id, conn, synced }) => {
            if (!synced && conn.getType() == 'host') {
                this.sendSystemMessage(id, 'sync-id', ConnectionManager.managerId);
            }
        });
    }

    public newLabelHandler(label: string, handler: (message: object) => void): void {
        this.labelHandlers.set(label, handler);
    }

    public removeLabelHandler(label: string): void {
        this.labelHandlers.delete(label);
    }

    public sendMessage(id: string, label: string, message: object): void {
        const P2pConnInstance = this.p2pConnInstances.find(conn => conn.id === id);

        if (!P2pConnInstance)
            throw new Error(`No P2P connection found for ID: ${id}`);

        if (!P2pConnInstance?.synced)
            return;

        P2pConnInstance.conn.sendMessage("data", JSON.stringify({ label, message}));
    }

    public sendMessageAll(label: string, message: object): void {
        this.p2pConnInstances.forEach(({ id }) => {
            this.sendMessage(id, label, message);
        });
    }

    private sendSystemMessage(id: string, type: SystemDataChannelMessageType, payload: string = ""): void {
        const P2pConnInstance = this.p2pConnInstances.find(conn => conn.id === id);
        if (!P2pConnInstance)
            throw new Error(`No P2P connection found for ID: ${id}`);

        P2pConnInstance.conn.sendMessage("system", 
            JSON.stringify({ type, senderId: ConnectionManager.managerId, payload } as ISystemDataChannelMessage)
        );
        
    }

    private handleSystemMessage(p2pConn: P2pConn, message: string): void {
        const { type, senderId }: ISystemDataChannelMessage = JSON.parse(message);

        switch (type) {
            case 'sync-id': {
                if (this.p2pConnInstances.find(conn => conn.id === senderId) != null) return;
                
                this.p2pConnInstances = this.p2pConnInstances.filter(conn => conn.conn !== p2pConn);

                this.p2pConnInstances.push({ id: senderId, conn: p2pConn, synced: true });

                this.sendSystemMessage(senderId, 'sync-id', ConnectionManager.managerId);
                break;
            }
            default:
                throw new Error(`Unknown system message type: ${type}`);
        }
    }

    private setDataChannels(conn: P2pConn): void {
        conn.newChannel("system", (message) => {
            this.handleSystemMessage(conn, message);
        }, { ordered: true });

        conn.newChannel("data", (message) => {
            const { label, message: msg }: { label: string; message: object } = JSON.parse(message);

            const handler = this.labelHandlers.get(label);
            if (handler) {
                handler(msg);
            }
        }, { ordered: true });
    }
}

window.pnpApi = {
    connectionManager: ConnectionManager.getInstance(),
    connectionManagerId: ConnectionManager.getManagerId
}