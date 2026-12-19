export default interface SocketGateway<Server> {
    /**
     * Attaches the gateway to the HTTP server
     *
     * @param params.server HTTP server
     */
    attach(params: { server: Server }): void;

    /**
     * Closes the gateway and its connections
     */
    close(): void;
}
