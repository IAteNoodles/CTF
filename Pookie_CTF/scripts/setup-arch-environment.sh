#!/usr/bin/env bash
set -euo pipefail

# Directory of this script
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FRONTEND_DIR="${PROJECT_ROOT}/frontend"
LOG_DIR="${PROJECT_ROOT}/logs"

dependency_check() {
  if ! command -v paru >/dev/null 2>&1; then
    echo "paru is required but not found. Install paru (https://github.com/Morganamilo/paru) and re-run." >&2
    exit 1
  fi
}

install_system_packages() {
  local missing_packages=()

  if command -v node >/dev/null 2>&1; then
    echo "Node.js detected ($(node --version))."
  else
    missing_packages+=(nodejs-lts-hydrogen)
  fi

  if command -v python3 >/dev/null 2>&1; then
    echo "Python detected ($(python3 --version 2>/dev/null))."
  else
    missing_packages+=(python)
  fi

  local ganache_ready=0
  if [ -n "${GANACHE_BIN:-}" ]; then
    if [ -x "${GANACHE_BIN}" ] || [ -f "${GANACHE_BIN}" ]; then
      echo "Using GANACHE_BIN=${GANACHE_BIN}."
      ganache_ready=1
    fi
  fi

  if (( ! ganache_ready )) && command -v ganache >/dev/null 2>&1; then
    echo "Ganache CLI detected at $(command -v ganache)."
    ganache_ready=1
  fi

  if (( ! ganache_ready )); then
    missing_packages+=(ganache-cli)
  fi

  if (( ${#missing_packages[@]} )); then
    echo "Installing missing Arch packages: ${missing_packages[*]}"
    paru -S --needed --noconfirm "${missing_packages[@]}"
  else
    echo "Required system packages already installed; skipping paru install."
  fi
}

install_project_dependencies() {
  echo "Installing Node dependencies in project root..."
  (cd "${PROJECT_ROOT}" && npm install)

  echo "Installing Node dependencies in frontend..."
  (cd "${FRONTEND_DIR}" && npm install)
}

prepare_logs() {
  mkdir -p "${LOG_DIR}"
  echo "Logs will be captured under ${LOG_DIR}"
}

setup_backend_environment() {
  local backend_dir="${PROJECT_ROOT}/backend"
  local venv_path="${backend_dir}/.venv"

  if [ ! -d "${backend_dir}" ]; then
    echo "Backend directory not found; skipping Python setup."
    return
  fi

  if ! command -v python3 >/dev/null 2>&1; then
    echo "python3 is required to prepare the Flask backend. Install python3 and rerun." >&2
    exit 1
  fi

  if [ ! -d "${venv_path}" ]; then
    echo "Creating backend virtual environment..."
    python3 -m venv "${venv_path}"
  fi

  echo "Installing Python backend dependencies..."
  "${venv_path}/bin/pip" install --upgrade pip >/dev/null
  "${venv_path}/bin/pip" install -r "${backend_dir}/requirements.txt"

  if [ ! -f "${backend_dir}/.env" ] && [ -f "${backend_dir}/.env.example" ]; then
    cp "${backend_dir}/.env.example" "${backend_dir}/.env"
    cat <<'EOF'
[INFO] Created backend/.env from template. Update MINER_PRIVATE_KEY and MINER_MNEMONIC before launching services.
EOF
  fi
}

run_tests() {
  echo "Running unit and integration tests..."
  (cd "${PROJECT_ROOT}" && npm run test:all)
}

ensure_node_version() {
  if command -v node >/dev/null 2>&1; then
    local version major
    version="$(node --version | sed 's/^v//')"
    major="${version%%.*}"
    if (( major >= 23 )); then
      cat <<'EOF' >&2
[WARN] Detected Node.js version >= 23. Hardhat supports LTS releases (>=18, <=20).
If tests fail, install an LTS build via `paru -S nodejs-lts-hydrogen` and set it as default.
EOF
    fi
  fi
}

start_environment() {
  echo "Starting Ganache, deploying contracts, and launching frontend..."
  echo "Press Ctrl+C to stop all services."
  local backend_python="${PROJECT_ROOT}/backend/.venv/bin/python"
  if [ -x "${backend_python}" ]; then
    export PYTHON_BIN="${backend_python}"
  fi
  export LOG_DIR
  export GANACHE_HOST="${GANACHE_HOST:-0.0.0.0}"
  export BACKEND_HOST="${BACKEND_HOST:-0.0.0.0}"
  (cd "${PROJECT_ROOT}" && FORCE_DEPLOY=1 npm run start:env)
}

main() {
  dependency_check
  install_system_packages
  ensure_node_version
  install_project_dependencies
  setup_backend_environment
  prepare_logs
  run_tests
  start_environment
}

main "$@"
