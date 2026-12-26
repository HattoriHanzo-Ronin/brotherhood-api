/**
 * Image conversion failure that can be returned to the calling API
 *
 * @author HattoriHanzo-Ronin
 */
export default class ImageConversionError extends Error {
    private readonly statusCode: number;

    constructor(status: number, message: string, options?: ErrorOptions) {
        super(message, options);
        this.statusCode = status;
    }

    /**
     * Returns the HTTP status
     *
     * @returns HTTP status
     */
    get status(): number {
        return this.statusCode;
    }
}
