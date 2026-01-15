import { useState } from 'react';
import { motion } from 'motion/react';
import { Trophy, Target, Award, TrendingUp, CheckCircle, XCircle, Clock } from 'lucide-react';

interface GameRecord {
  id: string;
  answer: string;
  bet: number;
  you: string;
  win: number;
  status: 'won' | 'lost' | 'pending';
  timestamp: string;
}

const mockGames: GameRecord[] = [
  { id: '#12345', answer: 'ABCD', bet: 100, you: 'ABCD', win: 200, status: 'won', timestamp: '2026-01-03 14:30' },
  { id: '#12344', answer: 'BCDA', bet: 150, you: 'ABCD', win: 0, status: 'lost', timestamp: '2026-01-03 13:15' },
  { id: '#12343', answer: 'CADB', bet: 200, you: 'CADB', win: 400, status: 'won', timestamp: '2026-01-03 12:00' },
  { id: '#12342', answer: 'DABC', bet: 120, you: 'DABC', win: 240, status: 'won', timestamp: '2026-01-03 10:45' },
  { id: '#12341', answer: 'ABDC', bet: 180, you: 'ABCD', win: 0, status: 'lost', timestamp: '2026-01-03 09:30' },
  { id: '#12340', answer: '----', bet: 100, you: 'ABCD', win: 0, status: 'pending', timestamp: '2026-01-03 08:00' },
];

