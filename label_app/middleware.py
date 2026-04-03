from flask import request


def configure_compression(app):
    """Enable gzip compression for responses > 500 bytes"""
    try:
        from flask_compress import Compress
        Compress(app)
        app.logger.info("Compresión HTTP activada")
    except ImportError:
        app.logger.warning("flask-compress no instalado, compresión deshabilitada")


def configure_performance_headers(app):
    """Add caching and performance headers"""

    @app.after_request
    def add_performance_headers(response):
        if request.path.startswith("/static/"):
            response.cache_control.no_cache = True
            response.cache_control.no_store = True
            response.cache_control.must_revalidate = True

        # Prevent caching of API responses
        elif request.path.startswith(("/upload", "/barcode")):
            response.cache_control.no_cache = True
            response.cache_control.no_store = True
            response.cache_control.must_revalidate = True

        # Security hardening headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        response.headers["Cross-Origin-Opener-Policy"] = "same-origin"
        response.headers["Cross-Origin-Resource-Policy"] = "same-origin"

        csp_policy = (
            "default-src 'self'; "
            "script-src 'self' https://unpkg.com; "
            "style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data:; "
            "connect-src 'self'; "
            "font-src 'self' data:; "
            "object-src 'none'; "
            "base-uri 'none'; "
            "frame-ancestors 'none'; "
            "form-action 'self'"
        )
        response.headers["Content-Security-Policy"] = csp_policy

        return response
