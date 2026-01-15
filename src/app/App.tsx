import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Wallet, Globe, Search, ChevronDown } from 'lucide-react';
import { ImageWithFallback } from './components/fallback/ImageWithFallback';
import Collections from './components/Collections';
import Dashboard from './components/Dashboard';
import Stake from './components/Stake';
import Portfolio from './components/Portfolio';
import { ethers } from 'ethers'
import {
  GUESSFI_ADDRESS, GUESSFI_ABI, TOKEN_ADDRESS, CREATOR_ADDRESS,
  TOKEN_ABI, GUESSNFT_ADDRESS, GUESSNFT_ABI, SIMULATED_GUESS_CARDS, PRIVATE_KEY, INFURA_RPC
} from '../contracts'

type Page = 'collections' | 'dashboard' | 'stake' | 'portfolio';


const provider = new ethers.JsonRpcProvider(INFURA_RPC)
const minterWallet = new ethers.Wallet(PRIVATE_KEY, provider)
const minterContract = new ethers.Contract(GUESSFI_ADDRESS, GUESSFI_ABI, minterWallet)

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('collections');

  const [language, setLanguage] = useState<'en' | 'zh'>('zh');

  const [searchQuery, setSearchQuery] = useState('');
  const [address, setAddress] = useState<string | null>(null)
  const [signer, setSigner] = useState<ethers.Signer | null>(null)
  const [nftContract, setNftContract] = useState<ethers.Contract | null>(null)
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null)
  const [tokenContract, setTokenContract] = useState<ethers.Contract | null>(null)
  const [guessFiContract, setGuessFiContract] = useState<ethers.Contract | null>(null)

  const [openDelay, setOpenDelay] = useState(0)
  const [dataVersion, setDataVersion] = useState(0)  // 给Collections的数据刷新信号
  const [autoMintIndex, setAutoMintIndex] = useState(0)
  const [nextCardCountdown, setNextCardCountdown] = useState(0)


  const [launch, setLaunch] = useState(false)
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const [isWalletConnected, setIsWalletConnected] = useState(false);
  const [isInitialLoadDone, setIsInitialLoadDone] = useState(false);


  const pages = [
    { id: 'collections' as const, label: 'Collections' },
    { id: 'dashboard' as const, label: 'Dashboard' },
    { id: 'stake' as const, label: 'Stake' },
    { id: 'portfolio' as const, label: 'Portfolio' },
  ];

  const handleInitialLoadDone = useCallback(() => {
    setIsInitialLoadDone(true);
  }, []);

  const handleLanguageChange = (lang: 'en' | 'zh') => {
    setLanguage(lang);
    setShowLanguageMenu(false);
  };

  const connectWallet = async () => {
    if (!window.ethereum) return alert('请安装 MetaMask')
    let ethereum = window.ethereum

    if (Array.isArray(window.ethereum)) {
      ethereum = window.ethereum.find((p: any) => p.isMetaMask) || window.ethereum[0]
    }
    if ((ethereum as any).isPhantom) {
      alert('检测到 Phantom 干扰，请临时禁用 Phantom 扩展')
      return
    }

    try {
      const prov = new ethers.BrowserProvider(ethereum)
      await prov.send('eth_requestAccounts', [])
      const signer = await prov.getSigner()
      const addr = await signer.getAddress()

      setProvider(prov)
      setSigner(signer)
      setAddress(addr)

      setIsWalletConnected(true);

      const guessFi = new ethers.Contract(GUESSFI_ADDRESS, GUESSFI_ABI, signer)
      const token = new ethers.Contract(TOKEN_ADDRESS, TOKEN_ABI, signer)
      const nft = new ethers.Contract(GUESSNFT_ADDRESS, GUESSNFT_ABI, signer)
      setGuessFiContract(guessFi)
      setTokenContract(token)
      setNftContract(nft)
    } catch (err) {
      console.error('连接失败', err)
      setIsWalletConnected(false);
    }
  }

  // 全局倒计时（每秒递减）
  useEffect(() => {
    const countdown = setInterval(() => {
      setNextCardCountdown(prev => Math.max(0, prev - 1))
    }, 1000)
    return () => clearInterval(countdown)
  }, [])

  // 初始化计算下一个mint的倒计时
  useEffect(() => {
    const initNextMint = async () => {
      try {
        const openDelay = Number(await minterContract.openDelay());
        setOpenDelay(openDelay);
        setNextCardCountdown(openDelay);
        setLaunch(true)
      } catch (err) {
        console.error('初始化下一个mint倒计时失败:', err);
      }
    };
    initNextMint();
  }, []);

  //自动出卡
  useEffect(() => {

    console.log('开始自动出卡 isInitialLoadDone launch----', isInitialLoadDone, '---', launch);

    if (!guessFiContract || !nftContract) {
      console.log("钱包未连接，暂停自动出卡（等待连接后会自动继续）");
      return;
    }
    // 倒计时未开始, 卡片初始化未完成
    if (!launch || !isInitialLoadDone) return;
    // 如果倒计时还没到 0，或者没卡可出了，直接返回
    if (nextCardCountdown > 0 || autoMintIndex >= SIMULATED_GUESS_CARDS.length) return;

    const mintCard = async () => {
      const { metadata, answer } = SIMULATED_GUESS_CARDS[autoMintIndex]
      try {
        const answerHash = ethers.keccak256(ethers.toUtf8Bytes(answer))
        console.log(`发布卡牌 ${autoMintIndex + 1}: ${answer}`)

        const tx = await minterContract.createGuessNFT(metadata, answerHash)
        await tx.wait()
        setAutoMintIndex(prev => prev + 1)
        setDataVersion(v => v + 1);

        // 关键：下一张的倒计时
        setNextCardCountdown(openDelay);
        console.log(`新卡发布成功，下一张倒计时设为 ${openDelay} 秒`);
      } catch (err) {
        console.error("发布失败:", err)
        // 可选：失败后过几秒重试，或提示用户
      }
    };
    mintCard();
  }, [
    nextCardCountdown,
    autoMintIndex,
    guessFiContract,
    nftContract,
    minterContract
  ]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Animated background effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <header className="border-b border-white/10 backdrop-blur-xl bg-black/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-20">
              {/* Logo and Navigation */}
              <div className="flex items-center space-x-8">
                <motion.div
                  className="flex items-center"
                  whileHover={{ scale: 1.05 }}
                >
                  {/* Temporary logo - replace with your actual logo image */}
                  <img
                    src="/logoo.jpeg"
                    alt="GuessFi Logo"
                    className="h-10 w-auto object-contain"
                    onError={(e) => {
                      // Fallback to text logo if image fails to load
                      e.currentTarget.style.display = 'none';
                      const textLogo = e.currentTarget.nextElementSibling as HTMLElement;
                      if (textLogo) textLogo.style.display = 'block';
                    }}
                  />
                  <div
                    className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent"
                    style={{ display: 'none' }}
                  >
                    GuessFi
                  </div>
                </motion.div>

                {/* Navigation */}
                <nav className="hidden md:flex space-x-1">
                  {pages.map((page) => (
                    <motion.button
                      key={page.id}
                      onClick={() => setCurrentPage(page.id)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${currentPage === page.id
                        ? 'bg-purple-600 text-white'
                        : 'text-gray-300 hover:text-white hover:bg-white/5'
                        }`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {page.label}
                    </motion.button>
                  ))}
                </nav>
              </div>

              {/* Center - Search bar */}
              <div className="hidden lg:flex flex-1 max-w-md mx-8">
                <div className="relative w-full">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder=""
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-lg bg-white/5 backdrop-blur-xl border border-white/10 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all text-sm"
                  />
                </div>
              </div>

              {/* Right side actions */}
              <div className="flex items-center space-x-3">
                {/* Language selector */}
                <div className="relative">
                  <motion.button
                    onClick={() => setShowLanguageMenu(!showLanguageMenu)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-gray-300 flex items-center"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Globe className="w-5 h-5" />
                  </motion.button>

                  {/* Language dropdown */}
                  {showLanguageMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute top-full right-0 mt-2 w-40 bg-slate-900/95 backdrop-blur-xl border border-white/10 rounded-lg shadow-xl overflow-hidden z-50"
                    >
                      <button
                        onClick={() => handleLanguageChange('en')}
                        className={`w-full px-4 py-2 text-left text-sm hover:bg-white/10 transition-colors ${language === 'en' ? 'text-purple-400 bg-white/5' : 'text-gray-300'
                          }`}
                      >
                        English
                      </button>
                      <button
                        onClick={() => handleLanguageChange('zh')}
                        className={`w-full px-4 py-2 text-left text-sm hover:bg-white/10 transition-colors ${language === 'zh' ? 'text-purple-400 bg-white/5' : 'text-gray-300'
                          }`}
                      >
                        简体中文
                      </button>
                    </motion.div>
                  )}
                </div>

                {/* Network selector */}
                <motion.button
                  className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-gray-300 text-sm flex items-center space-x-1"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span>网络选择</span>
                  <ChevronDown className="w-3 h-3" />
                </motion.button>

                {/* Connect Wallet */}
                <motion.button
                  onClick={connectWallet}
                  className={`px-4 py-2 rounded-lg font-medium text-sm flex items-center space-x-2 ${isWalletConnected
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white'
                    }`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Wallet className="w-4 h-4" />
                  <span>{isWalletConnected ? `${address?.slice(0, 6)}...${address?.slice(-4)}` : '连接钱包'}</span>
                </motion.button>
              </div>
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <AnimatePresence mode="wait">
            {!isWalletConnected ? (
              <motion.div
                key="wallet-prompt"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col items-center justify-center h-[60vh] text-center"
              >
                <Wallet className="w-16 h-16 text-purple-400 mb-6 animate-bounce" />
                <h2 className="text-2xl font-bold text-white mb-4">请先连接钱包</h2>
                <p className="text-gray-300 mb-6">连接后，即可探索所有功能和卡片收藏！</p>
                <motion.button
                  onClick={connectWallet}
                  className="px-6 py-3 rounded-lg font-medium text-white bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  立即连接
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key={currentPage}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                {currentPage === 'collections' && (
                  <Collections
                    contract={guessFiContract}
                    address={address}
                    tokenContract={tokenContract}
                    nftContract={nftContract}
                    provider={provider}
                    nextCardCountdown={nextCardCountdown}
                    minterContract={minterContract}
                    dataVersion={dataVersion}
                    onInitialLoadDone={handleInitialLoadDone}
                  />
                )}
                {currentPage === 'dashboard' && <Dashboard />}
                {currentPage === 'stake' && <Stake />}
                {currentPage === 'portfolio' && <Portfolio />}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}