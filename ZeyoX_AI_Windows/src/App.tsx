import { useState, useEffect } from 'react'
import { Layout, Zap, Settings, Activity } from 'lucide-react'
import ProEditor from './views/ProEditor'
import AutoMatch from './views/AutoMatch'

type View = 'pro' | 'auto' | 'settings'

function App() {
  const [currentView, setCurrentView] = useState<View>('auto')
  const [engineStatus, setEngineStatus] = useState<'READY' | 'LOADING' | 'ERROR'>('LOADING')

  useEffect(() => {
    const checkEngine = async () => {
      try {
        const res = await fetch('http://127.0.0.1:8000/health')
        if (res.ok) {
          if (engineStatus !== 'READY') console.log("✅ Engine Connectivity Established");
          setEngineStatus('READY')
          return true
        }
      } catch (e) {
        // Keep as LOADING/ERROR depending on context, but don't flip to ERROR immediately on startup
        if (engineStatus === 'READY') {
          console.error("❌ Engine Connection Lost:", e);
          setEngineStatus('ERROR')
        }
      }
      return false
    }

    checkEngine()
    const interval = setInterval(async () => {
      const isReady = await checkEngine()
      if (isReady) clearInterval(interval)
    }, 3000)

    return () => clearInterval(interval)
  }, [])

  const SidebarItem = ({ icon: Icon, id, label }: { icon: any, id: View, label: string }) => (
    <button
      onClick={() => setCurrentView(id)}
      className={`group relative flex h-14 w-14 items-center justify-center rounded-xl transition-all duration-500 ${currentView === id
        ? 'bg-zeyox-accent text-white shadow-[0_0_25px_rgba(255,0,60,0.4)] border border-white/20'
        : 'text-zinc-600 hover:bg-white/5 hover:text-white border border-transparent'
        }`}
    >
      <Icon size={26} className={currentView === id ? 'animate-pulse' : ''} />
      <span className="absolute left-[84px] z-50 scale-0 rounded bg-black px-4 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-white transition-all group-hover:scale-100 whitespace-nowrap border-l-4 border-zeyox-accent shadow-2xl backdrop-blur-xl bg-opacity-80">
        {label}
      </span>
      {currentView === id && (
        <div className="absolute -left-[14px] h-10 w-1.5 rounded-r-full bg-zeyox-accent shadow-[0_0_20px_#ff003c]"></div>
      )}
    </button>
  )

  return (
    <div className="flex h-screen w-screen bg-zeyox-bg font-sans overflow-hidden">
      {/* Sidebar Navigation */}
      <aside className="flex w-22 flex-col items-center border-r border-white/5 bg-zeyox-panel py-6 gap-8 shadow-[10px_0_30px_rgba(0,0,0,0.8)] z-20">
        <div className="mb-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-black border border-white/10 shadow-lg p-1">
          <img src="/logo.png" alt="ZeyoX" className="h-full w-full object-contain" />
        </div>

        <nav className="flex flex-1 flex-col gap-6">
          <SidebarItem icon={Layout} id="pro" label="Pro Editor" />
          <SidebarItem icon={Zap} id="auto" label="Auto-Match Trend" />
        </nav>

        <div className="flex flex-col gap-6 pb-2">
          <button className="text-zinc-600 hover:text-zeyox-accent transition-colors"><Activity size={20} /></button>
          <button className="text-zinc-600 hover:text-zeyox-accent transition-colors"><Settings size={20} /></button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="relative flex-1 flex flex-col overflow-hidden bg-[radial-gradient(circle_at_20%_20%,#080808_0%,#000_100%)]">
        {/* Top Header */}
        <header className="flex h-20 items-center justify-between border-b border-white/5 bg-black/40 backdrop-blur-2xl px-10">
          <div className="flex flex-col">
            <h1 className="text-[12px] font-black uppercase tracking-[0.5em] text-white/90">
              {currentView === 'pro' ? 'Pro Editor' : 'Auto-Match Trend'}
            </h1>
            <div className="mt-1 flex items-center gap-4">
              <span className="text-[8px] font-black uppercase tracking-[0.2em] text-zeyox-accent/40">v1.0.0 // LOCAL_AI_STATION</span>
            </div>
          </div>
          <div className="flex items-center gap-10">
            <div className="flex items-center gap-4 rounded-full bg-white/[0.02] px-6 py-2 border border-white/5 shadow-inner backdrop-blur-md">
              <div className={`h-2 w-2 rounded-full ${engineStatus === 'READY' ? 'bg-zeyox-blue shadow-[0_0_15px_#00f3ff]' : 'bg-zeyox-accent shadow-[0_0_15px_#ff003c]'} animate-pulse`}></div>
              <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${engineStatus === 'READY' ? 'text-zeyox-blue' : 'text-zeyox-accent'}`}>
                {engineStatus === 'READY' ? 'Engine Ready' : 'Engine Offline'}
              </span>
            </div>
            <button className="rounded-xl bg-zeyox-accent/10 px-8 py-3 text-[10px] font-black uppercase tracking-[0.2em] text-white hover:bg-zeyox-accent transition-all border border-zeyox-accent/20 active:scale-95 shadow-xl hover:shadow-[0_0_30px_rgba(255,0,60,0.3)]">
              Export Video
            </button>
          </div>
        </header>

        {/* View Switcher */}
        <div className="flex-1 overflow-hidden">
          {currentView === 'pro' && <ProEditor />}
          {currentView === 'auto' && <AutoMatch />}
          {currentView === 'settings' && (
            <div className="flex h-full items-center justify-center text-zinc-500 italic">
              Settings menu coming soon...
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default App
