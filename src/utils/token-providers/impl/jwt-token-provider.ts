import jwt from "jsonwebtoken";
import API_ERROR from "../../../config/errors.js";
import ApiError from "../../error/api-error.js";
import type TokenProvider from "../token-provider.js";
import type { CreateTokenParams, VerifyTokenParams } from "../../../types/utils/token-provider.js";
import type { JwtProviderDependencies } from "../../../types/utils/jwt-provider.js";

/**
 * JWT token provider for API sessions
 *
 * @author HattoriHanzo-Ronin
 */
export default class JwtProvider<
    Payload extends object,
    VerifiedPayload extends Payload = Payload
> implements TokenProvider<Payload, VerifiedPayload> {
    constructor(private readonly dependencies: JwtProviderDependencies) {}

    create({ payload }: CreateTokenParams<Payload>) {
        const { secret, expiresIn } = this.dependencies;
        return jwt.sign(payload, secret, { expiresIn });
    }

    verify({ token }: VerifyTokenParams) {
        try {
            const payload = jwt.verify(token, this.dependencies.secret);
            return payload as VerifiedPayload;
        } catch (err) {
            ApiError.handle([
                {
                    condition: err instanceof jwt.JsonWebTokenError,
                    message: "Token no válido",
                    status: 401,
                    apiError: API_ERROR.invalidToken,
                    cause: err
                }
            ]);

            throw err;
        }
    }
}
