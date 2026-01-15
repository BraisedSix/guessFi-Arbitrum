import { useState } from 'react';
import { motion } from 'motion/react';
import { TrendingUp, DollarSign, Award, Trophy, Gift, Coins } from 'lucide-react';

interface StakeRecord {
  id: string;
  amount: number;
  weight: string;
  award: number;
  timestamp: string;
}

const mockStakes: StakeRecord[] = [
  { id: '1', amount: 100, weight: '10%', award: 2, timestamp: '2026-01-01' },
  { id: '2', amount: 250, weight: '25%', award: 5, timestamp: '2026-01-02' },
  { id: '3', amount: 500, weight: '50%', award: 10, timestamp: '2026-01-03' },
];

const leaderboardData = [
  { rank: 1, address: '0x1234...5678', staked: '1,250,000', rewards: '125,000', apy: '12.5%' },
  { rank: 2, address: '0xabcd...efgh', staked: '980,000', rewards: '98,000', apy: '12.5%' },
  { rank: 3, address: '0x9876...5432', staked: '750,000', rewards: '75,000', apy: '12.5%' },
  { rank: 4, address: '0xfedc...ba98', staked: '620,000', rewards: '62,000', apy: '12.5%' },
  { rank: 5, address: '0x4567...8901', staked: '500,000', rewards: '50,000', apy: '12.5%' },
  { rank: 6, address: '0x2468...1357', staked: '450,000', rewards: '45,000', apy: '12.5%' },
];

