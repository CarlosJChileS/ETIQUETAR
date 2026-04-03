import socket
import threading
import webbrowser
import sys

from label_app import create_app

app = create_app()


def _open_browser():
    """Abre el navegador una vez que el servidor esté listo."""
    webbrowser.open("http://localhost:5000")


def _port_in_use(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", port)) == 0


def _notify_user(title: str, message: str) -> None:
    """
    Mostrar un aviso sin depender de consola/stdin.
    """
    try:
        import ctypes

        ctypes.windll.user32.MessageBoxW(0, message, title, 0x10)  # MB_ICONERROR
    except Exception:
        # Último recurso: no bloquear ejecución si no se puede mostrar UI.
        try:
            app.logger.error("%s: %s", title, message)
        except Exception:
            pass


if __name__ == "__main__":
    port = 5000
    if _port_in_use(port):
        _notify_user(
            "EtiquetarApp",
            f"El puerto {port} ya está en uso.\n\n"
            "Cierra la otra instancia de EtiquetarApp y vuelve a intentar.",
        )
        sys.exit(1)
    else:
        threading.Timer(1.5, _open_browser).start()
        app.run(debug=False, port=port)
