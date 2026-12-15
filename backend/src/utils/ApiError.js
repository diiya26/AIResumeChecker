class ApiError extends Error {
    constructor (statusCode, message , details) {
        super(message);
        this.statusCode = statusCode;
        this.details = details;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }

    static badRequest(message,details) {
        return new ApiError(400, message, details);
    }
    static unauthorized(message = "unauthorized"){
        return new ApiError(401, message);
    }
    static forbidden(message = "forbidden"){
        return new ApiError(403, message);
    }
    static notFound(message = "not Found"){
        return new ApiError(404, message);
    }
    static conflict(message ,details){
        return new ApiError(409, message);
    }
    static tooMany(message = "too Many requests"){
        return new ApiError(429, message);
    }
    static internal(message = "internal server error"){
        return new ApiError(500, message);
    }
}

module.exports = ApiError;