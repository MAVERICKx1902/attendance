import subprocess, sys, pathlib

base_dir = pathlib.Path(__file__).parent
frontend_dir = base_dir / "frontend"
backend_dir = base_dir / "backend"

sys.path.insert(0, str(backend_dir))

print("Starting frontend dev server...")
try:
    subprocess.Popen(["npm", "run", "dev"], cwd=frontend_dir, shell=True)
except Exception as e:
    print(e)

print("Starting backend pywebview app...")
import app
app.start_app()
