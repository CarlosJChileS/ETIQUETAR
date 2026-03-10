import os
import time

from flask import Flask, g, request

from .api.routes import api_bp
from .config import AppConfig
from .errors import register_error_handlers
from .logging_config import configure_logging
from .middleware import configure_compression, configure_performance_headers


def create_app(config: type[AppConfig] = AppConfig) -> Flask:
    app = Flask(
        __name__,
        template_folder=os.path.join(config.BASE_DIR, "templates"),
        static_folder=os.path.join(config.BASE_DIR, "static"),
    )
    app.config.from_object(config)
    configure_logging(app)
    configure_compression(app)
    configure_performance_headers(app)

    register_error_handlers(app)
    app.register_blueprint(api_bp)

    @app.before_request
    def before_request_log_start():
        g.request_start_time = time.perf_counter()

    @app.after_request
    def after_request_log_end(response):
        started = getattr(g, "request_start_time", None)
        duration_ms = 0.0 if started is None else (time.perf_counter() - started) * 1000
        app.logger.info(
            "%s %s -> %s (%.2f ms)",
            request.method,
            request.path,
            response.status_code,
            duration_ms,
        )
        return response

    app.logger.info("Aplicación creada correctamente")

    return app
