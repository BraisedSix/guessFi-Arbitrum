import { motion } from 'motion/react';
import { TrendingUp, Users, DollarSign, Activity, Award, Target, Zap, Trophy } from 'lucide-react';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const statsData = [
  { name: 'Mon', value: 4000, users: 2400 },
  { name: 'Tue', value: 3000, users: 1398 },
  { name: 'Wed', value: 2000, users: 9800 },
  { name: 'Thu', value: 2780, users: 3908 },
  { name: 'Fri', value: 1890, users: 4800 },
  { name: 'Sat', value: 2390, users: 3800 },
  { name: 'Sun', value: 3490, users: 4300 },
];

const pieData = [
  { name: '答题中', value: 35, color: '#10b981' },
  { name: '已关闭', value: 25, color: '#6366f1' },
  { name: '已结算', value: 40, color: '#8b5cf6' },
];

const topPerformers = [
  { rank: 1, address: '0x1234...5678', wins: 145, earnings: '12,500' },
  { rank: 2, address: '0xabcd...efgh', wins: 132, earnings: '11,200' },
  { rank: 3, address: '0x9876...5432', wins: 121, earnings: '10,800' },
  { rank: 4, address: '0xfedc...ba98', wins: 98, earnings: '8,900' },
  { rank: 5, address: '0x4567...8901', wins: 87, earnings: '7,600' },
];

export default function Dashboard() {
  return (
    <div className="space-y-6">
      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={<DollarSign className="w-6 h-6" />}
          title="总奖池"
          value="$1,245,678"
          change="+12.5%"
          trend="up"
          delay={0}
        />
        <StatCard
          icon={<Users className="w-6 h-6" />}
          title="总用户"
          value="45,678"
          change="+8.2%"
          trend="up"
          delay={0.1}
        />
        <StatCard
          icon={<Activity className="w-6 h-6" />}
          title="活跃答题卡"
          value="234"
          change="-3.1%"
          trend="down"
          delay={0.2}
        />
        <StatCard
          icon={<Trophy className="w-6 h-6" />}
          title="总游戏数"
          value="12,456"
          change="+15.8%"
          trend="up"
          delay={0.3}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue chart */}
        <motion.div
          className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">收益趋势</h3>
            <div className="flex items-center space-x-2 text-green-400">
              <TrendingUp className="w-4 h-4" />
              <span className="text-sm">+12.5%</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={statsData}>
              <defs>
                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis dataKey="name" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(0, 0, 0, 0.8)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  color: '#fff'
                }}
              />
              <Area type="monotone" dataKey="value" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorValue)" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* User activity chart */}
        <motion.div
          className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">用户活跃度</h3>
            <div className="flex items-center space-x-2 text-blue-400">
              <Activity className="w-4 h-4" />
              <span className="text-sm">实时</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={statsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis dataKey="name" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(0, 0, 0, 0.8)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  color: '#fff'
                }}
              />
              <Bar dataKey="users" fill="#6366f1" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Status distribution */}
        <motion.div
          className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <h3 className="text-xl font-bold text-white mb-6">答题卡状态分布</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(0, 0, 0, 0.8)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  color: '#fff'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 space-y-2">
            {pieData.map((item, index) => (
              <div key={index} className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-gray-300">{item.name}</span>
                </div>
                <span className="text-white font-medium">{item.value}%</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Top performers */}
        <motion.div
          className="lg:col-span-2 bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Top 玩家排行榜</h3>
            <Award className="w-6 h-6 text-yellow-400" />
          </div>
          <div className="space-y-3">
            {topPerformers.map((player, index) => (
              <motion.div
                key={player.rank}
                className="flex items-center justify-between p-4 rounded-lg bg-white/5 hover:bg-white/10 transition-all"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.8 + index * 0.05 }}
                whileHover={{ x: 5 }}
              >
                <div className="flex items-center space-x-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${player.rank === 1 ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 text-white' :
                      player.rank === 2 ? 'bg-gradient-to-br from-gray-300 to-gray-500 text-white' :
                        player.rank === 3 ? 'bg-gradient-to-br from-orange-400 to-orange-600 text-white' :
                          'bg-white/10 text-gray-300'
                    }`}>
                    #{player.rank}
                  </div>
                  <div>
                    <p className="text-white font-medium">{player.address}</p>
                    <p className="text-sm text-gray-400">{player.wins} 次胜利</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-green-400 font-bold">${player.earnings}</p>
                  <p className="text-xs text-gray-400">GUE</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Additional stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          className="bg-gradient-to-br from-purple-600/20 to-pink-600/20 backdrop-blur-xl border border-white/10 rounded-xl p-6"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.9 }}
          whileHover={{ scale: 1.02 }}
        >
          <div className="flex items-center space-x-4">
            <div className="p-3 rounded-lg bg-purple-500/20">
              <Target className="w-8 h-8 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">平均胜率</p>
              <p className="text-2xl font-bold text-white">48.5%</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="bg-gradient-to-br from-blue-600/20 to-cyan-600/20 backdrop-blur-xl border border-white/10 rounded-xl p-6"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.0 }}
          whileHover={{ scale: 1.02 }}
        >
          <div className="flex items-center space-x-4">
            <div className="p-3 rounded-lg bg-blue-500/20">
              <Zap className="w-8 h-8 text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">今日交易量</p>
              <p className="text-2xl font-bold text-white">$89,234</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="bg-gradient-to-br from-green-600/20 to-emerald-600/20 backdrop-blur-xl border border-white/10 rounded-xl p-6"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.1 }}
          whileHover={{ scale: 1.02 }}
        >
          <div className="flex items-center space-x-4">
            <div className="p-3 rounded-lg bg-green-500/20">
              <Award className="w-8 h-8 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">今日奖励发放</p>
              <p className="text-2xl font-bold text-white">$45,678</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

interface StatCardProps {
  icon: React.ReactNode;
  title: string;
  value: string;
  change: string;
  trend: 'up' | 'down';
  delay: number;
}

function StatCard({ icon, title, value, change, trend, delay }: StatCardProps) {
  return (
    <motion.div
      className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-6 hover:border-purple-500/50 transition-all"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      whileHover={{ y: -5, boxShadow: '0 20px 40px rgba(168, 85, 247, 0.2)' }}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-gray-400 text-sm mb-2">{title}</p>
          <p className="text-3xl font-bold text-white mb-2">{value}</p>
          <div className={`flex items-center space-x-1 text-sm ${trend === 'up' ? 'text-green-400' : 'text-red-400'
            }`}>
            <TrendingUp className={`w-4 h-4 ${trend === 'down' ? 'rotate-180' : ''}`} />
            <span>{change}</span>
          </div>
        </div>
        <div className="p-3 rounded-lg bg-gradient-to-br from-purple-600/20 to-pink-600/20">
          {icon}
        </div>
      </div>
    </motion.div>
  );
}
