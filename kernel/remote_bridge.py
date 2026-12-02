import subprocess
import os
import time
import sys
import re
import threading
import socket
from typing import Any, List, Optional
import tkinter as tk

# pyperclip es opcional — no es necesario, usamos PowerShell
try:
    import pyperclip  # type: ignore[import]
    _HAS_PYPERCLIP = True
except ImportError:
    _HAS_PYPERCLIP = False


def copy_to_clipboard(text: str) -> bool:
    """Copia texto al portapapeles usando PowerShell (nativo Windows, siempre funciona)."""
    try:
        subprocess.run(
            ["powershell", "-Command", f"Set-Clipboard -Value '{text}'"],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
        )
        return True
    except Exception:
        pass
    # Segundo intento: pyperclip
    if _HAS_PYPERCLIP:
        try:
            pyperclip.copy(text)  # type: ignore[union-attr]
            return True
        except Exception:
            pass
    return False


class RemoteBridge:
    """Sovereign Remote Bridge V3.1.0 — Bullet-proof Copy Button"""

    def __init__(self, ui_port: int = 2000, kernel_port: int = 3001):
        self.ui_port = ui_port
        self.kernel_port = kernel_port
        self.processes: List[Any] = []
        self.root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
        self.ui_dir = os.path.join(self.root_dir, "ui")
        self.kernel_file = os.path.join(self.root_dir, "kernel", "orchestrator.py")
        self.ui_env_path = os.path.join(self.ui_dir, ".env.local")
        self.cmd_prefix = "cloudflared"
        self.python_exe = sys.executable
        self.ui_url = ""

    # ---------------------------------------------------------------- helpers -

    def _kill_previous(self) -> None:
        print("[+] Limpiando sesiones anteriores...", flush=True)

        # Kill by process name (cloudflared, node)
        for name in ("cloudflared.exe", "node.exe"):
            subprocess.run(
                ["taskkill", "/F", "/IM", name, "/T"],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, shell=True
            )

        # Kill any process still holding the kernel/UI ports
        for port in (self.kernel_port, self.ui_port):
            try:
                result = subprocess.run(
                    f"netstat -ano | findstr :{port}",
                    shell=True, capture_output=True, text=True
                )
                pids = set()
                for line in result.stdout.splitlines():
                    parts = line.strip().split()
                    if len(parts) >= 5 and f":{port}" in parts[1]:
                        pids.add(parts[4])
                for pid in pids:
                    if pid.isdigit():
                        subprocess.run(
                            ["taskkill", "/F", "/T", "/PID", pid],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, shell=True
                        )
                        print(f"  [✓] Proceso en puerto {port} (PID {pid}) terminado.", flush=True)
            except Exception as e:
                print(f"  [!] Error al limpiar puerto {port}: {e}", flush=True)

        time.sleep(1.5)


    def _wait_port(self, port: int, label: str, timeout: int = 180) -> bool:
        print(f"[INFO] Esperando a {label} (:{port})...", flush=True)
        t0 = time.time()
        while time.time() - t0 < timeout:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.settimeout(1)
                try:
                    s.connect(("127.0.0.1", port))
                    print(f"[OK]   {label} listo.", flush=True)
                    return True
                except OSError:
                    elapsed = int(time.time() - t0)
                    if elapsed and elapsed % 20 == 0:
                        print(f"       ... esperando {label} ({elapsed}s)", flush=True)
                    time.sleep(2)
        print(f"[!] {label} no respondió a tiempo.", flush=True)
        return False

    def _drain(self, proc: Any, queue: Optional[List[str]] = None, log_file: Optional[str] = None) -> None:
        try:
            lf = open(log_file, "w") if log_file else None
            if proc.stdout:
                for raw in proc.stdout:
                    line = raw.strip()
                    if lf:
                        lf.write(line + "\n")
                        lf.flush()
                    if queue is not None:
                        queue.append(line)  # type: ignore[union-attr]
                        if len(queue) > 200:  # type: ignore[arg-type]
                            queue.pop(0)  # type: ignore[union-attr]
        except Exception:
            pass

    # --------------------------------------------------------------- servers -

    def start_kernel(self) -> None:
        print("[+] Encendiendo Kernel Sovereign...", flush=True)
        k = subprocess.Popen(
            [self.python_exe, "-m", "kernel.orchestrator"],
            cwd=self.root_dir,
            env={**os.environ, "PORT": str(self.kernel_port)},
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True
        )
        self.processes.append(k)
        threading.Thread(target=self._drain, args=(k, None, os.path.join(self.root_dir, "kernel_debug.log")), daemon=True).start()
        self._wait_port(self.kernel_port, "Kernel", 60)

    def start_ui(self) -> None:
        print("[+] Encendiendo Interfaz UI en Red Local (0.0.0.0)...", flush=True)
        u = subprocess.Popen(
            "npm run dev -- -H 0.0.0.0", cwd=self.ui_dir, shell=True,
            env={**os.environ, "PORT": str(self.ui_port), "HOSTNAME": "0.0.0.0"},
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True
        )
        self.processes.append(u)
        threading.Thread(target=self._drain, args=(u, None, os.path.join(self.root_dir, "ui_debug.log")), daemon=True).start()
        self._wait_port(self.ui_port, "Interfaz UI", 180)

    # --------------------------------------------------------------- tunnels -

    def _check_cloudflared(self) -> bool:
        try:
            r = subprocess.run(
                ["cloudflared", "--version"],
                stdout=subprocess.PIPE, stderr=subprocess.PIPE, shell=True
            )
            if r.returncode == 0:
                return True
        except Exception:
            pass
        lp = os.path.join(self.root_dir, "cloudflared.exe")
        if os.path.exists(lp):
            self.cmd_prefix = f'"{lp}"'
            return True
        return False

    def _start_tunnel(self, port: int, name: str) -> Optional[str]:
        print(f"[INFO] Abriendo túnel {name}...", flush=True)
        cmd = (
            f"{self.cmd_prefix} tunnel --no-autoupdate "
            f"--protocol http2 --url http://127.0.0.1:{port}"
        )
        proc = subprocess.Popen(
            cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True, bufsize=1, shell=True
        )
        self.processes.append(proc)

        captured: List[str] = []
        threading.Thread(target=self._drain, args=(proc, captured), daemon=True).start()

        pattern = r"https://[a-zA-Z0-9-]+\.trycloudflare\.com"
        deadline = time.time() + 120
        while time.time() < deadline:
            for line in list(captured):
                m = re.search(pattern, line)
                if m:
                    url = m.group(0).strip()
                    print(f"[OK]   {name} → {url}", flush=True)
                    return url
            if proc.poll() is not None:
                break
            time.sleep(0.8)

        print(f"[!] No se obtuvo URL para {name}.", flush=True)
        return None

    def _update_env(self, kernel_url: str) -> None:
        lines: List[str] = []
        if os.path.exists(self.ui_env_path):
            with open(self.ui_env_path) as f:
                lines = f.readlines()
        keep = [l for l in lines if not l.startswith("NEXT_PUBLIC_KERNEL_URL=")]
        with open(self.ui_env_path, "w") as f:
            f.write(f"NEXT_PUBLIC_KERNEL_URL={kernel_url}\n")
            f.writelines(keep)

    # ------------------------------------------------------------------- GUI -

    def _show_gui(self, url: str) -> None:
        """Ventana flotante con SOLO el botón de copiar. Siempre al frente."""
        root = tk.Tk()
        root.title("NanoAI — Copiar Acceso")

        # Centrar en pantalla
        w, h = 400, 130
        root.update_idletasks()
        sw = root.winfo_screenwidth()
        sh = root.winfo_screenheight()
        root.geometry(f"{w}x{h}+{(sw - w)//2}+{(sh - h)//2}")
        root.resizable(False, False)
        root.configure(bg="#0d0d0d")

        # Forzar al frente — esencial en Windows
        root.lift()
        root.attributes("-topmost", True)
        root.focus_force()

        # ---- widgets ----
        _short = url if len(url) <= 55 else url[0:55] + "…"  # type: ignore[index]
        lbl = tk.Label(
            root,
            text=f"URL LISTA → {_short}",
            font=("Consolas", 8), fg="#888", bg="#0d0d0d"
        )
        lbl.pack(pady=(8, 2))

        btn_txt = tk.StringVar(value="⬇  CLIC PARA COPIAR URL AL PORTAPAPELES")

        def do_copy() -> None:
            ok = copy_to_clipboard(url)
            if ok:
                btn_txt.set("✓  URL COPIADA — puedes pegarla ahora")
                btn.config(bg="#16a34a", fg="#fff")
            else:
                btn_txt.set("⚠  Error al copiar — copia manualmente arriba")
                btn.config(bg="#dc2626", fg="#fff")
            root.after(3000, lambda: (  # type: ignore[arg-type]
                btn_txt.set("⬇  CLIC PARA COPIAR URL AL PORTAPAPELES"),
                btn.config(bg="#fbbf24", fg="#000")
            ))

        btn = tk.Button(
            root, textvariable=btn_txt, command=do_copy,
            bg="#fbbf24", fg="#000",
            font=("Segoe UI", 11, "bold"),
            activebackground="#f59e0b",
            cursor="hand2", relief="flat", bd=0, pady=12
        )
        btn.pack(fill="x", padx=12, pady=4)

        tk.Label(
            root,
            text="Cierra esta ventana para apagar todos los motores NanoAI.",
            font=("Segoe UI", 7), fg="#444", bg="#0d0d0d"
        ).pack()

        def on_close() -> None:
            print("\n[!] Apagando motores NanoAI...", flush=True)
            for p in self.processes:
                try:
                    subprocess.run(
                        ["taskkill", "/F", "/T", "/PID", str(p.pid)],
                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, shell=True
                    )
                except Exception:
                    pass
            root.destroy()
            sys.exit(0)

        root.protocol("WM_DELETE_WINDOW", on_close)

        # Auto-copia al abrir la ventana y abre el browser 5s después
        root.after(300, do_copy)  # type: ignore[arg-type]

        def auto_open_browser() -> None:
            try:
                import webbrowser
                webbrowser.open(url + "?fresh=1")
                print(f"   🌐  Navegador abierto en: {url}?fresh=1", flush=True)
            except Exception:
                pass
        root.after(30000, auto_open_browser)  # type: ignore[arg-type]

        root.mainloop()

    # ------------------------------------------------------------------- run -


    def run(self) -> None:
        self._kill_previous()

        has_cloudflare = self._check_cloudflared()

        self.start_kernel()
        # Ya no se expone el Kernel mediante Cloudflare porque Next.js (UI) sirve como proxy nativo
        self._update_env("http://localhost:2001")

        self.start_ui()

        ui_url = None
        kernel_url = None
        if has_cloudflare:
            kernel_url = self._start_tunnel(self.kernel_port, "Kernel")
            ui_url = self._start_tunnel(self.ui_port, "UI")

        # Update .env.local with the kernel URL (tunnel or local fallback)
        effective_kernel_url = kernel_url if kernel_url else "http://localhost:2001"
        self._update_env(effective_kernel_url)

        # Get Local WiFi IP for stable access without Cloudflare
        local_ip = "127.0.0.1"
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
                s.connect(("8.8.8.8", 80))
                local_ip = s.getsockname()[0]
        except:
            pass
            
        local_ui_url = f"http://{local_ip}:{self.ui_port}"
        
        # Copiar la URL priorizando tu requerimiento: Cloudflare UI si existe
        final_url = ui_url if ui_url else local_ui_url
        copied = copy_to_clipboard(final_url)

        os.system("cls")
        print("\n" + "█" * 70)
        print("         👑  NANOAI SOBERANO — ACCESO GLOBAL ACTIVO (v3.2.0)")
        print("█" * 70)
        
        print("\n   [ ENLACES CLOUDFLARE PUBLICOS ]  (Si sale NXDOMAIN, recarga o usa los Locales)")
        if ui_url:
            print(f"   🌍  UI WEB    : {ui_url}")
        if kernel_url:
            print(f"   ⚙️  KERNEL API : {kernel_url}")
            
        print("\n   [ ENLACES DE RED LOCAL WIFI ]  (100% Estables en tu casa/oficina con el celular)")
        print(f"   🏠  UI WEB : {local_ui_url}")
        print(f"   🛠️  KERNEL LOCAL : http://{local_ip}:{self.kernel_port}")
        
        print(f"\n   🔑  KEY GLOBAL: change-me")
        
        if copied:
            print(f"\n   ✅  URL ({final_url}) COPIADA AL PORTAPAPELES")
        else:
            print("\n   ⚠   No se pudo auto-copiar. Usa el botón amarillo.")
            
        print("\n   >>> APARECERÁ UNA VENTANA AMARILLA — USA ESE BOTÓN O CIERRALA PARA APAGAR <<<")
        print("   >>> NO PRESIONES Ctrl+C NI CIERRES ESTA TERMINAL <<<\n", flush=True)



        try:
            self._show_gui(final_url)
        except KeyboardInterrupt:
            print("\n[!] Apagando...", flush=True)
            for p in self.processes:
                try:
                    subprocess.run(
                        ["taskkill", "/F", "/T", "/PID", str(p.pid)],
                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, shell=True
                    )
                except Exception:
                    pass


if __name__ == "__main__":
    RemoteBridge().run()
