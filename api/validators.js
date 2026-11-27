import { AppError } from './errors.js';

const requireFields = (values, fields, message) => {
    if (fields.some(field => !values[field])) {
        throw new AppError(400, message);
    }
};

export const validateRequest = (validate) => (req, res, next) => {
    try {
        validate(req);
        next();
    } catch (error) {
        if (!(error instanceof AppError)) return next(error);
        return res.status(error.status).json({ message: error.message });
    }
};

export const validateBodyFields = (fields, message) =>
    validateRequest(req => requireFields(req.body || {}, fields, message));

export const validateQueryFields = (fields, message) =>
    validateRequest(req => requireFields(req.query, fields, message));
