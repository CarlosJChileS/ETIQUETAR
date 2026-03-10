from flask import jsonify
from typing import Optional
from werkzeug.exceptions import HTTPException, RequestEntityTooLarge


class AppError(Exception):
    status_code = 400

    def __init__(self, message: str, status_code: Optional[int] = None):
        super().__init__(message)
        self.message = message
        if status_code is not None:
            self.status_code = status_code


class ValidationError(AppError):
    status_code = 400


class UnsupportedFormatError(AppError):
    status_code = 400


def register_error_handlers(app):
    @app.errorhandler(AppError)
    def handle_app_error(error: AppError):
        app.logger.warning("AppError: status=%s, message=%s", error.status_code, error.message)
        return jsonify({"error": error.message}), error.status_code

    @app.errorhandler(RequestEntityTooLarge)
    def handle_file_too_large(error):
        app.logger.warning("Archivo demasiado grande")
        return jsonify({"error": "El archivo es demasiado grande (máximo 50 MB)"}), 413

    @app.errorhandler(HTTPException)
    def handle_http_exception(error: HTTPException):
        app.logger.warning("HTTPException: status=%s, path error=%s", error.code, error.description)
        return jsonify({"error": error.description}), error.code

    @app.errorhandler(Exception)
    def handle_unexpected_error(error: Exception):
        app.logger.exception("Unhandled server error", exc_info=error)
        return jsonify({"error": "Error interno del servidor"}), 500
