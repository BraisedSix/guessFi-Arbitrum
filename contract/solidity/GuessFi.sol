// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./GuessNFT.sol";

/**
 * @title GuessFi
 * @notice 固定赔率 Guess 游戏 + Stake 承担输赢的核心合约
 * @dev
 *  - 玩家参与答题，固定赔率（odds）
 *  - 平台收取手续费
 *  - Stake 池承担整体输赢（不是包赢）
 *  - 所有状态可审计、可对账
 *  - MVP 阶段所有关键参数均支持可调
 */
contract GuessFi is ReentrancyGuard, Ownable {
    using SafeERC20 for IERC20;

    /*//////////////////////////////////////////////////////////////
                            常量 & 参数
    //////////////////////////////////////////////////////////////*/

    uint256 public constant PRECISION = 1e18; // 精度，用于收益累计

    // === MVP 可调参数 ===
    uint256 public odds = 2; // 固定赔率倍数
    uint256 public openDelay = 5 minutes; // Mint 后多久开卡
    uint256 public answerDuration = 5 minutes; // 答题持续时间
    uint256 public feeRate = 50; // 平台手续费率：5% = 50 / 1000
    uint256 public guessBet = 10 ether; // 每次答题固定下注金额

    IERC20 public immutable token; // 游戏使用的 ERC20
    GuessNFT public immutable guessNFT;

    /*//////////////////////////////////////////////////////////////
                            Stake 全局状态
    //////////////////////////////////////////////////////////////*/

    uint256 public totalStaked; // Stake 总份额（逻辑量）
    uint256 public stakeReserve; // Stake 池实际可用资产
    uint256 public accProfitPerShare; // 累计到每一份 stake 的盈亏（放大 PRECISION）

    mapping(address => uint256) public staked; // 用户 stake 份额
    mapping(address => uint256) public rewardDebt; // 用户已结算的收益基准

    int256 public globalPnL; // 全局累计盈亏
    uint256 public totalFees; // 平台累计手续费

    /*//////////////////////////////////////////////////////////////
                            Guess 生命周期状态
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice 单个答题卡的完整生命周期状态
     */
    struct Guess {
        uint256 mintTime; // NFT mint 时间
        uint256 openTime; // 开卡时间（进入答题阶段）
        uint256 closeTime; // 关闭时间（答题截止）
        bytes32 answerHash; // 正确答案 hash
        uint256 totalBet; // 本轮总下注
        uint256 participantCount; // 参与报名人数
        uint256 winnerCount; // 胜者数量
        uint256 rewardPerWinner; // 每个胜者可领取的奖励
        int256 pnl; // 本轮盈亏
        uint256 fee; // 平台手续费
        bool finalized; // 是否已结算
    }

    mapping(uint256 => Guess) public guesses;

    // 是否已报名参与
    mapping(uint256 => mapping(address => bool)) public participated;

    // 是否已经答过题
    mapping(uint256 => mapping(address => bool)) public answered;

    // 私有映射，防止答题期间提前泄露结果
    mapping(uint256 => mapping(address => bool)) private isWinner;
    mapping(uint256 => mapping(address => bool)) public claimed;

    /*//////////////////////////////////////////////////////////////
                                Events
    //////////////////////////////////////////////////////////////*/

    event GuessCreated(
        uint256 indexed tokenId,
        address indexed creator,
        uint256 openTime,
        uint256 closeTime
    );
    event GuessAnswered(
        uint256 indexed tokenId,
        address indexed player,
        bytes answerData
    );
    event GuessFinalized(
        uint256 indexed tokenId,
        uint256 totalBet,
        uint256 totalPayout,
        uint256 fee,
        int256 pnl
    );
    event GuessRewardClaimed(
        uint256 indexed tokenId,
        address indexed player,
        uint256 amount
    );

    event GuessParticipated(
        uint256 indexed tokenId,
        address indexed user,
        uint256 amount
    );

    event Staked(address indexed user, uint256 amount, uint256 totalStaked);
    event Unstaked(
        address indexed user,
        uint256 amount,
        uint256 remainingStake
    );
    event StakeProfitClaimed(address indexed user, uint256 amount);

    event StakeProfitDistributed(uint256 amount, uint256 accProfitPerShare);
    event StakeLossAbsorbed(uint256 amount, uint256 stakeReserve);
    event PlatformFeeCollected(uint256 amount, uint256 totalFees);

    event ConfigUpdated(string key, uint256 value);

    /*//////////////////////////////////////////////////////////////
                                构造器
    //////////////////////////////////////////////////////////////*/

    constructor(address _token, address _guessNFT) Ownable(msg.sender) {
        require(_token != address(0), "token zero");
        require(_guessNFT != address(0), "nft zero");

        token = IERC20(_token);
        guessNFT = GuessNFT(_guessNFT);
    }

    /*//////////////////////////////////////////////////////////////
                            Guess 流程
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice 创建一个新的答题卡（NFT）
     * @param metadata NFT 元数据
     * @param answerHash 正确答案的 hash
     */
    function createGuessNFT(
        string calldata metadata,
        bytes32 answerHash
    ) external {
        uint256 tokenId = guessNFT.guessMint(msg.sender, metadata);

        uint256 nowTime = block.timestamp;

        guesses[tokenId] = Guess({
            mintTime: nowTime,
            // 这里openDelay 也是mint 间隔时间，所以要x2
            openTime: nowTime + openDelay * 2,
            closeTime: nowTime + openDelay + answerDuration,
            answerHash: answerHash,
            totalBet: 0,
            participantCount: 0,
            winnerCount: 0,
            rewardPerWinner: 0,
            pnl: 0,
            fee: 0,
            finalized: false
        });

        emit GuessCreated(
            tokenId,
            msg.sender,
            nowTime + openDelay,
            nowTime + openDelay + answerDuration
        );
    }

    /**
     * @notice 报名参与竞猜（开卡前）
     * @dev 报名即付款，锁定参与资格
     */
    function participate(uint256 tokenId) external nonReentrant {
        Guess storage g = guesses[tokenId];
        uint256 nowTime = block.timestamp;

        // 只能在 mintTime ~ openTime 之间报名
        require(
            nowTime >= g.mintTime && nowTime < g.openTime,
            "not in participate time"
        );

        // 防止重复报名
        require(!participated[tokenId][msg.sender], "already participated");

        // 扣款
        _collectBet(guessBet);

        // 记录状态
        participated[tokenId][msg.sender] = true;
        g.participantCount++;
        g.totalBet += guessBet;

        emit GuessParticipated(tokenId, msg.sender, guessBet);
    }

    /**
     * @notice 在答题阶段提交答案
     * @dev 只有已报名者才允许答题
     */
    function answer(
        uint256 tokenId,
        bytes calldata answerData
    ) external nonReentrant {
        Guess storage g = guesses[tokenId];
        uint256 nowTime = block.timestamp;

        // 必须在答题时间窗口
        require(
            nowTime >= g.openTime && nowTime <= g.closeTime,
            "not in answer window"
        );

        // 必须先报名
        require(participated[tokenId][msg.sender], "not participated");

        // 每人只能答一次
        require(!answered[tokenId][msg.sender], "already answered");

        answered[tokenId][msg.sender] = true;

        // 判断是否答对
        if (keccak256(answerData) == g.answerHash) {
            isWinner[tokenId][msg.sender] = true;
            g.winnerCount++;
        }

        emit GuessAnswered(tokenId, msg.sender, answerData);
    }

    /**
     * @notice 结算答题卡输赢
     * @dev
     *  - 可由任何人调用
     *  - 只能结算一次
     *  - 计算手续费、Stake 盈亏
     */
    function finalizeGuess(uint256 tokenId) external nonReentrant {
        Guess storage g = guesses[tokenId];

        require(!g.finalized, "finalized");
        require(block.timestamp > g.closeTime, "not closed");

        g.finalized = true;

        g.fee = (g.totalBet * feeRate) / 1000;
        totalFees += g.fee;

        uint256 netBet = g.totalBet - g.fee;
        uint256 payout = g.winnerCount * guessBet * odds;

        // 判断本轮是盈利还是亏损
        if (payout <= netBet) {
            uint256 profit = netBet - payout;
            g.pnl = int256(profit);
            _distributeProfit(profit);
        } else {
            uint256 loss = payout - netBet;
            g.pnl = -int256(loss);
            _absorbLoss(loss);
        }

        globalPnL += g.pnl;

        if (g.winnerCount > 0) {
            g.rewardPerWinner = guessBet * odds;
        }

        emit PlatformFeeCollected(g.fee, totalFees);
        emit GuessFinalized(tokenId, g.totalBet, payout, g.fee, g.pnl);
    }

    /**
     * @notice 胜者领取奖励
     * @param tokenId 答题卡 ID
     */
    function claim(uint256 tokenId) external nonReentrant {
        Guess storage g = guesses[tokenId];

        require(g.finalized, "not finalized");
        require(isWinner[tokenId][msg.sender], "not winner");
        require(!claimed[tokenId][msg.sender], "claimed");

        claimed[tokenId][msg.sender] = true;
        token.safeTransfer(msg.sender, g.rewardPerWinner);

        emit GuessRewardClaimed(tokenId, msg.sender, g.rewardPerWinner);
    }

    /*//////////////////////////////////////////////////////////////
                        查询接口（受控）
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice 查询某用户是否为胜者（仅关闭后）
     */
    function checkIsWinner(
        uint256 tokenId,
        address user
    ) external view returns (bool) {
        Guess storage g = guesses[tokenId];
        require(block.timestamp > g.closeTime, "guess not closed");
        return isWinner[tokenId][user];
    }

    /**
     * @notice 查询正确答案 hash（仅关闭后）
     */
    function getAnswer(uint256 tokenId) external view returns (bytes32) {
        Guess storage g = guesses[tokenId];
        require(block.timestamp > g.closeTime, "guess not closed");
        return g.answerHash;
    }

    /*//////////////////////////////////////////////////////////////
                            Stake 逻辑
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice 质押代币进入 Stake 池
     * @param amount 质押数量
     */
    function stake(uint256 amount) external nonReentrant {
        require(amount > 0, "zero amount");

        token.safeTransferFrom(msg.sender, address(this), amount);

        staked[msg.sender] += amount;
        totalStaked += amount;
        stakeReserve += amount;

        // 设置当前收益基准
        rewardDebt[msg.sender] =
            (staked[msg.sender] * accProfitPerShare) /
            PRECISION;

        emit Staked(msg.sender, amount, totalStaked);
    }

    /**
     * @notice 全部撤出 stake（按当前池子比例）
     */
    function unstakeAll() external nonReentrant {
        uint256 userStake = staked[msg.sender];
        require(userStake > 0, "no stake");

        _claimStakeProfit(msg.sender);

        uint256 userAmount = (userStake * stakeReserve) / totalStaked;

        stakeReserve -= userAmount;
        totalStaked -= userStake;

        staked[msg.sender] = 0;
        rewardDebt[msg.sender] = 0;

        token.safeTransfer(msg.sender, userAmount);

        emit Unstaked(msg.sender, userAmount, 0);
    }

    /**
     * @notice 手动领取 Stake 收益
     */
    function claimStakeProfit() external nonReentrant {
        _claimStakeProfit(msg.sender);
    }

    /*//////////////////////////////////////////////////////////////
                            内部账本
    //////////////////////////////////////////////////////////////*/

    /**
     * @dev 分配盈利到 Stake（增加 accProfitPerShare）
     */
    function _distributeProfit(uint256 amount) internal {
        if (totalStaked == 0) return;

        accProfitPerShare += (amount * PRECISION) / totalStaked;

        emit StakeProfitDistributed(amount, accProfitPerShare);
    }

    /**
     * @dev Stake 池吸收亏损
     */
    function _absorbLoss(uint256 amount) internal {
        require(stakeReserve >= amount, "insolvent");

        stakeReserve -= amount;

        emit StakeLossAbsorbed(amount, stakeReserve);
    }

    /**
     * @dev 结算用户未领取的 Stake 收益
     */
    function _claimStakeProfit(address user) internal {
        uint256 accumulated = (staked[user] * accProfitPerShare) / PRECISION;
        uint256 pending = accumulated - rewardDebt[user];

        if (pending > 0) {
            token.safeTransfer(user, pending);
        }

        rewardDebt[user] = accumulated;

        emit StakeProfitClaimed(user, pending);
    }

    /*//////////////////////////////////////////////////////////////
                        参数配置（MVP 可调）
    //////////////////////////////////////////////////////////////*/

    /// @notice 设置赔率倍数
    /// @param _odds 赔率倍数，必须大于等于 1
    function setOdds(uint256 _odds) external onlyOwner {
        require(_odds >= 1, "invalid odds");
        odds = _odds;
        emit ConfigUpdated("odds", _odds);
    }

    /**
     * @notice 设置开卡延迟时间（单位：分钟）
     * @param minutes_ 延迟分钟数，例如 5 表示 5 分钟
     */
    function setOpenDelayMinutes(uint256 minutes_) external onlyOwner {
        require(minutes_ >= 1, "too short");
        openDelay = minutes_ * 1 minutes;
        emit ConfigUpdated("openDelay", openDelay);
    }

    /**
     * @notice 设置答题持续时间（单位：分钟）
     * @param minutes_ 持续分钟数，例如 5 表示 5 分钟
     */
    function setAnswerDurationMinutes(uint256 minutes_) external onlyOwner {
        require(minutes_ >= 1, "too short");
        answerDuration = minutes_ * 1 minutes;
        emit ConfigUpdated("answerDuration", answerDuration);
    }

    /// @notice 设置手续费比例（单位：基点，200 = 2%）
    /// @param _feeRate 新的手续费比例，最大不超过 200
    function setFeeRate(uint256 _feeRate) external onlyOwner {
        require(_feeRate <= 200, "fee too high");
        feeRate = _feeRate;
        emit ConfigUpdated("feeRate", _feeRate);
    }

    /// @notice 设置单次竞猜下注金额
    /// @param _bet 下注金额，必须大于 0
    function setGuessBet(uint256 _bet) external onlyOwner {
        require(_bet > 0, "zero");
        guessBet = _bet;
        emit ConfigUpdated("guessBet", _bet);
    }

    /*//////////////////////////////////////////////////////////////
                        公共方法
    //////////////////////////////////////////////////////////////*/

    /**
     * @dev 内部统一下注扣款逻辑
     *      显式校验授权与余额
     */
    function _collectBet(uint256 amount) internal {
        require(amount > 0, "zero amount");
        require(
            token.allowance(msg.sender, address(this)) >= amount,
            "insufficient allowance"
        );
        require(token.balanceOf(msg.sender) >= amount, "insufficient balance");
        token.safeTransferFrom(msg.sender, address(this), amount);
    }
}
