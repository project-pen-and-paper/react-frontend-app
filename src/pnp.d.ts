import type ConnectionManager from "./domain/rtc/services/connectionManager";

export {}

declare global {
    interface Window {
        pnpApi: {
            connectionManager: ConnectionManager;
            connectionManagerId: string;
        }
    }
}