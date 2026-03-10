import socket
import threading
import webbrowser

from label_app import create_app

app = create_app()


def _open_browser():
    """Abre el navegador una vez que el servidor esté listo."""
    webbrowser.open("http://localhost:5000")


def _port_in_use(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", port)) == 0


if __name__ == "__main__":
    port = 5000
    if _port_in_use(port):
        print(f"⚠️  El puerto {port} ya está en uso. Cierra la otra instancia primero.")
        input("Presiona Enter para salir...")
    else:
        threading.Timer(1.5, _open_browser).start()
        app.run(debug=False, port=port)
