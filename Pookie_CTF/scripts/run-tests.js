#!/usr/bin/env node
const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

function collectTests(kind) {
  const dir = path.join(root, "test", kind);
  if (!fs.existsSync(dir)) {
    return [];
  }

  const files = [];

  function traverse(current) {
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const entryPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        traverse(entryPath);
      } else if (entry.isFile() && entry.name.endsWith(".test.js")) {
        files.push(path.relative(root, entryPath));
      }
    }
  }

  traverse(dir);
  return files;
}

function run(label, files) {
  if (files.length === 0) {
    console.log(`\n==> Skipping ${label}; no matching test files.`);
    return;
  }

  console.log(`\n==> Running ${label}...`);
  const result = spawnSync("npx", ["hardhat", "test", ...files], {
    cwd: root,
    stdio: "inherit",
    shell: false
  });

  if (result.status !== 0) {
    console.error(`\n${label} failed.`);
    process.exit(result.status || 1);
  }

  console.log(`\n${label} passed.`);
}

function main() {
  const requestedSuites = process.argv.slice(2);
  const validSuites = ["unit", "integration"];
  const suites = requestedSuites.length ? requestedSuites : validSuites;

  for (const suite of suites) {
    if (!validSuites.includes(suite)) {
      console.error(`Unknown suite: ${suite}`);
      process.exit(1);
    }
    const files = collectTests(suite);
    run(`${suite} tests`, files);
  }

  if (!requestedSuites.length || requestedSuites.length > 1) {
    console.log("\nAll tests passed.");
  }
}

main();