export default function Stake() {
  const [activeTab, setActiveTab] = useState<'stake' | 'leaderboard'>('stake');
  const [buyOrStake, setBuyOrStake] = useState<'buy' | 'stake'>('buy');
  const [stakeAmount, setStakeAmount] = useState('100');
  const [gueAmount, setGueAmount] = useState('200');

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <motion.div
        className="flex space-x-4 border-b border-white/10"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <button
          onClick={() => setActiveTab('stake')}
          className={`px-6 py-3 font-medium transition-all relative ${activeTab === 'stake' ? 'text-white' : 'text-gray-400 hover:text-white'
            }`}
        >
          Stake
          {activeTab === 'stake' && (
            <motion.div
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-600"
              layoutId="activeTab"
            />
          )}
        </button>
        <button
          onClick={() => setActiveTab('leaderboard')}
          className={`px-6 py-3 font-medium transition-all relative ${activeTab === 'leaderboard' ? 'text-white' : 'text-gray-400 hover:text-white'
            }`}
        >
          Leaderboard
          {activeTab === 'leaderboard' && (
            <motion.div
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-600"
              layoutId="activeTab"
            />
          )}
        </button>
      </motion.div>

      {activeTab === 'stake' && (
        <div className="space-y-6">
          {/* Stats cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <motion.div
              className="bg-gradient-to-br from-purple-600/20 to-pink-600/20 backdrop-blur-xl border border-white/10 rounded-xl p-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              whileHover={{ scale: 1.02 }}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-300 text-sm">Monthly APR</p>
                <TrendingUp className="w-5 h-5 text-purple-400" />
              </div>
              <p className="text-3xl font-bold text-white">1.77%</p>
            </motion.div>

            <motion.div
              className="bg-gradient-to-br from-blue-600/20 to-cyan-600/20 backdrop-blur-xl border border-white/10 rounded-xl p-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              whileHover={{ scale: 1.02 }}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-300 text-sm">Dividend Distributed</p>
                <DollarSign className="w-5 h-5 text-blue-400" />
              </div>
              <p className="text-3xl font-bold text-white">$385,632</p>
            </motion.div>

            <motion.div
              className="bg-gradient-to-br from-green-600/20 to-emerald-600/20 backdrop-blur-xl border border-white/10 rounded-xl p-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              whileHover={{ scale: 1.02 }}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-300 text-sm">Staked GUE</p>
                <Coins className="w-5 h-5 text-green-400" />
              </div>
              <p className="text-3xl font-bold text-white">$341,681</p>
            </motion.div>

            <motion.div
              className="bg-gradient-to-br from-yellow-600/20 to-orange-600/20 backdrop-blur-xl border border-white/10 rounded-xl p-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              whileHover={{ scale: 1.02 }}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-300 text-sm">Your Total Claimed</p>
                <Gift className="w-5 h-5 text-yellow-400" />
              </div>
              <p className="text-3xl font-bold text-white">$100</p>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Buy/Stake panel */}
            <motion.div
              className="lg:col-span-1 bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-6"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              {/* Buy/Stake tabs */}
              <div className="flex rounded-lg bg-white/5 p-1 mb-6">
                <button
                  onClick={() => setBuyOrStake('buy')}
                  className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${buyOrStake === 'buy'
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                      : 'text-gray-400 hover:text-white'
                    }`}
                >
                  Buy
                </button>
                <button
                  onClick={() => setBuyOrStake('stake')}
                  className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${buyOrStake === 'stake'
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                      : 'text-gray-400 hover:text-white'
                    }`}
                >
                  Stake
                </button>
              </div>

              <div className="space-y-4">
                {/* First input */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm text-gray-400">余额</label>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      value={stakeAmount}
                      onChange={(e) => setStakeAmount(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
                      <button className="px-3 py-1 text-xs rounded bg-white/10 hover:bg-white/20 text-gray-300">
                        max
                      </button>
                      <button className="px-3 py-1 text-xs rounded bg-white/10 hover:bg-white/20 text-gray-300">
                        下拉代币
                      </button>
                    </div>
                  </div>
                </div>

                {/* Second input */}
                <div className="space-y-2">
                  <input
                    type="number"
                    value={gueAmount}
                    onChange={(e) => setGueAmount(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <div className="text-right text-sm text-gray-400">GUE</div>
                </div>

                {/* Buy button */}
                <motion.button
                  className="w-full py-4 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold hover:from-purple-700 hover:to-pink-700 transition-all"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Buy GUE
                </motion.button>
              </div>
            </motion.div>

            {/* Active Stakes */}
            <motion.div
              className="lg:col-span-2 bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-6"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.35 }}
            >
              <h3 className="text-xl font-bold text-white mb-6">Active Stakes</h3>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">Amount</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">Weight</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">Award</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-gray-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mockStakes.map((stake, index) => (
                      <motion.tr
                        key={stake.id}
                        className="border-b border-white/5 hover:bg-white/5 transition-colors"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 + index * 0.05 }}
                      >
                        <td className="py-4 px-4 text-white">{stake.amount}</td>
                        <td className="py-4 px-4 text-white">{stake.weight}</td>
                        <td className="py-4 px-4 text-white">{stake.award}</td>
                        <td className="py-4 px-4">
                          <div className="flex items-center justify-end space-x-2">
                            <motion.button
                              className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium"
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                            >
                              Claim
                            </motion.button>
                            <motion.button
                              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium"
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                            >
                              UnStake
                            </motion.button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {mockStakes.length === 0 && (
                <div className="text-center py-12 text-gray-400">
                  <Award className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>暂无质押记录</p>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}

      {activeTab === 'leaderboard' && (
        <motion.div
          className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-bold text-white">Staking Leaderboard</h3>
            <Trophy className="w-8 h-8 text-yellow-400" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-4 px-4 text-sm font-medium text-gray-400">Rank</th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-gray-400">Address</th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-gray-400">Staked</th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-gray-400">Rewards</th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-gray-400">APY</th>
                </tr>
              </thead>
              <tbody>
                {leaderboardData.map((entry, index) => (
                  <motion.tr
                    key={entry.rank}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + index * 0.05 }}
                  >
                    <td className="py-4 px-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${entry.rank === 1 ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 text-white' :
                          entry.rank === 2 ? 'bg-gradient-to-br from-gray-300 to-gray-500 text-white' :
                            entry.rank === 3 ? 'bg-gradient-to-br from-orange-400 to-orange-600 text-white' :
                              'bg-white/10 text-gray-300'
                        }`}>
                        #{entry.rank}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-white font-medium">{entry.address}</td>
                    <td className="py-4 px-4 text-white">{entry.staked} GUE</td>
                    <td className="py-4 px-4 text-green-400 font-medium">{entry.rewards} GUE</td>
                    <td className="py-4 px-4 text-purple-400 font-medium">{entry.apy}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </div>
  );
}
