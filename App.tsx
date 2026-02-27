
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, Outcome, ItemId, GameItem, SaveData } from './types';
import { MASTER_ITEM_POOL, PROBABILITY_MAP } from './constants';
import { audio } from './services/AudioService';
import { Avatar } from './components/Avatar';

const STORAGE_KEY = 'article32_savegame';

const App: React.FC = () => {
  const [view, setView] = useState<'HOME' | 'CHOICE' | 'GAME' | 'VICTORY' | 'DEFEAT'>('HOME');
  const [state, setState] = useState<GameState | null>(null);
  const [showItemMenu, setShowItemMenu] = useState(false);
  const [confirmItem, setConfirmItem] = useState<ItemId | null>(null);
  const [lastOutcome, setLastOutcome] = useState<{ type: Outcome, timestamp: number } | null>(null);
  const logContainerRef = useRef<HTMLDivElement>(null);

  // Helper: Auto-scroll logs
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [state?.logs]);

  // Audio management
  useEffect(() => {
    if (view === 'GAME') {
      audio.startMusic();
    } else {
      audio.stopMusic();
    }
  }, [view]);

  const addLog = (msg: string) => {
    setState(prev => prev ? ({ ...prev, logs: [...prev.logs, msg] }) : null);
  };

  const getRandomItem = (pool: ItemId[]): ItemId => {
    return pool[Math.floor(Math.random() * pool.length)];
  };

  const generateOutcomes = (round: number): Outcome[] => {
    const config = PROBABILITY_MAP[round] || PROBABILITY_MAP["default"];
    const total = 6; 
    const liveCount = Math.max(1, Math.min(total - 1, Math.round(total * config.live)));
    const list: Outcome[] = new Array(total).fill('BLANK');
    for (let i = 0; i < liveCount; i++) list[i] = 'LIVE';
    
    return list.sort(() => Math.random() - 0.5);
  };

  const finalizeInit = (playerChoice: 'HEADS' | 'TAILS') => {
    audio.playSfx('click');
    const poolKeys = Object.keys(MASTER_ITEM_POOL) as ItemId[];
    const activePool = poolKeys.sort(() => Math.random() - 0.5).slice(0, 6);
    const outcomes = generateOutcomes(1);
    
    const live = outcomes.filter(o => o === 'LIVE').length;
    const blank = outcomes.filter(o => o === 'BLANK').length;

    const coinFlipResult = Math.random() < 0.5 ? 'HEADS' : 'TAILS';
    const playerWonFlip = playerChoice === coinFlipResult;
    const firstTurn = playerWonFlip ? 'PLAYER' : 'DEALER';

    const initialState: GameState = {
      playerLives: 3,
      dealerLives: 3,
      maxLives: 3,
      round: 1,
      currentOutcomeIndex: 0,
      outcomes: outcomes,
      initialLiveCount: live,
      initialBlankCount: blank,
      playerItems: [getRandomItem(activePool), getRandomItem(activePool)],
      dealerItems: [getRandomItem(activePool), getRandomItem(activePool)],
      activeItemPool: activePool,
      turn: firstTurn,
      logs: [
        "Case Files Opened. Article 32: Final Appeal.", 
        "Fundamental Rights distributed to the parties.",
        `Coin Toss Result: ${coinFlipResult}.`,
        playerWonFlip ? `You chose wisely. Player goes first.` : `Fortune favors the Dealer. Dealer goes first.`
      ],
      isGameOver: false,
      winner: null,
      isDoubleDamage: false,
      isItemsDisabled: 0,
      isOpponentSkipped: false,
      canRevokeDeath: false
    };

    initialState.logs.push(`Gun Loaded: ${live} LIVE, ${blank} BLANK.`);
    
    setState(initialState);
    setView('GAME');
    audio.playSfx('turn');
  };

  const initGame = (isNew: boolean = true) => {
    audio.playSfx('click');
    if (!isNew) {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const initialState = (JSON.parse(saved) as SaveData).state;
        setState(initialState);
        setView('GAME');
        return;
      }
    }
    setView('CHOICE');
  };

  const saveGame = useCallback((currState: GameState) => {
    const data: SaveData = {
      state: currState,
      timestamp: Date.now()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, []);

  useEffect(() => {
    if (state && !state.isGameOver) {
      saveGame(state);
    }
  }, [state, saveGame]);

  const processOutcome = (outcome: Outcome, triggerTarget: 'PLAYER' | 'DEALER') => {
    setState(prev => {
      if (!prev) return null;
      
      audio.playSfx(outcome === 'LIVE' ? 'live' : 'blank');
      setLastOutcome({ type: outcome, timestamp: Date.now() });
      
      const damage = prev.isDoubleDamage ? 2 : 1;
      let nextState = { ...prev };
      let turnOver = true;

      if (outcome === 'LIVE') {
        if (triggerTarget === 'PLAYER') {
          nextState.playerLives = Math.max(0, nextState.playerLives - damage);
          nextState.logs.push(`SHOT FIRED! Player loses ${damage} life.`);
          audio.playSfx('life-lost');
        } else {
          nextState.dealerLives = Math.max(0, nextState.dealerLives - damage);
          nextState.logs.push(`SHOT FIRED! Dealer loses ${damage} life.`);
          // Award item for successful cross
          const newItem = getRandomItem(prev.activeItemPool);
          if (nextState.playerItems.length < 8) {
            nextState.playerItems = [...nextState.playerItems, newItem];
            nextState.logs.push(`Precedent: Player received ${MASTER_ITEM_POOL[newItem].name}.`);
          }
          audio.playSfx('life-lost');
        }
      } else {
        nextState.logs.push(`Empty Shot: The trigger clicked on a blank chamber. No one was hurt.`);
        if (nextState.turn === triggerTarget) {
          nextState.logs.push("Extra turn granted by judicial discretion.");
          turnOver = false;
        }
      }

      nextState.currentOutcomeIndex += 1;
      nextState.isDoubleDamage = false;

      // Handle Death Appeal
      if (nextState.playerLives <= 0 && nextState.canRevokeDeath) {
          nextState.playerLives = 1;
          nextState.canRevokeDeath = false;
          nextState.currentOutcomeIndex = 0;
          const outcomes = generateOutcomes(nextState.round);
          nextState.outcomes = outcomes;
          nextState.initialLiveCount = outcomes.filter(o => o === 'LIVE').length;
          nextState.initialBlankCount = outcomes.filter(o => o === 'BLANK').length;
          nextState.logs.push("Writ of Certiorari invoked — injustice reversed!");
          nextState.logs.push("Gun reloaded via Article 32.");
          nextState.logs.push(`Gun Loaded: ${nextState.initialLiveCount} LIVE, ${nextState.initialBlankCount} BLANK.`);
          
          // Distribute new items on reload
          for(let i=0; i<2; i++) {
            if (nextState.playerItems.length < 8) nextState.playerItems.push(getRandomItem(nextState.activeItemPool));
            if (nextState.dealerItems.length < 8) nextState.dealerItems.push(getRandomItem(nextState.activeItemPool));
          }
          nextState.logs.push("Fresh Rights distributed for the new argument.");
          
          return nextState;
      }

      if (nextState.playerLives <= 0) {
          nextState.isGameOver = true;
          nextState.winner = 'DEALER';
          setView('DEFEAT');
          audio.playSfx('defeat');
      } else if (nextState.dealerLives <= 0) {
        nextState.isGameOver = true;
        nextState.winner = 'PLAYER';
        setView('VICTORY');
        audio.playSfx('victory');
      }

      // Handle Reload Progression
      if (!nextState.isGameOver && nextState.currentOutcomeIndex >= nextState.outcomes.length) {
        nextState.round += 1;
        const reloadedOutcomes = generateOutcomes(nextState.round);
        nextState.outcomes = reloadedOutcomes;
        nextState.currentOutcomeIndex = 0;
        nextState.initialLiveCount = reloadedOutcomes.filter(o => o === 'LIVE').length;
        nextState.initialBlankCount = reloadedOutcomes.filter(o => o === 'BLANK').length;
        nextState.logs.push(`Round ${nextState.round}: Gun reloaded.`);
        nextState.logs.push(`Gun Loaded: ${nextState.initialLiveCount} LIVE, ${nextState.initialBlankCount} BLANK.`);
        
        // BUG FIX: Distribute new items on reload
        for(let i=0; i<2; i++) {
          if (nextState.playerItems.length < 8) nextState.playerItems.push(getRandomItem(nextState.activeItemPool));
          if (nextState.dealerItems.length < 8) nextState.dealerItems.push(getRandomItem(nextState.activeItemPool));
        }
        nextState.logs.push("Fresh Rights distributed for the new argument.");
      }

      if (turnOver && !nextState.isGameOver) {
        if (nextState.isOpponentSkipped) {
          nextState.logs.push(`${nextState.turn === 'PLAYER' ? 'Dealer' : 'Player'} remains restrained.`);
          nextState.isOpponentSkipped = false;
        } else {
          nextState.turn = nextState.turn === 'PLAYER' ? 'DEALER' : 'PLAYER';
          nextState.logs.push(`${nextState.turn}'s argument.`);
          audio.playSfx('turn');
        }
      }

      if (nextState.isItemsDisabled > 0) nextState.isItemsDisabled -= 1;
      return nextState;
    });
  };

  const useItem = (itemId: ItemId, user: 'PLAYER' | 'DEALER') => {
    setState(prev => {
      if (!prev) return null;
      if (prev.isItemsDisabled > 0) return prev;

      audio.playSfx('item');
      const item = MASTER_ITEM_POOL[itemId];
      let nextState = { ...prev, logs: [...prev.logs, `${user} invoked ${item.name}.`] };
      
      const items = user === 'PLAYER' ? nextState.playerItems : nextState.dealerItems;
      const idx = items.indexOf(itemId);
      if (idx > -1) items.splice(idx, 1);

      switch (itemId) {
        case ItemId.ARTICLE_14:
          nextState.isItemsDisabled = 3;
          nextState.logs.push("Uniform Code: No rights may be used for 3 chamber spins.");
          break;
        case ItemId.ARTICLE_17:
          const opponentItems = user === 'PLAYER' ? nextState.dealerItems : nextState.playerItems;
          if (opponentItems.length > 0) {
            const stolenId = opponentItems.splice(Math.floor(Math.random() * opponentItems.length), 1)[0];
            const stolenItem = MASTER_ITEM_POOL[stolenId];
            nextState.logs.push(`Seized ${stolenItem.name}!`);
            nextState.logs.push(`${user} immediately uses stolen ${stolenItem.name}.`);
            // Immediate effect of stolen item
            if (stolenId === ItemId.ARTICLE_19) {
                const reveal = nextState.outcomes[nextState.currentOutcomeIndex];
                nextState.logs.push(`Disclosure: You discovered that the next bullet is ${reveal}.`);
                setLastOutcome({ type: reveal, timestamp: Date.now() });
            } else if (stolenId === ItemId.HANDCUFFS) { nextState.isOpponentSkipped = true; }
            else if (stolenId === ItemId.HANDSAW) { nextState.isDoubleDamage = true; }
            else if (stolenId === ItemId.BEER) { 
                nextState.currentOutcomeIndex += 1;
                if (nextState.currentOutcomeIndex >= nextState.outcomes.length) {
                    nextState.round += 1;
                    const r = generateOutcomes(nextState.round);
                    nextState.outcomes = r; 
                    nextState.currentOutcomeIndex = 0;
                    nextState.initialLiveCount = r.filter(o => o === 'LIVE').length;
                    nextState.initialBlankCount = r.filter(o => o === 'BLANK').length;
                    
                    // Distribute new items on reload via beer
                    for(let i=0; i<2; i++) {
                      if (nextState.playerItems.length < 8) nextState.playerItems.push(getRandomItem(nextState.activeItemPool));
                      if (nextState.dealerItems.length < 8) nextState.dealerItems.push(getRandomItem(nextState.activeItemPool));
                    }
                }
            }
          }
          break;
        case ItemId.ARTICLE_20:
          if (nextState.isOpponentSkipped) {
            nextState.isOpponentSkipped = false;
            nextState.logs.push("Arbitrary restraint overruled.");
          }
          break;
        case ItemId.ARTICLE_19:
          const curr = nextState.outcomes[nextState.currentOutcomeIndex];
          nextState.logs.push(`Disclosure: You discovered that the next bullet is ${curr}.`);
          setLastOutcome({ type: curr, timestamp: Date.now() });
          break;
        case ItemId.ARTICLE_32:
          nextState.canRevokeDeath = true;
          nextState.logs.push("Final Appeal registered with the Supreme Court.");
          break;
        case ItemId.ARTICLE_24:
          nextState.isDoubleDamage = false;
          nextState.logs.push("Safety Inspector disarmed the modification.");
          break;
        case ItemId.HANDCUFFS:
          nextState.isOpponentSkipped = true;
          nextState.logs.push("Opponent's movement restricted.");
          break;
        case ItemId.HANDSAW:
          nextState.isDoubleDamage = true;
          nextState.logs.push("Barrel modified for lethal intensity.");
          break;
        case ItemId.BEER:
          nextState.currentOutcomeIndex += 1;
          nextState.logs.push("Procedural delay: Bullet ejected.");
          if (nextState.currentOutcomeIndex >= nextState.outcomes.length) {
            nextState.round += 1;
            const beerOutcomes = generateOutcomes(nextState.round);
            nextState.outcomes = beerOutcomes;
            nextState.currentOutcomeIndex = 0;
            nextState.initialLiveCount = beerOutcomes.filter(o => o === 'LIVE').length;
            nextState.initialBlankCount = beerOutcomes.filter(o => o === 'BLANK').length;
            
            // Distribute new items on reload
            for(let i=0; i<2; i++) {
              if (nextState.playerItems.length < 8) nextState.playerItems.push(getRandomItem(nextState.activeItemPool));
              if (nextState.dealerItems.length < 8) nextState.dealerItems.push(getRandomItem(nextState.activeItemPool));
            }
            nextState.logs.push("Gun reloaded. Fresh Rights distributed.");
          }
          break;
      }
      
      setShowItemMenu(false);
      setConfirmItem(null);
      return nextState;
    });
  };

  // Fixed Dealer AI to prevent "stuck" game
  useEffect(() => {
    if (state && state.turn === 'DEALER' && !state.isGameOver) {
      const timer = setTimeout(() => {
        const shouldUseItem = state.dealerItems.length > 0 && Math.random() > 0.4 && state.isItemsDisabled === 0;
        if (shouldUseItem) {
          const randomItem = state.dealerItems[Math.floor(Math.random() * state.dealerItems.length)];
          useItem(randomItem, 'DEALER');
        } else {
          const target = Math.random() > 0.3 ? 'PLAYER' : 'DEALER';
          processOutcome(state.outcomes[state.currentOutcomeIndex], target);
        }
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [state?.turn, state?.isGameOver, state?.dealerItems.length, state?.currentOutcomeIndex, state?.logs.length]);

  if (view === 'HOME') {
    const hasSave = !!localStorage.getItem(STORAGE_KEY);
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#070101] text-white p-4">
        <h1 className="text-5xl md:text-7xl pixel-font mb-4 text-transparent bg-clip-text bg-gradient-to-r from-red-900 to-[#e2d1a3] text-center tracking-tighter">
          ARTICLE 32
        </h1>
        <h2 className="text-2xl md:text-3xl pixel-font mb-8 parchment-text text-center opacity-80">FINAL APPEAL</h2>
        <p className="text-lg italic mb-12 opacity-60 font-serif">“Rights exist only if invoked.”</p>
        
        <div className="flex flex-col gap-4 w-full max-w-xs relative z-20">
          <button onClick={() => initGame(true)} className="w-full py-4 bg-red-900/20 border-2 border-red-800 hover:bg-red-800/40 rounded-lg text-lg font-bold transition-all transform hover:scale-105 active:scale-95 pixel-font text-xs">NEW CASE</button>
          <button onClick={() => initGame(false)} disabled={!hasSave} className={`w-full py-4 border-2 border-slate-900 rounded-lg text-lg font-bold transition-all pixel-font text-xs ${hasSave ? 'hover:bg-slate-900 text-[#e2d1a3]' : 'opacity-10 cursor-not-allowed'}`}>RESTORE CASE</button>
          <button onClick={() => window.close()} className="w-full py-4 text-slate-700 hover:text-white transition-colors text-xs pixel-font">EXIT</button>
        </div>
      </div>
    );
  }

  if (view === 'CHOICE') {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#070101] p-4 relative z-20">
          <div className="max-w-md w-full text-center space-y-8">
             <h3 className="pixel-font text-xl parchment-text mb-4">CHOOSE YOUR FATE</h3>
             <p className="text-slate-400 font-serif italic mb-12">Who takes the floor first? Invoke your luck.</p>
             <div className="grid grid-cols-2 gap-6">
                <button 
                  onClick={() => finalizeInit('HEADS')}
                  className="group relative h-48 border-2 border-slate-900 rounded-2xl flex flex-col items-center justify-center hover:border-[#e2d1a3] transition-all bg-[#110505] glow-gold"
                >
                   <div className="text-5xl mb-4 group-hover:animate-bounce">🪙</div>
                   <span className="pixel-font text-xs parchment-text">HEADS</span>
                </button>
                <button 
                  onClick={() => finalizeInit('TAILS')}
                  className="group relative h-48 border-2 border-slate-900 rounded-2xl flex flex-col items-center justify-center hover:border-[#e2d1a3] transition-all bg-[#110505] glow-gold"
                >
                   <div className="text-5xl mb-4 group-hover:animate-bounce">🛡️</div>
                   <span className="pixel-font text-xs parchment-text">TAILS</span>
                </button>
             </div>
          </div>
      </div>
    );
  }

  if (!state) return null;

  return (
    <div className="h-screen w-full flex flex-col bg-[#050101] text-slate-100 p-2 md:p-6 overflow-hidden relative z-20">
      
      <div className="flex justify-between items-start h-1/3 pt-4 px-4">
        <Avatar type="PLAYER" lives={state.playerLives} maxLives={state.maxLives} isActing={state.turn === 'PLAYER'} />
        <div className="flex flex-col items-center justify-center relative">
            <div className="pixel-font text-2xl text-red-900 opacity-50">VS</div>
            <div className="text-[10px] parchment-text mt-2 uppercase tracking-[0.2em] font-bold">Judicial Chamber</div>
            
            <div className="mt-4 flex flex-col items-center gap-2">
               {lastOutcome && (Date.now() - lastOutcome.timestamp < 2000) && (
                 <div key={lastOutcome.timestamp} className={`pixel-font text-[10px] animate-bounce ${lastOutcome.type === 'LIVE' ? 'text-red-600' : 'text-cyan-400'}`}>
                   {lastOutcome.type}!
                 </div>
               )}
               <div className="flex gap-2">
                  {state.outcomes.map((o, i) => (
                      <div key={i} title={i < state.currentOutcomeIndex ? `Spent: ${o}` : "Chambered"} className={`w-5 h-5 rounded-full border-2 transition-all duration-500 flex items-center justify-center ${i === state.currentOutcomeIndex ? 'border-[#e2d1a3] scale-125 glow-gold shadow-[0_0_15px_rgba(226,209,163,0.3)]' : 'border-slate-900'} ${i < state.currentOutcomeIndex ? (o === 'LIVE' ? 'bg-red-950 border-red-800' : 'bg-slate-950 border-slate-900 opacity-20') : 'bg-neutral-900 border-neutral-800'}`}>
                        {i === state.currentOutcomeIndex && <div className="w-1.5 h-1.5 bg-[#e2d1a3] rounded-full animate-pulse"></div>}
                      </div>
                  ))}
              </div>
              <div className="flex flex-col items-center mt-2">
                <div className="text-[9px] text-slate-600 uppercase pixel-font tracking-tighter">Round {state.round} • {state.currentOutcomeIndex + 1} of 6</div>
                <div className="text-[8px] parchment-text opacity-70 mt-1 uppercase pixel-font tracking-widest">
                  Initial Load: {state.initialLiveCount}L / {state.initialBlankCount}B
                </div>
              </div>
            </div>
        </div>
        <Avatar type="DEALER" lives={state.dealerLives} maxLives={state.maxLives} isActing={state.turn === 'DEALER'} />
      </div>

      <div 
        ref={logContainerRef}
        className="flex-1 my-4 bg-black/80 border border-slate-900 rounded-xl p-4 overflow-y-auto font-serif text-sm shadow-2xl relative custom-scrollbar mahogany-border"
      >
        <div className="sticky top-0 right-0 float-right">
           <div className={`px-3 py-1 rounded-full text-[9px] font-bold border ${state.turn === 'PLAYER' ? 'bg-cyan-950 text-cyan-400 border-cyan-800' : 'bg-red-950 text-red-600 border-red-900'}`}>
              CURRENT: {state.turn}
           </div>
        </div>
        {state.logs.map((log, i) => (
          <div key={i} className={`mb-2 border-l-2 pl-3 py-0.5 border-slate-900 ${log.includes('LIVE') || log.includes('SHOT') ? 'text-red-700 font-bold border-red-900' : log.includes('BLANK') || log.includes('Empty Shot') ? 'text-cyan-800 border-cyan-950' : log.includes('Gun Loaded') ? 'text-yellow-700 italic border-yellow-900' : 'text-slate-500 border-slate-900'}`}>
            <span className="mr-2 opacity-10 text-[8px] pixel-font">#{i+1}</span>
            {log}
          </div>
        ))}
      </div>

      <div className="h-1/4 flex flex-col md:flex-row gap-4 items-center justify-center border-t border-slate-900 pt-4">
        <button disabled={state.turn !== 'PLAYER' || state.isGameOver} onClick={() => processOutcome(state.outcomes[state.currentOutcomeIndex], 'PLAYER')} className="flex-1 w-full max-w-xs py-4 px-6 bg-cyan-950/10 hover:bg-cyan-900/30 disabled:opacity-10 rounded-lg border border-cyan-900 transition-all flex flex-col items-center">
          <span className="font-bold text-cyan-600 uppercase tracking-widest pixel-font text-[9px] mb-1">Self Test</span>
          <span className="text-[10px] text-cyan-900 italic font-serif">Risk -1 Life | Gain Momentum</span>
        </button>

        <button disabled={state.turn !== 'PLAYER' || state.isGameOver} onClick={() => processOutcome(state.outcomes[state.currentOutcomeIndex], 'DEALER')} className="flex-1 w-full max-w-xs py-4 px-6 bg-red-950/10 hover:bg-red-900/30 disabled:opacity-10 rounded-lg border border-red-900 transition-all flex flex-col items-center">
          <span className="font-bold text-red-700 uppercase tracking-widest pixel-font text-[9px] mb-1">Invoke Cross</span>
          <span className="text-[10px] text-red-900 italic font-serif">Attempt -1 Dealer Life</span>
        </button>

        <button disabled={state.turn !== 'PLAYER' || state.isGameOver || state.isItemsDisabled > 0} onClick={() => setShowItemMenu(true)} className="flex-1 w-full max-w-xs py-4 px-6 bg-[#1a0a0a] hover:bg-[#2b1010] disabled:opacity-10 rounded-lg border border-[#3d0c0c] transition-all flex flex-col items-center relative group">
          <span className="font-bold parchment-text uppercase tracking-widest pixel-font text-[9px] mb-1">Inventory</span>
          <span className="text-[10px] text-slate-600 italic font-serif">Stored: {state.playerItems.length}</span>
          {state.playerItems.length > 0 && <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-900 rounded-full text-[8px] flex items-center justify-center text-white border border-red-700">{state.playerItems.length}</div>}
        </button>
      </div>

      {showItemMenu && (
        <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4">
          <div className="bg-[#0c0505] border-2 border-red-950 w-full max-w-2xl rounded-2xl overflow-hidden flex flex-col shadow-2xl">
            <div className="p-4 border-b border-red-950 flex justify-between items-center bg-[#1a0505]">
              <h3 className="pixel-font text-[10px] parchment-text uppercase tracking-widest">Case Inventory</h3>
              <button onClick={() => setShowItemMenu(false)} className="text-red-900 hover:text-red-500 text-2xl px-2">✕</button>
            </div>
            
            <div className="flex-1 p-6 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
              {state.playerItems.length === 0 ? (
                <div className="col-span-full py-12 text-center text-slate-700 italic font-serif">No tools available.</div>
              ) : (
                state.playerItems.map((id, i) => {
                  const item = MASTER_ITEM_POOL[id];
                  const isSelected = confirmItem === id;
                  return (
                    <div 
                      key={`${id}-${i}`}
                      onClick={() => setConfirmItem(id)}
                      className={`group p-4 rounded-xl border-2 transition-all cursor-pointer relative ${isSelected ? 'border-red-600 bg-red-950/20' : 'border-slate-900 bg-[#110505] hover:border-red-900/40 hover:bg-[#1a0a0a]'}`}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className={`font-bold transition-colors text-xs ${isSelected ? 'text-red-500' : 'text-slate-400'}`}>{item.name}</span>
                        <span className="text-[8px] px-2 py-0.5 rounded bg-black text-slate-500 pixel-font tracking-tighter">{item.article}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed mb-2 font-serif italic">{item.effect}</p>
                    </div>
                  );
                })
              )}
            </div>

            {confirmItem && (
              <div className="p-6 bg-red-950/10 border-t border-red-950 animate-in slide-in-from-bottom-2">
                <div className="mb-4">
                  <h4 className="text-[10px] font-bold parchment-text mb-1 pixel-font">{MASTER_ITEM_POOL[confirmItem].article} Insight:</h4>
                  <p className="text-xs italic text-slate-400 font-serif">"{MASTER_ITEM_POOL[confirmItem].legalMeaning}"</p>
                </div>
                <div className="flex gap-4">
                  <button onClick={() => useItem(confirmItem, 'PLAYER')} className="flex-1 py-3 bg-red-900/60 hover:bg-red-800 border border-red-700 rounded-lg font-bold pixel-font text-[10px] uppercase">Invoke</button>
                  <button onClick={() => setConfirmItem(null)} className="flex-1 py-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 rounded-lg font-bold pixel-font text-[10px] uppercase">Shelve</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {(view === 'VICTORY' || view === 'DEFEAT') && (
        <div className="fixed inset-0 bg-[#050101]/95 z-[100] flex flex-col items-center justify-center p-8 text-center animate-in zoom-in-95 duration-500">
            <h2 className={`pixel-font text-5xl mb-8 tracking-tighter ${view === 'VICTORY' ? 'parchment-text shadow-glow' : 'text-red-900'}`}>{view === 'VICTORY' ? 'VINDICATED' : 'DISMISSED'}</h2>
            <p className="text-xl mb-12 max-w-lg leading-relaxed text-slate-500 font-serif italic">{view === 'VICTORY' ? "You survived the trial by invoking constitutional protection with absolute precision." : "The Law is a double-edged sword. You have fallen to procedural finality."}</p>
            <button onClick={() => { localStorage.removeItem(STORAGE_KEY); setView('HOME'); }} className="px-12 py-4 bg-slate-900 hover:bg-white hover:text-black text-[#e2d1a3] border border-slate-700 font-bold rounded-lg transition-all transform hover:scale-110 pixel-font text-xs">EXIT CHAMBER</button>
        </div>
      )}
    </div>
  );
};

export default App;