export default function Portfolio() {
  const [activeTab, setActiveTab] = useState<'games' | 'wins' | 'claimed'>('games');

  const totalGames = mockGames.length;
  const wonGames = mockGames.filter(g => g.status === 'won').length;
  const totalWinnings = mockGames.reduce((sum, g) => sum + g.win, 0);
  const winRate = totalGames > 0 ? ((wonGames / totalGames) * 100).toFixed(1) : '0';

  const filteredGames = mockGames.filter(game => {
    if (activeTab === 'wins') return game.status === 'won';
    if (activeTab === 'claimed') return game.status === 'won' && game.win > 0;
    return true;
  });

  const getStatusIcon = (status: GameRecord['status']) => {
    switch (status) {
      case 'won': return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'lost': return <XCircle className="w-5 h-5 text-red-400" />;
      case 'pending': return <Clock className="w-5 h-5 text-yellow-400" />;
    }
  };

  const getStatusText = (status: GameRecord['status']) => {
    switch (status) {
      case 'won': return '胜利';
      case 'lost': return '失败';
      case 'pending': return '进行中';
    }
  };

  const getStatusColor = (status: GameRecord['status']) => {
    switch (status) {
      case 'won': return 'bg-green-500/20 text-green-300 border-green-500/50';
      case 'lost': return 'bg-red-500/20 text-red-300 border-red-500/50';
      case 'pending': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/50';
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          className="bg-gradient-to-br from-purple-600/20 to-pink-600/20 backdrop-blur-xl border border-white/10 rounded-xl p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          whileHover={{ scale: 1.02, boxShadow: '0 20px 40px rgba(168, 85, 247, 0.3)' }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-lg bg-purple-500/20">
              <Target className="w-8 h-8 text-purple-400" />
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-400">Win rate</p>
              <p className="text-4xl font-bold text-white">{winRate}%</p>
            </div>
          </div>
          <div className="flex items-center space-x-2 text-green-400 text-sm">
            <TrendingUp className="w-4 h-4" />
            <span>+5.2% from last week</span>
          </div>
        </motion.div>

        <motion.div
          className="bg-gradient-to-br from-blue-600/20 to-cyan-600/20 backdrop-blur-xl border border-white/10 rounded-xl p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          whileHover={{ scale: 1.02, boxShadow: '0 20px 40px rgba(59, 130, 246, 0.3)' }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-lg bg-blue-500/20">
              <Trophy className="w-8 h-8 text-blue-400" />
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-400">Games</p>
              <p className="text-4xl font-bold text-white">{totalGames}</p>
            </div>
          </div>
          <p className="text-sm text-gray-400">{wonGames} 胜 / {totalGames - wonGames - mockGames.filter(g => g.status === 'pending').length} 负</p>
        </motion.div>

        <motion.div
          className="bg-gradient-to-br from-green-600/20 to-emerald-600/20 backdrop-blur-xl border border-white/10 rounded-xl p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          whileHover={{ scale: 1.02, boxShadow: '0 20px 40px rgba(34, 197, 94, 0.3)' }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-lg bg-green-500/20">
              <Award className="w-8 h-8 text-green-400" />
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-400">Awards</p>
              <p className="text-4xl font-bold text-white">{totalWinnings}</p>
            </div>
          </div>
          <p className="text-sm text-gray-400">GUE tokens earned</p>
        </motion.div>
      </div>

      {/* Game records */}
      <motion.div
        className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        {/* Tabs */}
        <div className="flex border-b border-white/10 bg-white/5">
          <button
            onClick={() => setActiveTab('games')}
            className={`flex-1 px-6 py-4 font-medium transition-all relative ${activeTab === 'games' ? 'text-white' : 'text-gray-400 hover:text-white'
              }`}
          >
            games
            {activeTab === 'games' && (
              <motion.div
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-600"
                layoutId="portfolioTab"
              />
            )}
          </button>
          <button
            onClick={() => setActiveTab('wins')}
            className={`flex-1 px-6 py-4 font-medium transition-all relative ${activeTab === 'wins' ? 'text-white' : 'text-gray-400 hover:text-white'
              }`}
          >
            wins
            {activeTab === 'wins' && (
              <motion.div
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-600"
                layoutId="portfolioTab"
              />
            )}
          </button>
          <button
            onClick={() => setActiveTab('claimed')}
            className={`flex-1 px-6 py-4 font-medium transition-all relative ${activeTab === 'claimed' ? 'text-white' : 'text-gray-400 hover:text-white'
              }`}
          >
            claimed
            {activeTab === 'claimed' && (
              <motion.div
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-600"
                layoutId="portfolioTab"
              />
            )}
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-white/5 border-b border-white/10">
                <th className="text-left py-4 px-6 text-sm font-medium text-gray-400">ID</th>
                <th className="text-left py-4 px-6 text-sm font-medium text-gray-400">Answer</th>
                <th className="text-left py-4 px-6 text-sm font-medium text-gray-400">Bet</th>
                <th className="text-left py-4 px-6 text-sm font-medium text-gray-400">You</th>
                <th className="text-left py-4 px-6 text-sm font-medium text-gray-400">Win</th>
                <th className="text-left py-4 px-6 text-sm font-medium text-gray-400">Status</th>
                <th className="text-left py-4 px-6 text-sm font-medium text-gray-400">Time</th>
              </tr>
            </thead>
            <tbody>
              {filteredGames.map((game, index) => (
                <motion.tr
                  key={game.id}
                  className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 + index * 0.05 }}
                  whileHover={{ backgroundColor: 'rgba(255, 255, 255, 0.08)' }}
                >
                  <td className="py-4 px-6 text-gray-300 font-mono text-sm">{game.id}</td>
                  <td className="py-4 px-6">
                    <span className="px-3 py-1 rounded-lg bg-purple-500/20 text-purple-300 font-mono font-medium">
                      {game.answer}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-white font-medium">{game.bet} GUE</td>
                  <td className="py-4 px-6">
                    <span className={`px-3 py-1 rounded-lg font-mono font-medium ${game.you === game.answer
                        ? 'bg-green-500/20 text-green-300'
                        : 'bg-gray-500/20 text-gray-300'
                      }`}>
                      {game.you}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`font-bold ${game.win > 0 ? 'text-green-400' : 'text-gray-400'}`}>
                      {game.win > 0 ? `+${game.win}` : game.win} GUE
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(game.status)}
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(game.status)}`}>
                        {getStatusText(game.status)}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-gray-400 text-sm">{game.timestamp}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>

          {filteredGames.length === 0 && (
            <div className="text-center py-16">
              <Trophy className="w-16 h-16 mx-auto mb-4 text-gray-600" />
              <p className="text-gray-400 text-lg">暂无记录</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Additional stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-lg p-4"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          whileHover={{ scale: 1.02 }}
        >
          <p className="text-gray-400 text-sm mb-1">Total Bet</p>
          <p className="text-2xl font-bold text-white">
            {mockGames.reduce((sum, g) => sum + g.bet, 0)} GUE
          </p>
        </motion.div>

        <motion.div
          className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-lg p-4"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.55 }}
          whileHover={{ scale: 1.02 }}
        >
          <p className="text-gray-400 text-sm mb-1">Avg Bet</p>
          <p className="text-2xl font-bold text-white">
            {totalGames > 0 ? Math.round(mockGames.reduce((sum, g) => sum + g.bet, 0) / totalGames) : 0} GUE
          </p>
        </motion.div>

        <motion.div
          className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-lg p-4"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6 }}
          whileHover={{ scale: 1.02 }}
        >
          <p className="text-gray-400 text-sm mb-1">Biggest Win</p>
          <p className="text-2xl font-bold text-green-400">
            +{Math.max(...mockGames.map(g => g.win))} GUE
          </p>
        </motion.div>

        <motion.div
          className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-lg p-4"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.65 }}
          whileHover={{ scale: 1.02 }}
        >
          <p className="text-gray-400 text-sm mb-1">Net Profit</p>
          <p className={`text-2xl font-bold ${totalWinnings - mockGames.reduce((sum, g) => sum + g.bet, 0) > 0
              ? 'text-green-400'
              : 'text-red-400'
            }`}>
            {totalWinnings - mockGames.reduce((sum, g) => sum + g.bet, 0) > 0 ? '+' : ''}
            {totalWinnings - mockGames.reduce((sum, g) => sum + g.bet, 0)} GUE
          </p>
        </motion.div>
      </div>
    </div>
  );
}
