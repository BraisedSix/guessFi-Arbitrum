#![no_std]

use stylus_sdk::{
    alloy_primitives::{Address, U256, I256, B256},
    evm,
    msg,
    storage::{StorageBool, StorageMap, StorageU256, StorageI256, StorageAddress},
    prelude::*,
};

const PRECISION: u128 = 1_000_000_000_000_000_000u128;

#[derive(Storage)]
pub struct Guess {
    mint_time: StorageU256,
    open_time: StorageU256,
    close_time: StorageU256,
    answer_hash: StorageMap<u8, B256>,
    total_bet: StorageU256,
    participant_count: StorageU256,
    winner_count: StorageU256,
    reward_per_winner: StorageU256,
    pnl: StorageI256,
    fee: StorageU256,
    finalized: StorageBool,
}

#[storage]
pub struct GuessFi {
    token: StorageAddress,
    guess_nft: StorageAddress,

    odds: StorageU256,
    open_delay: StorageU256,
    answer_duration: StorageU256,
    fee_rate: StorageU256,
    guess_bet: StorageU256,

    total_staked: StorageU256,
    stake_reserve: StorageU256,
    acc_profit_per_share: StorageU256,

    global_pnl: StorageI256,
    total_fees: StorageU256,

    staked: StorageMap<Address, U256>,
    reward_debt: StorageMap<Address, U256>,

    guesses: StorageMap<U256, Guess>,

    participated: StorageMap<(U256, Address), bool>,
    answered: StorageMap<(U256, Address), bool>,
    is_winner: StorageMap<(U256, Address), bool>,
    claimed: StorageMap<(U256, Address), bool>,
}

#[external]
impl GuessFi {
    pub fn init(&mut self, token: Address, nft: Address) {
        self.token.set(token);
        self.guess_nft.set(nft);

        self.odds.set(U256::from(2));
        self.open_delay.set(U256::from(300));
        self.answer_duration.set(U256::from(300));
        self.fee_rate.set(U256::from(50));
        self.guess_bet.set(U256::from(10_000000000000000000u128));
    }

    pub fn stake(&mut self, amount: U256) {
        assert!(amount > U256::ZERO, "zero");

        evm::call(
            self.token.get(),
            abi_encode!("transferFrom(address,address,uint256)", msg::sender(), evm::address(), amount),
        ).unwrap();

        let prev = self.staked.get(msg::sender());
        let new_val = prev + amount;

        self.staked.insert(msg::sender(), new_val);

        let ts = self.total_staked.get() + amount;
        self.total_staked.set(ts);

        let sr = self.stake_reserve.get() + amount;
        self.stake_reserve.set(sr);

        let debt = new_val * self.acc_profit_per_share.get() / U256::from(PRECISION);
        self.reward_debt.insert(msg::sender(), debt);
    }

    pub fn participate(&mut self, token_id: U256) {
        let mut g = self.guesses.get(token_id);

        let now = U256::from(evm::block_timestamp());

        assert!(now >= g.mint_time.get() && now < g.open_time.get(), "time");

        let key = (token_id, msg::sender());
        assert!(!self.participated.get(key), "dup");

        self._collect_bet();

        self.participated.insert(key, true);

        g.participant_count.set(g.participant_count.get() + U256::ONE);
        g.total_bet.set(g.total_bet.get() + self.guess_bet.get());
    }

    pub fn answer(&mut self, token_id: U256, answer: Vec<u8>) {
        let mut g = self.guesses.get(token_id);
        let now = U256::from(evm::block_timestamp());

        assert!(now >= g.open_time.get() && now <= g.close_time.get(), "time");

        let key = (token_id, msg::sender());

        assert!(self.participated.get(key), "no join");
        assert!(!self.answered.get(key), "answered");

        self.answered.insert(key, true);

        let hash = evm::keccak256(&answer);

        if hash == g.answer_hash.get(0) {
            self.is_winner.insert(key, true);
            g.winner_count.set(g.winner_count.get() + U256::ONE);
        }
    }

    pub fn finalize_guess(&mut self, token_id: U256) {
        let mut g = self.guesses.get(token_id);

        assert!(!g.finalized.get(), "finalized");
        assert!(U256::from(evm::block_timestamp()) > g.close_time.get(), "not closed");

        g.finalized.set(true);

        let fee = g.total_bet.get() * self.fee_rate.get() / U256::from(1000);
        g.fee.set(fee);

        self.total_fees.set(self.total_fees.get() + fee);

        let net = g.total_bet.get() - fee;
        let payout = g.winner_count.get() * self.guess_bet.get() * self.odds.get();

        if payout <= net {
            let profit = net - payout;
            g.pnl.set(I256::from_raw(profit));
            self._distribute_profit(profit);
        } else {
            let loss = payout - net;
            g.pnl.set(-I256::from_raw(loss));
            self._absorb_loss(loss);
        }
    }

    pub fn claim(&mut self, token_id: U256) {
        let g = self.guesses.get(token_id);

        let key = (token_id, msg::sender());

        assert!(g.finalized.get(), "not finalized");
        assert!(self.is_winner.get(key), "not winner");
        assert!(!self.claimed.get(key), "claimed");

        self.claimed.insert(key, true);

        evm::call(
            self.token.get(),
            abi_encode!("transfer(address,uint256)", msg::sender(), g.reward_per_winner.get()),
        ).unwrap();
    }
}

impl GuessFi {
    fn _collect_bet(&self) {
        let amount = self.guess_bet.get();

        evm::call(
            self.token.get(),
            abi_encode!("transferFrom(address,address,uint256)", msg::sender(), evm::address(), amount),
        ).unwrap();
    }

    fn _distribute_profit(&mut self, amount: U256) {
        if self.total_staked.get() == U256::ZERO {
            return;
        }

        let add = amount * U256::from(PRECISION) / self.total_staked.get();
        self.acc_profit_per_share.set(self.acc_profit_per_share.get() + add);
    }

    fn _absorb_loss(&mut self, amount: U256) {
        assert!(self.stake_reserve.get() >= amount, "insolvent");
        self.stake_reserve.set(self.stake_reserve.get() - amount);
    }
}
