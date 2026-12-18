const DEFAULT_PORT = 3000;
const { PORT } = process.env;
const port = PORT === undefined ? DEFAULT_PORT : Number(PORT);

if ((PORT !== undefined && !/^\d+$/.test(PORT)) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
}

const ENV = Object.freeze({ port });

export default ENV;
