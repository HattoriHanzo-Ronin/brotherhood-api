const ENV = Object.freeze({ port: parsePort(process.env.PORT ?? "8001") });

function parsePort(value: string): number {
    const port = Number(value);
    if (!/^\d+$/.test(value) || port < 1 || port > 65535) {
        throw new Error("PORT must be an integer between 1 and 65535");
    }

    return port;
}

export default ENV;
