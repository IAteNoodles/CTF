#!/usr/bin/env node
const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");
const path = require("path");

const root = path.join(__dirname, "..");
const frontendDir = path.join(root, "frontend");
const backendDir = path.join(root, "backend");
const logDir = process.env.LOG_DIR || path.join(root, "logs");
fs.mkdirSync(logDir, { recursive: true });
console.log(`Logs will be written to ${logDir}`);

const ganacheBin = process.env.GANACHE_BIN || "ganache";
const ganacheHost = process.env.GANACHE_HOST || "0.0.0.0";
const ganachePort = process.env.GANACHE_PORT || "7545";
const dbPath = process.env.GANACHE_DB_PATH || path.join(root, ".ganache-db");
const ganacheMnemonic = process.env.GANACHE_MNEMONIC || "test test test test test test test test test test test junk";
const venvPython = path.join(backendDir, ".venv", "bin", "python");
const pythonBin = process.env.PYTHON_BIN || (fs.existsSync(venvPython) ? venvPython : "python3");
const backendHost = process.env.BACKEND_HOST || "0.0.0.0";
const backendPort = process.env.BACKEND_PORT || "5000";
const forceDeploy = process.env.FORCE_DEPLOY === "1";
const skipDeployOnPersist = process.env.SKIP_DEPLOY_ON_PERSIST !== "0";

let shouldDeployContracts = true;
let requireFreshChain = forceDeploy;

if (forceDeploy) {
  try {
    if (fs.existsSync(dbPath)) {
      fs.rmSync(dbPath, { recursive: true, force: true });
      console.log("FORCE_DEPLOY=1 detected; cleared Ganache data directory for a fresh chain.");
    }
  } catch (err) {
    console.warn(`Failed to reset Ganache database (${err.message}). Continuing with existing data.`);
  }
}

try {
  const exists = fs.existsSync(dbPath);
  if (!exists) {
    fs.mkdirSync(dbPath, { recursive: true });
  }
  const contents = exists ? fs.readdirSync(dbPath).filter((name) => !name.startsWith(".")) : [];
  const hasExistingData = contents.length > 0;
  if (!forceDeploy && skipDeployOnPersist && hasExistingData) {
    shouldDeployContracts = false;
  }
} catch (err) {
  console.warn(`Unable to prepare Ganache database path (${err.message}). Falling back to in-memory mode.`);
  shouldDeployContracts = true;
}
if (forceDeploy) {
  shouldDeployContracts = true;
}

let ganacheProcess;
let deployProcess;
let frontendProcess;
let backendProcess;
let readyForDeploy = false;

const MIN_DEPLOY_BALANCE = BigInt("1000000000000000000"); // 1 ETH
const WEI_PER_ETH = MIN_DEPLOY_BALANCE;

const logStreams = new Map();

function sanitiseLabel(label) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function getLogStream(label) {
  const key = sanitiseLabel(label);
  if (!logStreams.has(key)) {
    const streamPath = path.join(logDir, `${key || "service"}.log`);
    const stream = fs.createWriteStream(streamPath, { flags: "a" });
    logStreams.set(key, stream);
  }
  return logStreams.get(key);
}

function formatEth(wei) {
  if (typeof wei !== "bigint") {
    return "0";
  }
  const whole = wei / WEI_PER_ETH;
  const fraction = wei % WEI_PER_ETH;
  if (fraction === 0n) {
    return whole.toString();
  }
  const fractionStr = fraction.toString().padStart(18, "0").replace(/0+$/, "");
  return `${whole.toString()}.${fractionStr}`;
}

async function rpcRequest(method, params = []) {
  const payload = JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params });
  const options = {
    hostname: ganacheHost === "0.0.0.0" ? "127.0.0.1" : ganacheHost,
    port: Number(ganachePort),
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(payload)
    }
  };

  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => {
        try {
          const body = Buffer.concat(chunks).toString("utf8");
          const parsed = JSON.parse(body);
          if (parsed.error) {
            return reject(new Error(parsed.error.message || `Ganache RPC ${method} failed`));
          }
          resolve(parsed.result);
        } catch (err) {
          reject(err);
        }
      });
    });

    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

async function fetchGanacheAccounts() {
  const accounts = await rpcRequest("eth_accounts", []);
  if (!Array.isArray(accounts)) {
    throw new Error("Unexpected Ganache RPC response");
  }
  return accounts.filter((addr) => typeof addr === "string");
}

