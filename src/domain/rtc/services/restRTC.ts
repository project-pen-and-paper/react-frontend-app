import SignalingRequest from "./signaling/requests";
import SignalingResponse from "./signaling/responses";
import ConnectionManager, { type IOpenConnection } from "./connectionManager";

interface IResTCConnection {
    openConnection: IOpenConnection;
    username: string;
}

export default class ResTC {
    private static _instance?: ResTC;

    public static HEARTBEAT_INTERVAL_MS = 10 * 1000; // 10 seconds
    public static HEARTBEAT_TIMEOUT_MS = 30 * 1000; // 30 seconds
    public static SIGNALING_SERVER_NAME = "localhost"
    public static SIGNALING_SERVER_PORT = 8080;
    public static HTTPS_ENABLED = false;
    public static get SIGNALING_SERVER_URL(): string {
        return `http${ResTC.HTTPS_ENABLED ? "s" : ""}://${ResTC.SIGNALING_SERVER_NAME}:${ResTC.SIGNALING_SERVER_PORT}/`;
    }
    public static get SIGNALING_SERVER_WS_URL(): string {
        return `ws${ResTC.HTTPS_ENABLED ? "s" : ""}://${ResTC.SIGNALING_SERVER_NAME}:${ResTC.SIGNALING_SERVER_PORT}/ws`;
    }
    public static USERNAME: string = "";

    public connections: IResTCConnection[] = [];

    private _websocketConnected: boolean = false;
    private _websocket?: WebSocket;
    private _websocketHeartbeatInterval?: number;

    private constructor() { }

    private async connectToWs() {
        this._websocket = new WebSocket(ResTC.SIGNALING_SERVER_WS_URL);

        this._websocket.onopen = this.onConnected.bind(this);
        this._websocket.onclose = this.onDisconnected.bind(this);
        this._websocket.onmessage = this.onMessage.bind(this);
        this._websocket.onerror = this.onError.bind(this);

        this._websocketHeartbeatInterval = window.setInterval(() => {
            if (this._websocketConnected && this._websocket) {
                const heartbeatRequest = SignalingRequest.create("heartbeat", {});
                this._websocket.send(JSON.stringify(heartbeatRequest));
            }
        }, ResTC.HEARTBEAT_INTERVAL_MS);

        await this.resync();
    }

    private removeWebsocket() {
        if (this._websocket) {
            this._websocket.close();
            this._websocket.onopen = null;
            this._websocket.onclose = null;
            this._websocket.onmessage = null;
            this._websocket.onerror = null;
            this._websocket = undefined;
            this._websocketConnected = false;

            if (this._websocketHeartbeatInterval) {
                clearInterval(this._websocketHeartbeatInterval);
                this._websocketHeartbeatInterval = undefined;
            }
        }
    }

    private async onConnected() {
        this._websocketConnected = true;
    }

    private async onDisconnected() {
        this.removeWebsocket();
    }

    private async onError(event: Event) {
        this.removeWebsocket();

        console.error("WebSocket error: ", event);
    }

    private async onMessage(event: MessageEvent) {
        const response = SignalingResponse.create(event.data);

        if (!response) {
            console.error("Invalid signaling response received:", event.data);
            return;
        }

        if (SignalingResponse.isErrorResponse(response)) {
            console.error("Signaling error response received:", response);
            return;
        }

        if (SignalingResponse.isNotifyResponse(response)) {
            if (SignalingResponse.isPartnerDisconnectedNotifyResponse(response)) {
                const username = response.data.username;
                const newConnections: IResTCConnection[] = [];

                for (const resTCConn of this.connections) {
                    if (resTCConn.username !== username) {
                        newConnections.push(resTCConn);
                        continue;
                    }

                    // TODO: Close the connection properly
                }

                this.connections = newConnections;
                return;
            }
            if (SignalingResponse.isHeartbeatTimeoutNotifyResponse(response)) {
                console.warn(`Heartbeat timeout.`);
                return;
            }
        }

        if (SignalingResponse.isSuccessResponse(response)) {
            if (SignalingResponse.isOfferResponse(response)) {
                const offerObj = response.data.offer_obj;
                const fromUser = response.data.from;

                const openConn = await ConnectionManager.getInstance().p2pConnAsGuest(offerObj);
                this.connections.push({ openConnection: openConn, username: fromUser });

                const answerRequest = SignalingRequest.create("answer", {
                    answer_obj: openConn.connObj,
                    answer_to: fromUser
                });

                this._websocket?.send(JSON.stringify(answerRequest));
                return;
            } else if (SignalingResponse.isAnswerResponse(response)) {
                const answerObj = response.data.answer_obj;

                await ConnectionManager.getInstance().acceptAnswerAsHost(answerObj);

                const answerOkRequest = SignalingRequest.create("answer-ok", {
                    for: answerObj.id
                });

                this._websocket?.send(JSON.stringify(answerOkRequest));
                return;
            } else if (SignalingResponse.isSyncAckResponse(response)) {
                // Handle sync ack if needed
                return;
            } else if (SignalingResponse.isHeartbeatAckResponse(response)) {
                console.log("Heartbeat!");
                return;
            }
        }
    }

    public static async getInstance(): Promise<ResTC> {
        if (!ResTC._instance) {
            ResTC._instance = new ResTC();
            await ResTC._instance.connectToWs();
        }

        return ResTC._instance;
    }

    public async getUsers() {
        const response = await fetch(`${ResTC.SIGNALING_SERVER_URL}users`);

        if (!response.ok) {
            throw new Error(`Error fetching users: ${response.statusText}`);
        }

        const data = await response.json();
        return data.users as string[];
    }

    public async resync() {
        const syncRequest = SignalingRequest.create("sync", { username: ResTC.USERNAME });
        this._websocket?.send(JSON.stringify(syncRequest));
    }

    public async connectTo(username: string) {
        const openConn = await ConnectionManager.getInstance().p2pConnAsHost();

        this.connections.push({ openConnection: openConn, username });

        const offerRequest = SignalingRequest.create("offer", {
            offer_obj: openConn.connObj,
            offer_to: username
        });

        this._websocket?.send(JSON.stringify(offerRequest));
    }


}