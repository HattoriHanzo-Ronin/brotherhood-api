import createApp from "./app.js";
import ENV from "./config/environment.js";
import ImagesController from "./controllers/images-controller.js";
import DefaultImageConverter from "./services/impl/default-image-converter.js";

const { port } = ENV;
const app = createApp({ imageController: new ImagesController({ imageConverter: new DefaultImageConverter() }) });
app.listen(port);