async function fetchBalance(address) {
  const balanceHex = await rpcRequest("eth_getBalance", [address, "latest"]);
  if (typeof balanceHex !== "string") {
    throw new Error("Invalid balance response");
  }
  return BigInt(balanceHex);
}

async function ensureDeployerFunded(accounts) {
  if (!Array.isArray(accounts) || accounts.length === 0) {
    return false;
  }

  const deployer = accounts[0];

  try {
    const targetBalance = MIN_DEPLOY_BALANCE * 1_000n;
    await rpcRequest("evm_setAccountBalance", [deployer, `0x${targetBalance.toString(16)}`]);
    const updatedBalance = await fetchBalance(deployer);
    console.log(`Set deployer ${deployer} balance to ${formatEth(updatedBalance)} ETH.`);
    return updatedBalance >= MIN_DEPLOY_BALANCE;
  } catch (err) {
    console.warn(`Failed to set deployer balance (${err.message}).`);
    return false;
  }
}

async function shouldRedeployForMiner() {
  if (shouldDeployContracts) {
    return true;
  }

  const latestPath = path.join(root, "deployments", "latest.json");
  if (!fs.existsSync(latestPath)) {
    return true;
  }

  let deployment;
  try {
    deployment = JSON.parse(fs.readFileSync(latestPath, "utf8"));
  } catch (err) {
    console.warn(`Unable to read ${latestPath} (${err.message}). Forcing redeploy.`);
    return true;
  }

  if (!deployment?.miner) {
    return true;
  }

  try {
    const accounts = await fetchGanacheAccounts();
    if (!accounts.length) {
      console.warn("Ganache returned no unlocked accounts; forcing redeploy.");
      requireFreshChain = true;
      return true;
    }
    const minerLower = deployment.miner.toLowerCase();
    const accountsLower = accounts.map((addr) => addr.toLowerCase());
    if (!accountsLower.includes(minerLower)) {
      console.log(
        `Recorded miner ${deployment.miner} is not among unlocked Ganache accounts. Contracts will be redeployed to sync.`
      );
      requireFreshChain = true;
      return true;
    }
    return false;
  } catch (err) {
    console.warn(`Failed to verify Ganache accounts (${err.message}). Redeploying to stay consistent.`);
    requireFreshChain = true;
    return true;
  }
}

function prefixStream(stream, label) {
  const fileStream = getLogStream(label);
  stream.on("data", (chunk) => {
    const lines = chunk.toString().split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      const output = `[${label}] ${line}`;
      process.stdout.write(`${output}\n`);
      fileStream.write(`${new Date().toISOString()} ${output}\n`);
    }
  });
}

function closeLogStreams() {
  for (const stream of logStreams.values()) {
    stream.end();
  }
  logStreams.clear();
}

function shutdown(code = 0) {
  if (frontendProcess) {
    frontendProcess.kill("SIGINT");
  }
  if (deployProcess) {
    deployProcess.kill("SIGINT");
  }
  if (backendProcess) {
    backendProcess.kill("SIGINT");
  }
  if (ganacheProcess) {
    ganacheProcess.kill("SIGINT");
  }
  setTimeout(() => process.exit(code), 200);
}

function startFrontend() {
  if (frontendProcess) {
    return;
  }
  frontendProcess = spawn("npm", ["run", "dev"], {
    cwd: frontendDir,
    stdio: ["ignore", "pipe", "pipe"]
  });
  prefixStream(frontendProcess.stdout, "frontend");
  prefixStream(frontendProcess.stderr, "frontend");
  frontendProcess.on("exit", (code) => {
    console.log(`Frontend exited with code ${code ?? 0}`);
    shutdown(code || 0);
  });
}

function startBackend() {
  if (backendProcess) {
    return;
  }

  if (!fs.existsSync(backendDir)) {
    console.warn("Backend directory missing; skipping Flask service startup.");
    return;
  }

  const command = pythonBin.trim();
  const scriptPath = path.join(root, "backend", "app.py");
  const backendEnv = {
    ...process.env,
    MINER_PASSWORD: process.env.MINER_PASSWORD || "pookie-miner",
    BACKEND_HOST: process.env.BACKEND_HOST || backendHost,
    BACKEND_PORT: process.env.BACKEND_PORT || backendPort
  };

  if (!process.env.MINER_PASSWORD) {
    console.log('Using default miner password "pookie-miner". Set MINER_PASSWORD to override.');
  }

  if (!backendEnv.MINER_PRIVATE_KEY || !backendEnv.MINER_MNEMONIC) {
    console.warn(
      "MINER_PRIVATE_KEY or MINER_MNEMONIC not set. Miner unlock will be disabled until credentials are provided."
    );
  }

  console.log(`Starting Flask backend using ${command} ${scriptPath}`);
  backendProcess = spawn(command, [scriptPath], {
    cwd: root,
    env: backendEnv,
    stdio: ["ignore", "pipe", "pipe"]
  });

  prefixStream(backendProcess.stdout, "backend");
  prefixStream(backendProcess.stderr, "backend");

  backendProcess.on("error", (err) => {
    console.error(`Failed to start Flask backend (${err.message}).`);
    console.error("Set PYTHON_BIN or provision backend/.venv/bin/python, then retry.");
    shutdown(1);
  });

  backendProcess.on("exit", (code) => {
    console.log(`Flask backend exited with code ${code ?? 0}`);
    shutdown(code || 0);
  });
}

