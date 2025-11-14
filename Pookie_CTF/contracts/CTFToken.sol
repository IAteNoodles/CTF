// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

/// @title CTFToken - Mini blockchain simulator token with explicit mempool and block ledger
/// @notice Supports queued transfers, miner-controlled block production, and gas fee redistribution
contract CTFToken {
    struct PendingTx {
        uint256 id;
        address from;
        address to;
        uint256 amount;
        uint256 gasFee;
        uint256 priorityFee;
        uint256 timestamp;
        bytes32 txHash;
        uint8 txType;
    }

    struct AbortedTx {
        PendingTx txData;
        address miner;
        uint256 abortedAt;
    }

    struct BlockHeader {
        uint256 index;
        uint256 timestamp;
        bytes32 previousHash;
        bytes32 blockHash;
        uint256 txCount;
    }

    struct ContractOffer {
        uint256 id;
        address creator;
        string title;
        string description;
        uint256 price;
        uint256 maxUses;
        uint256 uses;
        uint256 rewardPool;
        bool active;
        bool requiresAnswer;
        string lockedAnswer;
    }

    struct ContractResponse {
        address responder;
        string answer;
        uint256 timestamp;
    }

    mapping(address => uint256) private balances;
    mapping(address => bool) public registered;
    mapping(address => bool) public faucetClaimed;

    PendingTx[] private mempool;
    AbortedTx[] private abortedHistory;
    BlockHeader[] private blockHeaders;
    mapping(uint256 => PendingTx[]) private blockTransactions;

    ContractOffer[] private contractOffers;
    mapping(uint256 => ContractResponse[]) private contractResponses;
    mapping(uint256 => mapping(address => bool)) private contractPurchasers;

    uint256 private nextContractId = 1;

    address public immutable miner;
    uint256 public immutable faucetAmount;

    uint256 private nextTxId = 1;

    uint256 public totalSupply;
    uint256 public baseGasFee;
    uint256 public feeBasisPoints; // e.g. 100 = 1%

    uint8 private constant TX_TYPE_TRANSFER = 0;
    uint8 private constant TX_TYPE_CONTRACT = 1;

    event WalletRegistered(address indexed wallet, uint256 initialBalance);
    event TransferQueued(
        uint256 indexed position,
        uint256 indexed txId,
        address indexed from,
        address to,
        uint256 amount,
        uint256 gasFee,
        uint256 priorityFee,
        bytes32 txHash
    );
    event TransferCancelled(uint256 indexed oldPosition, uint256 indexed txId, address indexed by);
    event TransferAborted(
        uint256 indexed oldPosition,
        uint256 indexed txId,
        address indexed miner,
        address from,
        address to,
        uint256 amount
    );
    event BlockMined(uint256 indexed blockIndex, bytes32 blockHash, uint256 txCount, uint256 minerReward);
    event GasConfigUpdated(uint256 baseFee, uint256 feeBps);
    event ContractOfferCreated(
        uint256 indexed contractId,
        address indexed creator,
        uint256 price,
        uint256 maxUses,
        bool requiresAnswer
    );
    event ContractOfferClosed(uint256 indexed contractId, address indexed by);
    event ContractOfferPurchased(
        uint256 indexed contractId,
        address indexed buyer,
        uint256 price,
        string answer
    );

    modifier onlyMiner() {
        require(msg.sender == miner, "Only miner");
        _;
    }

    constructor(
        uint256 _initialSupply,
        uint256 _faucetAmount,
        uint256 _baseGasFee,
        uint256 _feeBasisPoints,
        address _miner
    ) {
        require(_miner != address(0), "Miner required");
        miner = _miner;
        faucetAmount = _faucetAmount;
        baseGasFee = _baseGasFee;
        feeBasisPoints = _feeBasisPoints;

        registered[_miner] = true;
        faucetClaimed[_miner] = true;
        balances[_miner] = _initialSupply;
        totalSupply = _initialSupply;
        emit WalletRegistered(_miner, _initialSupply);

        // genesis block placeholder so the ledger is never empty
        bytes32 genesisHash = keccak256(abi.encodePacked(block.timestamp, _miner));
        blockHeaders.push(
            BlockHeader({
                index: 0,
                timestamp: block.timestamp,
                previousHash: bytes32(0),
                blockHash: genesisHash,
                txCount: 0
            })
        );
    }

    function registerWallet() external {
        if (!registered[msg.sender]) {
            registered[msg.sender] = true;
        }
        require(!faucetClaimed[msg.sender], "Faucet claimed");
        faucetClaimed[msg.sender] = true;
        balances[msg.sender] += faucetAmount;
        totalSupply += faucetAmount;
        emit WalletRegistered(msg.sender, faucetAmount);
    }

    function createWallet() external {
        require(!registered[msg.sender], "Wallet exists");
        registered[msg.sender] = true;
        faucetClaimed[msg.sender] = false;
        emit WalletRegistered(msg.sender, 0);
    }

    function balanceOf(address account) external view returns (uint256) {
        return balances[account];
    }

    function calculateFee(uint256 amount) public view returns (uint256) {
        return baseGasFee + (amount * feeBasisPoints) / 10_000;
    }

    function queueTransfer(address to, uint256 amount, uint256 priorityFee) external returns (uint256 position) {
        require(registered[msg.sender], "Sender unregistered");
        require(registered[to], "Recipient unregistered");
        require(to != address(0), "Bad recipient");
        require(amount > 0, "Amount required");

        uint256 fee = calculateFee(amount);
        uint256 totalCost = amount + fee + priorityFee;
        require(balances[msg.sender] >= totalCost, "Insufficient balance");

        balances[msg.sender] -= totalCost;

        uint256 txId = nextTxId;
        bytes32 txHash = keccak256(
            abi.encodePacked(txId, msg.sender, to, amount, fee, priorityFee, block.timestamp, mempool.length)
        );

        PendingTx memory pending = PendingTx({
            id: txId,
            from: msg.sender,
            to: to,
            amount: amount,
            gasFee: fee,
            priorityFee: priorityFee,
            timestamp: block.timestamp,
            txHash: txHash,
            txType: TX_TYPE_TRANSFER
        });

        position = _insertMempool(pending);
        nextTxId += 1;
        emit TransferQueued(position, txId, pending.from, pending.to, pending.amount, pending.gasFee, pending.priorityFee, txHash);
    }

    function cancelTransfer(uint256 position) external {
        require(position < mempool.length, "Invalid position");
        PendingTx memory pending = mempool[position];
        require(pending.from == msg.sender, "Not sender");

        balances[msg.sender] += pending.amount + pending.gasFee + pending.priorityFee;
        _removeMempoolEntry(position);
        emit TransferCancelled(position, pending.id, msg.sender);
    }

    function abortTransfer(uint256 position) external onlyMiner {
        require(position < mempool.length, "Invalid position");
        PendingTx memory pending = mempool[position];

        balances[pending.from] += pending.amount + pending.gasFee + pending.priorityFee;
        _removeMempoolEntry(position);

        abortedHistory.push(
            AbortedTx({
                txData: pending,
                miner: msg.sender,
                abortedAt: block.timestamp
            })
        );

        emit TransferAborted(position, pending.id, msg.sender, pending.from, pending.to, pending.amount);
    }

    function mineMempool(uint256 batchSize) external onlyMiner returns (uint256 newBlockIndex) {
        require(batchSize > 0, "Batch > 0");
        require(mempool.length > 0, "Mempool empty");

        if (batchSize > mempool.length) {
            batchSize = mempool.length;
        }

        PendingTx[] memory executed = new PendingTx[](batchSize);
        uint256 minerReward = 0;

        for (uint256 i = 0; i < batchSize; i++) {
            PendingTx memory pending = mempool[i];
            balances[pending.to] += pending.amount;
            minerReward += pending.gasFee + pending.priorityFee;
            executed[i] = pending;
        }

        // shift the remaining transactions to keep FIFO order intact
        uint256 remaining = mempool.length - batchSize;
        for (uint256 i = 0; i < remaining; i++) {
            mempool[i] = mempool[i + batchSize];
        }
        for (uint256 i = 0; i < batchSize; i++) {
            mempool.pop();
        }

        balances[miner] += minerReward;

        BlockHeader memory previous = blockHeaders[blockHeaders.length - 1];
        newBlockIndex = previous.index + 1;
        bytes32 blockHash = keccak256(
            abi.encodePacked(previous.blockHash, block.timestamp, batchSize, minerReward)
        );

        blockHeaders.push(
            BlockHeader({
                index: newBlockIndex,
                timestamp: block.timestamp,
                previousHash: previous.blockHash,
                blockHash: blockHash,
                txCount: batchSize
            })
        );

        PendingTx[] storage stored = blockTransactions[newBlockIndex];
        for (uint256 i = 0; i < batchSize; i++) {
            stored.push(executed[i]);
        }

        emit BlockMined(newBlockIndex, blockHash, batchSize, minerReward);
    }

    function setGasParams(uint256 newBaseFee, uint256 newFeeBps) external onlyMiner {
        baseGasFee = newBaseFee;
        feeBasisPoints = newFeeBps;
        emit GasConfigUpdated(newBaseFee, newFeeBps);
    }

    function createContractOffer(
        string calldata title,
        string calldata description,
        uint256 price,
        uint256 maxUses,
        bool requiresAnswer,
        string calldata answer
    ) external returns (uint256 contractId) {
        require(registered[msg.sender], "Creator unregistered");
        require(bytes(title).length > 0, "Title required");
        require(price > 0, "Price required");
        require(maxUses > 0, "Uses required");

        uint256 rewardPool;
        string memory storedAnswer;
        if (requiresAnswer) {
            uint256 totalPayout = price * maxUses;
            require(balances[msg.sender] >= totalPayout, "Insufficient balance for bounty pool");
            balances[msg.sender] -= totalPayout;
            balances[address(this)] += totalPayout;
            rewardPool = totalPayout;
            storedAnswer = "";
        } else {
            require(bytes(answer).length > 0, "Answer required");
            storedAnswer = answer;
        }

        contractId = nextContractId;
        nextContractId += 1;

        contractOffers.push(
            ContractOffer({
                id: contractId,
                creator: msg.sender,
                title: title,
                description: description,
                price: price,
                maxUses: maxUses,
                uses: 0,
                active: true,
                rewardPool: rewardPool,
                requiresAnswer: requiresAnswer,
                lockedAnswer: storedAnswer
            })
        );

        emit ContractOfferCreated(contractId, msg.sender, price, maxUses, requiresAnswer);
    }

    function purchaseContractOffer(uint256 contractId, string calldata answer) external {
        uint256 index = _resolveContractIndex(contractId);
        ContractOffer storage offer = contractOffers[index];

        require(offer.active, "Contract inactive");
        require(offer.creator != msg.sender, "Cannot self-purchase");
        require(registered[msg.sender], "Buyer unregistered");

        address ledgerFrom;
        address ledgerTo;
        uint256 ledgerAmount = offer.price;
        uint256 ledgerPriority = 0;

        if (offer.requiresAnswer) {
            require(bytes(answer).length > 0, "Answer required");
            ledgerFrom = address(this);
            ledgerTo = msg.sender;
        }

        if (offer.maxUses > 0) {
            require(offer.uses < offer.maxUses, "No uses remaining");
        }

        uint256 fee = calculateFee(offer.price);
        if (offer.requiresAnswer) {
            require(balances[msg.sender] >= fee, "Insufficient balance for fee");
            require(offer.rewardPool >= offer.price, "Reward depleted");

            balances[msg.sender] -= fee;
            balances[miner] += fee;

            offer.rewardPool -= offer.price;
            balances[address(this)] -= offer.price;
            balances[msg.sender] += offer.price;
        } else {
            uint256 totalCost = offer.price + fee;
            require(balances[msg.sender] >= totalCost, "Insufficient balance");

            balances[msg.sender] -= totalCost;
            balances[offer.creator] += offer.price;
            balances[miner] += fee;
            ledgerFrom = msg.sender;
            ledgerTo = offer.creator;
        }

        uint256 timestampValue = block.timestamp;
        string memory storedAnswer = offer.requiresAnswer ? answer : "";

        contractPurchasers[contractId][msg.sender] = true;

        contractResponses[contractId].push(
            ContractResponse({ responder: msg.sender, answer: storedAnswer, timestamp: timestampValue })
        );

        offer.uses += 1;
        if (offer.maxUses > 0 && offer.uses >= offer.maxUses) {
            offer.active = false;
            if (offer.requiresAnswer) {
                _refundReward(offer);
            }
            emit ContractOfferClosed(contractId, msg.sender);
        }

        _recordContractLedgerEntry(ledgerFrom, ledgerTo, ledgerAmount, fee, ledgerPriority);

        string memory emittedAnswer = offer.requiresAnswer ? storedAnswer : "";
        emit ContractOfferPurchased(contractId, msg.sender, offer.price, emittedAnswer);
    }

    function closeContractOffer(uint256 contractId) external {
        uint256 index = _resolveContractIndex(contractId);
        ContractOffer storage offer = contractOffers[index];
        require(offer.active, "Contract inactive");
        require(msg.sender == offer.creator || msg.sender == miner, "Not authorized");

        offer.active = false;
        _refundReward(offer);
        emit ContractOfferClosed(contractId, msg.sender);
    }

    function getContractOffers() external view returns (ContractOffer[] memory) {
        uint256 length = contractOffers.length;
        ContractOffer[] memory copy = new ContractOffer[](length);
        for (uint256 i = 0; i < length; i++) {
            ContractOffer storage offer = contractOffers[i];
            copy[i] = ContractOffer({
                id: offer.id,
                creator: offer.creator,
                title: offer.title,
                description: offer.description,
                price: offer.price,
                maxUses: offer.maxUses,
                uses: offer.uses,
                rewardPool: offer.rewardPool,
                active: offer.active,
                requiresAnswer: offer.requiresAnswer,
                lockedAnswer: ""
            });
        }
        return copy;
    }

    function getContractOffer(uint256 contractId) external view returns (ContractOffer memory) {
        uint256 index = _resolveContractIndex(contractId);
        ContractOffer storage offer = contractOffers[index];
        return ContractOffer({
            id: offer.id,
            creator: offer.creator,
            title: offer.title,
            description: offer.description,
            price: offer.price,
            maxUses: offer.maxUses,
            uses: offer.uses,
            rewardPool: offer.rewardPool,
            active: offer.active,
            requiresAnswer: offer.requiresAnswer,
            lockedAnswer: ""
        });
    }

    function getContractResponses(uint256 contractId) external view returns (ContractResponse[] memory) {
        _resolveContractIndex(contractId);
        ContractResponse[] storage stored = contractResponses[contractId];
        uint256 length = stored.length;
        ContractResponse[] memory copy = new ContractResponse[](length);
        for (uint256 i = 0; i < length; i++) {
            copy[i] = stored[i];
        }
        return copy;
    }

    function hasPurchasedContract(uint256 contractId, address account) external view returns (bool) {
        _resolveContractIndex(contractId);
        return contractPurchasers[contractId][account];
    }

    function getUnlockedAnswer(uint256 contractId) external view returns (string memory) {
        uint256 index = _resolveContractIndex(contractId);
        ContractOffer storage offer = contractOffers[index];
        require(!offer.requiresAnswer, "Bounty contract");
        if (
            msg.sender != offer.creator &&
            msg.sender != miner &&
            !contractPurchasers[contractId][msg.sender]
        ) {
            revert("Answer locked");
        }
        return offer.lockedAnswer;
    }

    function getContractOfferCount() external view returns (uint256) {
        return contractOffers.length;
    }

    function getMempool() external view returns (PendingTx[] memory) {
        return mempool;
    }

    function getAbortedTransactions() external view returns (AbortedTx[] memory) {
        return abortedHistory;
    }

    function getBlockCount() external view returns (uint256) {
        return blockHeaders.length;
    }

    function getBlockHeader(uint256 index) external view returns (BlockHeader memory) {
        require(index < blockHeaders.length, "Out of bounds");
        return blockHeaders[index];
    }

    function getBlockTransactions(uint256 index) external view returns (PendingTx[] memory) {
        require(index < blockHeaders.length, "Out of bounds");
        PendingTx[] storage stored = blockTransactions[index];
        PendingTx[] memory copy = new PendingTx[](stored.length);
        for (uint256 i = 0; i < stored.length; i++) {
            copy[i] = stored[i];
        }
        return copy;
    }

    function getLedger() external view returns (BlockHeader[] memory) {
        return blockHeaders;
    }

    function _removeMempoolEntry(uint256 index) internal {
        uint256 lastIndex = mempool.length - 1;
        for (uint256 i = index; i < lastIndex; i++) {
            mempool[i] = mempool[i + 1];
        }
        mempool.pop();
    }

    function _resolveContractIndex(uint256 contractId) internal view returns (uint256) {
        require(contractId > 0, "Invalid contract");
        uint256 index = contractId - 1;
        require(index < contractOffers.length, "Unknown contract");
        require(contractOffers[index].id == contractId, "Contract mismatch");
        return index;
    }

    function _refundReward(ContractOffer storage offer) internal {
        if (!offer.requiresAnswer) {
            return;
        }
        uint256 remaining = offer.rewardPool;
        if (remaining == 0) {
            return;
        }
        offer.rewardPool = 0;
        balances[address(this)] -= remaining;
        balances[offer.creator] += remaining;
    }

    function _insertMempool(PendingTx memory pending) internal returns (uint256 position) {
        mempool.push(pending);
        uint256 priorityValue = pending.gasFee + pending.priorityFee;
        position = mempool.length - 1;

        while (position > 0) {
            PendingTx memory previousTx = mempool[position - 1];
            uint256 previousPriority = previousTx.gasFee + previousTx.priorityFee;
            if (previousPriority >= priorityValue) {
                break;
            }
            mempool[position] = previousTx;
            position -= 1;
        }

        mempool[position] = pending;
    }

    function _recordContractLedgerEntry(
        address from,
        address to,
        uint256 amount,
        uint256 gasFee,
        uint256 priorityFee
    ) internal {
        require(from != address(0) && to != address(0), "Ledger endpoints required");

        uint256 txId = nextTxId;
        nextTxId += 1;

        PendingTx memory syntheticTx = PendingTx({
            id: txId,
            from: from,
            to: to,
            amount: amount,
            gasFee: gasFee,
            priorityFee: priorityFee,
            timestamp: block.timestamp,
            txHash: keccak256(abi.encodePacked("contract", txId, from, to, amount, gasFee, priorityFee, block.timestamp)),
            txType: TX_TYPE_CONTRACT
        });

        BlockHeader memory previous = blockHeaders[blockHeaders.length - 1];
        uint256 newBlockIndex = previous.index + 1;
        bytes32 blockHash = keccak256(abi.encodePacked(previous.blockHash, syntheticTx.txHash, block.timestamp));

        blockHeaders.push(
            BlockHeader({
                index: newBlockIndex,
                timestamp: block.timestamp,
                previousHash: previous.blockHash,
                blockHash: blockHash,
                txCount: 1
            })
        );

        PendingTx[] storage stored = blockTransactions[newBlockIndex];
        stored.push(syntheticTx);

        emit BlockMined(newBlockIndex, blockHash, 1, gasFee + priorityFee);
    }
}
