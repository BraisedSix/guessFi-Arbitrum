import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Search, Image as ImageIcon, Hash, Users, TrendingUp } from 'lucide-react';
import { fetchIPFSMetadata } from '../../utils/ipfs'
import { ethers } from 'ethers'
import {
  CREATOR_ADDRESS
} from '../../contracts'

interface CardListProps {
  contract: ethers.Contract | null
  address: string | null
  tokenContract: ethers.Contract | null
  nftContract: ethers.Contract | null
  provider: ethers.BrowserProvider | null
  nextCardCountdown: number
  minterContract: ethers.Contract
  dataVersion: number
  onInitialLoadDone: () => void
}

interface NFT {
  tokenId: string
  mintTime: Number
  openTime: Number
  closeTime: Number
  totalBet: Number
  totalAnswers: Number
  winnerCount: Number
  rewardPerWinner: any
  finalized: boolean
  data: any
  remainingOpenTime: number
  remainingAnswerTime: number
  status: string
  participated: boolean
  answered: boolean
}

const statusLabels = {
  opening: '开卡中',
  answering: '答题中',
  closed: '已关闭',
  settled: '已结算',
};

const GUESS_BET = ethers.parseEther('10')

export default function Collections({
  contract,
  address,
  tokenContract,
  nftContract,
  provider: userProvider,
  nextCardCountdown,
  minterContract,
  dataVersion,
  onInitialLoadDone
}: CardListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false)
  const [selectedFilter, setSelectedFilter] = useState<'opening' | 'answering' | 'closed' | 'settled'>('opening');
  const [nfts, setNfts] = useState<NFT[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const filteredCards = nfts.filter(card => {
    if (card.status !== selectedFilter) return false;
    return true;
  });

  const getStatusColor = (status: NFT['status']) => {
    switch (status) {
      case 'opening': return 'bg-blue-500/20 text-blue-300 border-blue-500/50';
      case 'answering': return 'bg-green-500/20 text-green-300 border-green-500/50';
      case 'closed': return 'bg-gray-500/20 text-gray-300 border-gray-500/50';
      case 'settled': return 'bg-purple-500/20 text-purple-300 border-purple-500/50';
    }
  };

  useEffect(() => {
    if (userProvider && nftContract && contract && address) loadAllGuesses()
  }, [userProvider, nftContract, contract, address])

  // 新卡来了,增量加载
  useEffect(() => {
    if (dataVersion > 0) {
      loadNewGuess();
    }
  }, [dataVersion]);

  const loadNewGuess = async () => {
    try {
      const now = Math.floor(Date.now() / 1000)
      const balance = await nftContract.balanceOf(CREATOR_ADDRESS)
      const total = Number(balance)
      const tokenId = total - 1;
      const uri = await nftContract.tokenURI(tokenId)
      const metadata = await fetchIPFSMetadata(uri)
      const g = await contract.guesses(tokenId)
      console.log("loadNewGuess-------", tokenId);
      const nft: NFT = {
        tokenId: tokenId,
        mintTime: Number(g.mintTime),
        openTime: Number(g.openTime),
        closeTime: Number(g.closeTime),
        totalBet: g.totalBet,
        totalAnswers: Number(g.totalBet) / Number(GUESS_BET),
        winnerCount: Number(g.winnerCount),
        rewardPerWinner: ethers.formatEther(g.rewardPerWinner),
        finalized: g.finalized,
        data: metadata,
        remainingOpenTime: 0,
        remainingAnswerTime: 0,
        participated: await contract.participated(tokenId, address),
        answered: await contract.answered(tokenId, address)
      }
      if (now < nft.openTime) {
        nft.remainingOpenTime = (nft.openTime - now);
      }
      if (now < nft.closeTime) {
        nft.remainingAnswerTime = (nft.closeTime - now);
      }
      nft.status = nft.finalized ? "settled" :
        nft.remainingOpenTime > 0 ? "opening" :
          nft.remainingAnswerTime > 0 ? "answering" : "closed"

      setNfts(prev => [...prev, nft]);
      console.log(`成功增量加载新卡 #${tokenId}`);
    } catch (err) {
      console.error('增量加载新卡失败', err);
    }
  };

  const loadAllGuesses = async () => {
    console.log('dataVersion----', dataVersion);
    setLoading(true)
    try {
      const now = Math.floor(Date.now() / 1000)
      const balance = await nftContract.balanceOf(CREATOR_ADDRESS)
      console.log('balance-----', balance);
      const total = Number(balance)
      if (total > 0) {
        const newNfts: NFT[] = [];
        for (let i = 0; i < total; i++) {
          const tokenId = i.toString();
          const uri = await nftContract.tokenURI(tokenId)
          const metadata = await fetchIPFSMetadata(uri)
          const g = await contract.guesses(tokenId)
          const nft: NFT = {
            tokenId: tokenId,
            mintTime: Number(g.mintTime),
            openTime: Number(g.openTime),
            closeTime: Number(g.closeTime),
            totalBet: g.totalBet,
            totalAnswers: Number(g.totalBet) / Number(GUESS_BET),
            winnerCount: Number(g.winnerCount),
            rewardPerWinner: ethers.formatEther(g.rewardPerWinner),
            finalized: g.finalized,
            data: metadata,
            remainingOpenTime: 0,
            remainingAnswerTime: 0,
            participated: await contract.participated(tokenId, address),
            answered: await contract.answered(tokenId, address)
          }
          if (now < nft.openTime) {
            nft.remainingOpenTime = (nft.openTime - now);
          }
          if (now < nft.closeTime) {
            nft.remainingAnswerTime = (nft.closeTime - now);
          }
          nft.status = nft.finalized ? "settled" :
            nft.remainingOpenTime > 0 ? "opening" :
              nft.remainingAnswerTime > 0 ? "answering" : "closed"
          newNfts.push(nft);
        }
        setNfts(newNfts);
        console.log('loadAllGuesses ----- 加载所有卡片');
      }
      onInitialLoadDone();
    } catch (e) {
      console.error('加载所有NFT失败----', e)
    }
    setLoading(false)
  }

  // 参与游戏（盲选期）
  const handleParticipate = async (tokenId: string) => {
    if (!contract || !address || loading) return;
    try {
      const allowance = await tokenContract?.allowance(address, contract.target);
      const guessBet = await contract.guessBet();
      if (allowance < guessBet) {
        //const approveTx = await tokenContract?.approve(contract.target, ethers.MaxUint256);
        const approveTx = await tokenContract?.approve(contract.target, ethers.parseEther('100000'));
        await approveTx?.wait();
      }
      const tx = await contract.participate(tokenId);
      await tx.wait();

      alert('参与成功！');
      await loadAllGuesses(); // 刷新数据
    } catch (err: any) {
      console.log('参与失败: ' + (err.message || err.reason || '未知错误'));
    }
  }

  // 提交答案
  const handleSubmit = async (tokenId: string) => {
    if (!contract || !address || loading) return;
    const answer = answers[tokenId]?.trim();
    if (!answer) return alert('请输入答案');

    setLoading(true);
    try {
      const allowance = await tokenContract?.allowance(address, contract.target);
      if (allowance && allowance < ethers.parseEther('100')) {
        const approveTx = await tokenContract?.approve(contract.target, ethers.parseEther('100000'));
        await approveTx?.wait();
      }

      const tx = await contract.answer(tokenId, ethers.toUtf8Bytes(answer));
      await tx.wait();

      alert('答案提交成功！');
      setAnswers(prev => ({ ...prev, [tokenId]: '' })); // 清空输入
      await loadAllGuesses(); // 刷新数据，更新答题人数
    } catch (err: any) {
      alert('提交失败: ' + (err.message || err.reason || '未知错误'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 relative min-h-[60vh]">  {/* 加 min-h 避免空内容塌陷 */}

      {/* 下一张卡片倒计时（始终显示） */}
      <motion.div
        className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 backdrop-blur-xl border border-white/10 rounded-xl p-8 text-center"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <h2 className="text-2xl font-bold text-white mb-4">下一张 AI 卡片生成倒计时</h2>
        <div className="text-4xl font-mono text-purple-400 animate-pulse">
          {Math.floor(nextCardCountdown / 60)}:{(nextCardCountdown % 60).toString().padStart(2, '0')}
        </div>
        <p className="text-gray-300 mt-2">新卡片即将自动生成...</p>
      </motion.div>

      {/* Filters tab */}
      <motion.div
        className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex flex-wrap gap-3">
          {(['opening', 'answering', 'closed', 'settled'] as const).map((filter) => (
            <motion.button
              key={filter}
              onClick={() => setSelectedFilter(filter)}
              className={`px-6 py-2 rounded-lg text-sm font-medium transition-all ${selectedFilter === filter
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/50'
                : 'bg-white/5 text-gray-300 hover:bg-white/10'
                }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {statusLabels[filter]}
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* 卡片列表区域 + 加载/空状态处理 */}
      {loading ? (
        // 数据加载中（初始或刷新时）
        <div className="flex flex-col items-center justify-center h-96 bg-white/5 backdrop-blur-xl rounded-xl border border-white/10">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-6" />
          <p className="text-xl font-medium text-white">数据正在加载中...</p>
          <p className="text-sm text-gray-400 mt-2">正在获取{statusLabels[selectedFilter]}的卡片，请稍等～</p>
        </div>
      ) : filteredCards.length === 0 ? (
        // 当前 tab 没有卡片
        <div className="flex flex-col items-center justify-center h-96 bg-white/5 backdrop-blur-xl rounded-xl border border-white/10 text-center px-6">
          <div className="text-6xl text-purple-400 mb-6 opacity-70">?</div>  {/* 大问号增加趣味 */}
          <h3 className="text-2xl font-bold text-white mb-3">当前暂无{statusLabels[selectedFilter]}的卡片</h3>
          <p className="text-gray-300 max-w-md">
            {selectedFilter === 'opening'
              ? '新卡片正在生成中... 倒计时结束后将自动出现！'
              : selectedFilter === 'answering'
                ? '还没有卡片进入答题阶段，稍等片刻～'
                : '这个状态下还没有卡片，试试切换其他 tab 查看'}
          </p>
        </div>
      ) : (
        // 正常显示卡片网格
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCards.map((card, index) => (
            <motion.div
              key={card.tokenId}
              className="flex flex-col bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl overflow-hidden hover:border-purple-500/50 transition-all group"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + index * 0.05 }}
              whileHover={{ y: -8, boxShadow: '0 20px 40px rgba(168, 85, 247, 0.2)' }}
            >
              {/* Card image (背面或正面) */}
              {card.status === 'opening' ? (
                // 盲选阶段：纯 CSS 背面 + 大问号
                <div
                  className="w-full aspect-[3/4] bg-gradient-to-br from-purple-900/70 via-purple-800/50 to-pink-900/70 
               flex items-center justify-center border border-purple-500/30 rounded-t-xl
               relative overflow-hidden group"
                >
                  {/* 可选：加点背景纹理或光效 */}
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(168,85,247,0.15),transparent_60%)]" />

                  {/* 大问号 */}
                  <div className="text-8xl md:text-9xl font-bold text-white/80 drop-shadow-[0_0_20px_rgba(168,85,247,0.7)] 
                    animate-pulse-slow group-hover:scale-110 transition-transform duration-500">
                    ?
                  </div>

                  {/* 可选小提示文字 */}
                  <div className="absolute bottom-6 text-sm text-purple-300/80 font-medium">
                    盲选进行中...
                  </div>
                </div>
              ) : (
                // 已开卡：加载真实图片
                <img
                  src={card.data?.image || '/placeholder-nft.png'}
                  alt={card.data?.name || 'Guess Card'}
                  className="w-full h-auto object-contain bg-black/30 rounded-t-xl"
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src = '/placeholder-nft.png';
                    e.currentTarget.onerror = null;
                  }}
                />
              )}

              {/* Card content */}
              <div className="p-5 space-y-4 flex-grow">
                <h3 className="text-xl font-bold text-white text-center">{card.data?.name || `Guess Card #${card.tokenId}`}</h3>

                <div className="space-y-2 text-sm">

                  <div className="flex items-center justify-between text-gray-300">
                    <span className="flex items-center space-x-1">
                      <span>ID</span>
                    </span>
                    <span className="text-purple-400">{'#'}{card.tokenId}</span>
                  </div>

                  <div className="flex items-center justify-between text-gray-300">
                    <span className="flex items-center space-x-1">
                      <span>状态</span>
                    </span>
                    <span className="text-purple-400">{statusLabels[card.status]}</span>
                  </div>

                  {(() => {
                    const attr = card.data?.attributes?.find((a: any) => a.traitType === 'answerWordCount');
                    if (!attr) return null;
                    return (
                      <div className="flex items-center justify-between text-gray-300">
                        <span className="flex items-center space-x-1">
                          <span>答案字数</span>
                        </span>
                        <span className="text-purple-400">{attr.values}</span>
                      </div>
                    );
                  })()}

                  <div className="flex items-center justify-between text-gray-300">
                    <span className="flex items-center space-x-1">
                      <span>答题次数</span>
                    </span>
                    <span className="text-purple-400">{card.totalAnswers}</span>
                  </div>
                </div>

                {/* 参与或答题区域 */}
                {card.status === 'opening' && (
                  <motion.button
                    onClick={() => handleParticipate(card.tokenId)}
                    disabled={loading || card.participated}
                    className="w-full py-3 rounded-lg font-medium text-white bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {loading ? '参与中...' : (card.participated ? '已参与' : '参与游戏')}
                  </motion.button>
                )}
                {card.status === 'answering' && card.participated && (
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="输入你的答案..."
                      value={answers[card.tokenId] || ''}
                      onChange={(e) => setAnswers(prev => ({ ...prev, [card.tokenId]: e.target.value }))}
                      className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                      disabled={card.answered}
                    />
                    <motion.button
                      onClick={() => handleSubmit(card.tokenId)}
                      disabled={loading || !answers[card.tokenId]?.trim() || card.answered}
                      className="w-full py-3 rounded-lg font-medium text-white bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      {loading ? '提交中...' : (card.answered ? '已提交' : '提交答案')}
                    </motion.button>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}