function deployContracts() {
  if (deployProcess) {
    return;
  }
  deployProcess = spawn("npm", ["run", "deploy:ganache:sync"], {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"]
  });
  prefixStream(deployProcess.stdout, "deploy");
  prefixStream(deployProcess.stderr, "deploy");
  deployProcess.on("exit", (code) => {
    if (code !== 0) {
      console.error("Deployment failed. Stopping services.");
      shutdown(code || 1);
      return;
    }
    console.log("Deployment complete. Launching backend and frontend...");
    startBackend();
    startFrontend();
  });
}

function resolveGanacheCommand() {
  const candidate = ganacheBin.trim();
  const args = [
    "--server.host",
    ganacheHost,
    "--server.port",
    ganachePort,
    "--chain.chainId",
    "1337",
    "--wallet.totalAccounts",
    "10",
    "--wallet.mnemonic",
    ganacheMnemonic,
    "--database.dbPath",
    dbPath
  ];

  try {
    const stat = fs.statSync(candidate);
    const executable = !!(stat.mode & fs.constants.S_IXUSR);
    if (!executable || candidate.endsWith(".js")) {
      return { command: process.execPath, args: [candidate, ...args] };
    }
  } catch (error) {
    // If stat fails we still allow spawn to try the raw command (useful for global binaries on PATH)
    if (candidate.endsWith(".js")) {
      return { command: process.execPath, args: [candidate, ...args] };
    }
  }

  return { command: candidate, args };
}

function startGanache() {
  const { command, args } = resolveGanacheCommand();
  console.log(`Starting Ganache using command: ${command} ${args.join(" ")}`);
  console.log(`Ganache data directory: ${dbPath}`);
  ganacheProcess = spawn(command, args, {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"]
  });

  prefixStream(ganacheProcess.stdout, "ganache");
  prefixStream(ganacheProcess.stderr, "ganache");

  ganacheProcess.on("error", (err) => {
    console.error(`Failed to start Ganache (${err.message}).`);
    console.error("Ensure Ganache is installed, e.g. `paru -S ganache-cli`, or set GANACHE_BIN.");
    shutdown(1);
  });

  ganacheProcess.stdout.on("data", (chunk) => {
    if (!readyForDeploy && chunk.toString().includes("Listening on")) {
      readyForDeploy = true;
      (async () => {
        const redeployNeeded = await shouldRedeployForMiner();
        if (redeployNeeded) {
          shouldDeployContracts = true;
        }

        if (shouldDeployContracts) {
          try {
            const accounts = await fetchGanacheAccounts();
            const funded = await ensureDeployerFunded(accounts);
            if (!funded) {
              console.warn("Proceeding without guaranteed deployer funds; deployment may still fail.");
            }
          } catch (err) {
            console.warn(`Pre-deploy account check failed (${err.message}). Proceeding with deployment attempt.`);
          }
          console.log("Ganache ready. Deploying contracts...");
          deployContracts();
        } else {
          console.log("Ganache ready. Existing data detected; skipping auto-deploy.");
          startBackend();
          startFrontend();
        }
      })().catch((err) => {
        console.error(`Deployment readiness check failed (${err.message}). Forcing redeploy.`);
        shouldDeployContracts = true;
        deployContracts();
      });
    }
  });

  ganacheProcess.on("exit", (code) => {
    console.log(`Ganache exited with code ${code ?? 0}`);
    shutdown(code || 0);
  });
}

process.on("SIGINT", () => {
  console.log("Received SIGINT. Shutting down services...");
  shutdown(0);
});

process.on("SIGTERM", () => {
  console.log("Received SIGTERM. Shutting down services...");
  shutdown(0);
});

process.on("exit", () => {
  closeLogStreams();
});

startGanache();
