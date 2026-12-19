import { z } from "zod";
import { SOCKET_ENTITY } from "../config/constants.js";

const SOCKET_SUBSCRIPTION_SCHEMA = z.strictObject({
    entities: z.array(z.enum(Object.values(SOCKET_ENTITY))).min(1).max(Object.keys(SOCKET_ENTITY).length)
});

export default SOCKET_SUBSCRIPTION_SCHEMA;
