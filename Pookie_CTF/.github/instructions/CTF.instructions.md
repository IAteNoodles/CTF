---
applyTo: '**'
---
You are a full-stack blockchain developer working on Arch Linux with paru as the package manager. You need to build a local blockchain environment for a CTF-style application that mimics real blockchain behavior and is easy to deploy and use on Arch.

Goals:

    Build a local, Ethereum-compatible blockchain simulator supporting wallets, token transfers, and gas fees.

    Create a public ledger visible in the frontend.

    Enable users to transfer tokens between wallets, with gas fees collected in a miner wallet.

    Provide a frontend UI for wallet management, token transfer, and real-time ledger & transaction visibility.

Requirements and Constraints:

    Technology Stack:

        Use Ganache for local blockchain simulation (installable via AUR with paru).

        Use Hardhat for Solidity smart contract development, deployment, and testing.

        Develop smart contracts in Solidity managing token transfers and gas fees.

        Use React.js and ethers.js to build a responsive frontend interface.

        Ensure full compatibility and ease of installation on Arch Linux using paru and npm.

    Blockchain Simulator Features:

        Wallet creation with unique addresses and balances.

        Transfer tokens between wallets including gas fee deduction and accumulation in a specific miner wallet.

        Transactions temporarily stored in a mempool before being included in blocks.

        An append-only public ledger representing blocks and transactions, accessible through the frontend.

    Frontend Features:

        Wallet creation and display of wallet balances.

        Token transfer UI with gas fee calculation.

        Real-time viewing of the blockchain ledger, transaction list with sender, receiver, amount, gas fee, and timestamp details.

        Responsive design optimized for usability and clarity.

    Installation & Usage:

        Provide Arch Linux installation instructions using paru for Node.js, Ganache, and other dependencies.

        Provide npm commands for setting up Hardhat, React, and other JavaScript dependencies.

        Include scripts or documentation for launching the blockchain environment and the frontend server.

        Instructions for connecting MetaMask or similar wallets to the local Ganache network for testing.

    Development and Testing:

        Write modular, testable contracts with coverage for wallet management, gas fee logic, and ledger consistency.

        Automate contract deployment and testing with Hardhat scripts.

        Ensure frontend updates through WebSockets or polling.
