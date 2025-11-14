require("dotenv").config();
require("@nomicfoundation/hardhat-toolbox");

const GANACHE_URL = process.env.GANACHE_URL || "http://127.0.0.1:7545";
const GANACHE_PRIVATE_KEY = process.env.GANACHE_PRIVATE_KEY || "";

module.exports = {
  solidity: {
    version: "0.8.23",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    hardhat: {
      chainId: 31337
    },
    ganache: {
      url: GANACHE_URL,
      accounts: GANACHE_PRIVATE_KEY ? [GANACHE_PRIVATE_KEY] : undefined,
      chainId: 1337
    }
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts"
  }
};
