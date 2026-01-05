import { useState } from 'react';
import { Play, SkipBack, SkipForward, Scissors, Plus, History } from 'lucide-react';

const ProEditor = () => {
    const [mediaList, setMediaList] = useState<string[]>([]);

    const importMedia = async () => {
        // @ts-ignore
        const path = await window.ipcRenderer.invoke('dialog:openFile');
        if (path) setMediaList(prev => [...new Set([...prev, path])]);
    };

    const importFolder = async () => {
        // @ts-ignore
        const folderPath = await window.ipcRenderer.invoke('dialog:openDirectory');
        if (folderPath) {
            try {
                const res = await fetch(`http://127.0.0.1:8000/files/list?folder_path=${encodeURIComponent(folderPath)}`);
                const data = await res.json();
                if (data.files) {
                    const newFiles = data.files.map((f: string) => `${folderPath}/${f}`);
                    setMediaList(prev => [...new Set([...prev, ...newFiles])]);
                }
            } catch (err) {
                console.error("Failed to list files:", err);
            }
        }
    };

    return (
        <div className="flex h-full flex-col bg-zeyox-bg text-white font-sans selection:bg-zeyox-accent/30">
            <div className="flex flex-1 gap-2 overflow-hidden p-3 pt-0">
                {/* Left: Media Pool */}
                <div className="flex w-72 flex-col rounded-2xl border border-white/5 bg-zeyox-panel p-4 shadow-2xl">
                    <div className="mb-4 flex items-center justify-between px-1">
                        <div className="flex flex-col">
                            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">Media Pool</h3>
                            <span className="text-[8px] text-zinc-600 font-mono">{mediaList.length} ASSETS</span>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={importFolder}
                                title="Import Folder"
                                className="rounded-lg bg-zeyox-blue/10 p-2 text-zeyox-blue hover:bg-zeyox-blue hover:text-white transition-all border border-zeyox-blue/20 active:scale-90"
                            >
                                <Plus size={14} />
                            </button>
                            <button
                                onClick={importMedia}
                                title="Import File"
                                className="rounded-lg bg-zeyox-accent/10 p-2 text-zeyox-accent hover:bg-zeyox-accent hover:text-white transition-all border border-zeyox-accent/20 active:scale-90"
                            >
                                <Plus size={16} />
                            </button>
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto rounded-xl bg-black/40 p-4 border border-white/5 custom-scrollbar">
                        {mediaList.length === 0 ? (
                            <div className="flex h-full flex-col items-center justify-center text-center opacity-20 px-4">
                                <Plus size={32} className="mb-4" />
                                <p className="text-[9px] font-black uppercase tracking-widest leading-relaxed">
                                    Click + to populate your creative station
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {mediaList.map((file, i) => (
                                    <div key={i} className="group relative flex items-center gap-3 rounded-lg border border-white/5 bg-white/[0.02] p-2 hover:bg-white/[0.05] transition-all cursor-pointer overflow-hidden">
                                        <div className="absolute top-0 left-0 w-1 h-full bg-zeyox-blue opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                        <div className="h-10 w-14 rounded bg-black flex items-center justify-center border border-white/5 shadow-inner">
                                            <Play size={12} className="text-zinc-700" />
                                        </div>
                                        <p className="text-[9px] font-mono text-zinc-400 truncate flex-1">{file.split(/[\\/]/).pop()}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Center: Preview Player */}
                <div className="flex flex-1 flex-col rounded-2xl border border-white/5 bg-zeyox-panel p-3 shadow-2xl relative overflow-hidden group/player">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover/player:opacity-40 transition-opacity">
                        <span className="text-[8px] font-black tracking-[1em] text-white">ZEYOX_PREVIEW_STATION</span>
                    </div>

                    <div className="relative flex-1 rounded-xl bg-black shadow-[inset_0_0_100px_rgba(0,0,0,1)] border border-white/5 overflow-hidden">
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="relative">
                                <span className="text-5xl font-black italic tracking-tighter text-white opacity-[0.03] select-none">ZEYOX AI</span>
                                <div className="absolute inset-0 bg-zeyox-accent/5 blur-3xl rounded-full"></div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 flex items-center justify-center gap-10 py-3 bg-black/20 rounded-xl border border-white/5">
                        <button className="text-zinc-600 hover:text-white transition-all hover:scale-110"><SkipBack size={24} /></button>
                        <button className="flex h-14 w-14 items-center justify-center rounded-full bg-zeyox-accent text-white hover:scale-105 transition-all shadow-[0_0_30px_rgba(255,0,60,0.4)] hover:shadow-[0_0_40px_rgba(255,0,60,0.6)] active:scale-95 group/play border border-white/20">
                            <Play size={24} fill="white" className="ml-1 group-hover:scale-110 transition-transform" />
                        </button>
                        <button className="text-zinc-600 hover:text-white transition-all hover:scale-110"><SkipForward size={24} /></button>
                    </div>
                </div>

                {/* Right: Properties / Effects */}
                <div className="w-72 rounded-2xl border border-white/5 bg-zeyox-panel p-4 shadow-2xl flex flex-col">
                    <h3 className="mb-6 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 px-1">Control Center</h3>
                    <div className="space-y-8 flex-1">
                        <div className="space-y-4 px-1 group">
                            <div className="flex justify-between items-center bg-black/40 px-3 py-2 rounded-lg border border-white/5">
                                <label className="text-[9px] font-black uppercase text-zinc-500 tracking-widest group-hover:text-zeyox-blue transition-colors">Clip Scale</label>
                                <span className="text-[9px] font-mono text-zeyox-blue">100%</span>
                            </div>
                            <input type="range" className="w-full accent-zeyox-blue h-1 bg-white/5 rounded-full ring-offset-black appearance-none cursor-pointer" />
                        </div>
                        <div className="space-y-4 px-1 group">
                            <div className="flex justify-between items-center bg-black/40 px-3 py-2 rounded-lg border border-white/5">
                                <label className="text-[9px] font-black uppercase text-zinc-500 tracking-widest group-hover:text-zeyox-accent transition-colors">Opacity</label>
                                <span className="text-[9px] font-mono text-zeyox-accent">100%</span>
                            </div>
                            <input type="range" className="w-full accent-zeyox-accent h-1 bg-white/5 rounded-full ring-offset-black appearance-none cursor-pointer" />
                        </div>
                    </div>

                    <div className="mt-auto p-4 rounded-xl bg-black border border-white/5 shadow-inner">
                        <div className="flex items-center gap-3">
                            <div className="h-2 w-2 rounded-full bg-zeyox-blue shadow-[0_0_10px_#00f3ff]"></div>
                            <span className="text-[8px] font-black text-zeyox-blue uppercase tracking-widest italic opacity-50">Auto-Matching Alpha Enabled</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom: Timeline */}
            <div className="h-72 border-t border-white/5 bg-zeyox-panel p-4 shadow-[0_-20px_50px_rgba(0,0,0,0.5)] z-10">
                <div className="flex select-none items-center justify-between border-b border-white/5 pb-4 text-zinc-500">
                    <div className="flex gap-8">
                        <button className="flex items-center gap-3 text-[10px] font-black tracking-widest hover:text-zeyox-accent transition-all group">
                            <Scissors size={14} className="group-hover:rotate-12 transition-transform" />
                            <span>SPLIT_SEQUENCE</span>
                        </button>
                        <button className="flex items-center gap-3 text-[10px] font-black tracking-widest hover:text-zeyox-blue transition-all group">
                            <History size={14} className="group-hover:rotate-[-45deg] transition-transform" />
                            <span>SYNC_RHYTHM</span>
                        </button>
                    </div>
                    <div className="text-[12px] font-mono font-bold text-zeyox-accent tabular-nums bg-black px-4 py-1.5 rounded-lg border border-white/5 shadow-inner">00:00:00:00</div>
                </div>
                <div className="relative mt-4 h-full w-full overflow-x-auto bg-black/60 rounded-xl shadow-inner border border-white/5">
                    {/* Tracks UI Placeholder */}
                    <div className="h-full w-[200%] bg-[linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[length:100px_100%,100%_40px]">
                        <div className="absolute top-10 left-0 h-10 w-full border-y border-white/[0.02]"></div>
                        <div className="absolute top-20 left-0 h-10 w-full border-y border-white/[0.02]"></div>
                        <div className="absolute top-0 left-100 h-full w-[2px] bg-zeyox-accent/20 shadow-[0_0_15px_rgba(255,0,60,0.3)] z-10"></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProEditor;
