export class AppError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

export const sendControllerError = (res, error, logMessage, fallbackMessage) => {
    console.error(logMessage, error);
    if (error instanceof AppError) {
        return res.status(error.status).json({ message: error.message });
    }
    return res.status(500).send(fallbackMessage);
};
