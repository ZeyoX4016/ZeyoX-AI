import React from 'react';
import { Upload, Zap, Eye, ChevronRight } from 'lucide-react';

const AutoMatch = () => {
    const [refPath, setRefPath] = React.useState<string | null>(null);
    const [assetsPath, setAssetsPath] = React.useState<string | null>(null);
    const [isGenerating, setIsGenerating] = React.useState(false);
    const [logs, setLogs] = React.useState<string[]>([
        "[SYSTEM] Multi-Modal AI Station initialized.",
        "[INFO] Waiting for source assets selection..."
    ]);

    const addLog = (msg: string) => setLogs(prev => [...prev.slice(-10), `[${new Date().toLocaleTimeString()}] ${msg}`]);

    const selectFolder = async () => {
        // @ts-ignore
        const path = await window.ipcRenderer.invoke('dialog:openDirectory');
        if (path) {
            setAssetsPath(path);
            addLog(`Assets folder linked: ${path}`);
        }
    };

    const selectRef = async () => {
        // @ts-ignore
        const path = await window.ipcRenderer.invoke('dialog:openFile');
        if (path) {
            setRefPath(path);
            addLog(`Reference video source set: ${path.split(/[\\/]/).pop()}`);
        }
    };

    const handleGenerate = async () => {
        if (!refPath || !assetsPath) {
            addLog("ERROR: Please select both a reference video and an assets folder.");
            return;
        }

        setIsGenerating(true);
        addLog("ENGINE_START: Identifying scene boundaries and visual semantics...");

        try {
            const res = await fetch('http://127.0.0.1:8000/automatch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ref_video: refPath,
                    asset_folder: assetsPath
                })
            });
            const data = await res.json();

            // Check for success - backend returns 200 with status field
            if (data.status === 'success') {
                addLog(`✅ MATCH_SUCCESS: Processed ${data.clips_matched} clips`);
                addLog(`🎬 OUTPUT: ${data.output.split('/').pop()}`);
                addLog(`📊 VIBE_SYNC: ${data.vibe_sync || 'Beat-Aligned'}`);
            } else if (data.status === 'error') {
                // Explicit error from backend
                addLog(`❌ ENGINE_ERROR: ${data.message || "Unknown failure"}`);
                console.error("BACKEND_ERROR:", data);
                if (data.traceback) {
                    console.error("TRACEBACK:", data.traceback);
                }
            } else {
                // Unexpected response format
                addLog(`⚠️ UNEXPECTED_RESPONSE: Check console`);
                console.error("FULL_RESPONSE:", data);
            }
        } catch (err) {
            addLog(`CONNECTION_ERROR: ${err instanceof Error ? err.message : String(err)}`);
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="flex h-full gap-4 bg-zeyox-bg p-4 text-white font-sans">
            {/* Configuration Panel */}
            <div className="w-80 flex flex-col gap-4">
                <div className="rounded-xl border border-white/5 bg-zeyox-panel p-5 shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1 h-full bg-zeyox-accent shadow-[0_0_15px_rgba(255,0,60,0.5)]"></div>
                    <h3 className="mb-4 text-[10px] font-black uppercase tracking-[0.2em] text-zeyox-accent flex items-center gap-2">
                        <Zap size={14} className={isGenerating ? "animate-pulse" : ""} /> Trend Source
                    </h3>
                    <div
                        onClick={selectRef}
                        className="cursor-pointer rounded-lg border border-white/5 bg-black/40 p-8 text-center transition-all hover:border-zeyox-accent/50 hover:bg-zeyox-accent/5 group/drop"
                    >
                        <Upload className={`mx-auto mb-3 transition-colors ${refPath ? 'text-zeyox-accent' : 'text-zinc-600 group-hover/drop:text-zeyox-accent'}`} size={32} />
                        <p className={`text-[10px] font-black uppercase tracking-widest transition-all ${refPath ? 'text-white' : 'text-zinc-500 group-hover/drop:text-white'}`}>
                            {refPath ? refPath.split(/[\\/]/).pop() : "Drop Reference Video"}
                        </p>
                    </div>
                </div>

                <div className="flex-1 rounded-xl border border-white/5 bg-zeyox-panel p-5 shadow-2xl flex flex-col relative">
                    <h3 className="mb-4 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 px-1">Raw Assets</h3>
                    <div className="flex-1 overflow-y-auto rounded-lg bg-black/40 p-4 border border-white/5 custom-scrollbar">
                        <div className="flex flex-col items-center justify-center h-full text-zinc-700">
                            {assetsPath ? (
                                <div className="space-y-1 text-left w-full">
                                    <p className="text-[10px] font-black text-zeyox-blue uppercase mb-2 italic">Linked Volume</p>
                                    <p className="text-[9px] font-mono text-zinc-500 break-all bg-white/[0.02] p-2 rounded border border-white/5">{assetsPath}</p>
                                </div>
                            ) : (
                                <p className="text-[10px] text-center font-black uppercase tracking-tighter opacity-30">No assets loaded yet</p>
                            )}
                        </div>
                    </div>
                    <button
                        onClick={selectFolder}
                        className="mt-4 w-full rounded-lg bg-zeyox-surface py-3 text-[10px] font-black uppercase tracking-widest hover:bg-white/5 hover:text-white transition-all border border-white/5 active:scale-95"
                    >
                        Add Folder
                    </button>
                </div>

                <button
                    onClick={handleGenerate}
                    disabled={isGenerating || !refPath || !assetsPath}
                    className={`w-full rounded-xl py-5 font-black uppercase tracking-[0.3em] text-[12px] transition-all flex items-center justify-center gap-3 active:scale-95 group relative overflow-hidden ${isGenerating || !refPath || !assetsPath
                        ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed opacity-50'
                        : 'bg-zeyox-accent text-white shadow-[0_10px_30px_rgba(255,0,60,0.3)] hover:shadow-[0_15px_40px_rgba(255,0,60,0.5)] hover:-translate-y-1'
                        }`}
                >
                    {isGenerating ? (
                        <div className="flex items-center gap-3">
                            {/* Circular Progress Ring */}
                            <svg className="w-5 h-5 -rotate-90" viewBox="0 0 36 36">
                                <circle
                                    cx="18"
                                    cy="18"
                                    r="16"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    opacity="0.2"
                                />
                                <circle
                                    cx="18"
                                    cy="18"
                                    r="16"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeDasharray="100"
                                    strokeDashoffset="0"
                                    className="animate-[spin_2s_linear_infinite]"
                                    style={{
                                        strokeDasharray: '75 25',
                                    }}
                                />
                            </svg>
                            NEURAL MAPPING...
                        </div>
                    ) : (
                        <>GENERATE REPLICA <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" /></>
                    )}
                </button>
            </div>

            {/* Comparison View */}
            <div className="flex-1 flex flex-col gap-4">
                <div className="flex-1 grid grid-cols-2 gap-4">
                    {/* Reference Preview */}
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between px-2">
                            <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 flex items-center gap-2"><Eye size={12} /> Reference</span>
                            <span className="text-[9px] font-mono text-zinc-600 max-w-[150px] truncate">{refPath || "Not Selected"}</span>
                        </div>
                        <div className="flex-1 rounded-2xl bg-black border border-white/5 relative overflow-hidden group/ref">
                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.01)_0%,transparent_100%)]"></div>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <p className="text-zinc-800 text-[10px] font-black uppercase tracking-[0.2em] transform group-hover/ref:scale-110 transition-transform">Source_Idle</p>
                            </div>
                        </div>
                    </div>

                    {/* AI Output Preview */}
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between px-2">
                            <span className="text-[9px] font-black uppercase tracking-widest text-zeyox-blue flex items-center gap-2"><Zap size={12} className="text-zeyox-blue" /> AI Reconstruction</span>
                            <span className={`text-[9px] font-black tracking-widest uppercase transition-colors ${isGenerating ? 'text-zeyox-accent' : 'text-zeyox-blue/50'}`}>
                                {isGenerating ? 'ANALYZING' : 'STAGING'}
                            </span>
                        </div>
                        <div className={`flex-1 rounded-2xl bg-black border relative overflow-hidden transition-all duration-700 ${isGenerating
                            ? 'border-zeyox-accent/30 shadow-[0_0_50px_rgba(255,0,60,0.1)]'
                            : 'border-zeyox-blue/10 shadow-[inset_0_0_50px_rgba(0,243,255,0.05)]'
                            }`}>
                            <div className="absolute inset-0 flex items-center justify-center">
                                {isGenerating ? (
                                    <div className="flex flex-col items-center gap-4">
                                        <div className="flex gap-1 h-8 items-end">
                                            <div className="w-1 bg-zeyox-accent animate-[bounce_0.6s_infinite] h-4"></div>
                                            <div className="w-1 bg-zeyox-accent animate-[bounce_0.6s_infinite_0.1s] h-8"></div>
                                            <div className="w-1 bg-zeyox-accent animate-[bounce_0.6s_infinite_0.2s] h-6"></div>
                                        </div>
                                        <p className="text-zeyox-accent text-[10px] font-black uppercase tracking-[0.3em] animate-pulse">Neural Mapping...</p>
                                    </div>
                                ) : (
                                    <p className="text-zeyox-blue/10 text-[10px] font-black uppercase tracking-[0.2em]">Engine_Ready</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Status Feed */}
                <div className="h-44 rounded-xl border border-white/5 bg-zeyox-panel p-5 font-mono text-[9px] text-zinc-600 overflow-y-auto shadow-inner relative custom-scrollbar">
                    <div className="absolute top-0 right-10 h-full w-[1px] bg-white/[0.01]"></div>
                    {logs.map((log, i) => (
                        <p key={i} className={`mb-1 ${log.includes('ERROR') ? 'text-zeyox-accent' : log.includes('SUCCESS') ? 'text-zeyox-blue' : ''}`}>
                            {log}
                        </p>
                    ))}
                    <div className="mt-2 flex items-center gap-4 border-t border-white/[0.03] pt-2">
                        <div className={`h-1.5 w-1.5 rounded-full ${isGenerating ? 'bg-zeyox-accent animate-ping' : assetsPath ? 'bg-zeyox-blue' : 'bg-zinc-800'}`}></div>
                        <span className="text-[8px] font-black text-zinc-700 uppercase tracking-widest italic">
                            {isGenerating ? 'AI_PIPELINE_ACTIVE' : assetsPath ? 'DISK_VOLUME_VIRTUALIZED' : 'WAITING_FOR_INPUT'}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AutoMatch;
