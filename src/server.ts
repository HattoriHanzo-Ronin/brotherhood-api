import createApp from "./app.js";
import ENV from "./config/environment.js";

const { port } = ENV;
const app = createApp();

app.listen(port, () => {
    console.info(`API listening on port ${port}`);
});
