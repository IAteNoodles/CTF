import io
import logging
import os
import secrets
import textwrap
import time
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_file

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

LOG_LEVEL_NAME = os.environ.get("BACKEND_LOG_LEVEL", "INFO").upper()
LOG_FORMAT = os.environ.get("BACKEND_LOG_FORMAT", "%(asctime)s [%(levelname)s] %(name)s: %(message)s")
ALLOWED_ORIGIN = os.environ.get("BACKEND_CORS_ORIGIN", "*")
LOG_LEVEL = getattr(logging, LOG_LEVEL_NAME, logging.INFO)
logging.basicConfig(level=LOG_LEVEL, format=LOG_FORMAT)
logger = logging.getLogger("miner_backend")
logger.setLevel(LOG_LEVEL)


def create_app():
    app = Flask(__name__)
    app.config["JSON_SORT_KEYS"] = False

    session_ttl = int(os.environ.get("MINER_SESSION_TTL", "600"))
    password = os.environ.get("MINER_PASSWORD", "pookie-miner")
    miner_address = os.environ.get("MINER_ADDRESS", "")
    session_store = {}

    logger.info(
        "Miner backend initialized (session_ttl=%s, miner_address=%s)",
        session_ttl,
        miner_address or "unknown"
    )
    logger.info("Configured miner password: %s", password)
    logger.info("CORS origin allowed: %s", ALLOWED_ORIGIN)

    def load_credentials():
        private_key = os.environ.get("MINER_PRIVATE_KEY", "").strip()
        mnemonic = os.environ.get("MINER_MNEMONIC", "").strip()
        placeholder_detected = (
            private_key.lower().startswith("0xyour")
            or "your twelve" in mnemonic.lower()
            or not private_key
            or not mnemonic
        )
        if placeholder_detected:
            logger.error(
                "Miner credentials are not configured. Set MINER_PRIVATE_KEY and MINER_MNEMONIC in backend/.env."
            )
            raise RuntimeError(
                "Miner credentials missing. Update backend/.env with the real MINER_PRIVATE_KEY and MINER_MNEMONIC."
            )
        logger.debug("Loaded miner credentials for address %s", miner_address or "unknown")
        return private_key, mnemonic

    def issue_token():
        token = secrets.token_urlsafe(24)
        session_store[token] = time.time()
        logger.debug("Issued session token %s…", f"{token[:6]}…")
        return token

    def validate_token(token):
        if not token:
            logger.warning("Token validation failed: no token supplied")
            return False
        created_at = session_store.get(token)
        if not created_at:
            logger.warning("Token validation failed: unknown token %s…", f"{token[:6]}…")
            return False
        if time.time() - created_at > session_ttl:
            session_store.pop(token, None)
            logger.info("Token %s… expired and was removed", f"{token[:6]}…")
            return False
        logger.debug("Token %s… validated", f"{token[:6]}…")
        return True

    @app.after_request
    def apply_cors_headers(response):
        response.headers["Access-Control-Allow-Origin"] = ALLOWED_ORIGIN
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        response.headers["Access-Control-Max-Age"] = "86400"
        if ALLOWED_ORIGIN != "*":
            response.headers["Access-Control-Allow-Credentials"] = "true"
        return response

    @app.route("/health", methods=["GET"])
    def health():
        return jsonify({
            "status": "ok",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "minerAddress": miner_address,
            "sessionTtl": session_ttl
        })

    @app.route("/api/miner/login", methods=["POST", "OPTIONS"])
    def miner_login():
        if request.method == "OPTIONS":
            return ("", 204)

        payload = request.get_json(silent=True) or {}
        logger.info("Miner login attempt from %s", request.remote_addr)
        provided_password = str(payload.get("password", "")).strip()
        if not provided_password or provided_password != password:
            logger.warning("Miner login rejected for %s: invalid password", request.remote_addr)
            return jsonify({"success": False, "error": "Invalid password."}), 401

        try:
            private_key, mnemonic = load_credentials()
        except RuntimeError as error:
            logger.error("Miner login failed: %s", error)
            return jsonify({"success": False, "error": str(error)}), 500

        token = issue_token()

        response_payload = {
            "success": True,
            "miner": {
                "address": miner_address,
                "privateKey": private_key,
                "mnemonic": mnemonic
            },
            "token": token,
            "expiresIn": session_ttl
        }
        logger.info(
            "Miner login succeeded for %s: token %s…, address %s",
            request.remote_addr,
            f"{token[:6]}…",
            miner_address or "unknown"
        )
        return jsonify(response_payload)

    @app.route("/api/miner/credentials", methods=["GET", "OPTIONS"])
    def miner_credentials():
        if request.method == "OPTIONS":
            return ("", 204)
        token = request.headers.get("Authorization", "").replace("Bearer ", "").strip()
        if not token:
            token = request.args.get("token", "").strip()

        if not validate_token(token):
            logger.warning("Credential download rejected for %s: invalid or expired token", request.remote_addr)
            return jsonify({"success": False, "error": "Unauthorized."}), 401

        try:
            private_key, mnemonic = load_credentials()
        except RuntimeError as error:
            logger.error("Credential download failed: %s", error)
            return jsonify({"success": False, "error": str(error)}), 500

        body = textwrap.dedent(
            f"""
            Pookie CTF Chain Miner Credentials
            Address: {miner_address or 'unknown'}
            Private Key: {private_key}
            Mnemonic: {mnemonic}
            """
        ).strip()

        stream = io.BytesIO(body.encode("utf-8"))
        filename = "miner-credentials.txt"

        logger.info(
            "Serving credential download for %s with token %s…",
            request.remote_addr,
            f"{token[:6]}…"
        )

        return send_file(
            stream,
            mimetype="text/plain",
            as_attachment=True,
            download_name=filename
        )

    return app


app = create_app()


if __name__ == "__main__":
    host = os.environ.get("BACKEND_HOST", "0.0.0.0")
    port = int(os.environ.get("BACKEND_PORT", "5000"))
    debug = bool(int(os.environ.get("BACKEND_DEBUG", "0")))
    logger.info("Starting Flask backend on http://%s:%s (debug=%s, cors_origin=%s)", host, port, debug, ALLOWED_ORIGIN)
    app.run(host=host, port=port, debug=debug)
