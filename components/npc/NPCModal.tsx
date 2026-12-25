'use client';

import React, { useState, useRef, useEffect } from 'react';
import { NPCData, WorldBlueprint, MissionData, ChatHistoryItem } from '@/types/world';
import { soundEngine } from '@/lib/world/audio';
import {
  X,
  Send,
  Heart,
  Briefcase,
  Target,
  History,
  Bot,
  Compass,
} from 'lucide-react';

interface NPCModalProps {
  npc: NPCData;
  world: WorldBlueprint;
  onClose: () => void;
  onUpdateNPC: (updatedNPC: NPCData) => void;
  onGrantMission?: (mission: MissionData) => void;
}

export const NPCModal: React.FC<NPCModalProps> = ({
  npc,
  world,
  onClose,
  onUpdateNPC,
  onGrantMission,
}) => {
  const [messages, setMessages] = useState<ChatHistoryItem[]>(() =>
    npc.chatHistory && npc.chatHistory.length > 0
      ? npc.chatHistory
      : [
          {
            sender: 'npc',
            text: npc.initialDialogue,
            time: world.environment.timeClock,
          },
        ]
  );
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [relationship, setRelationship] = useState(npc.relationshipScore);
  const [newlyGrantedMission, setNewlyGrantedMission] = useState<MissionData | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, newlyGrantedMission]);

  const quickPrompts = [
    'Do you have any missions or work for me?',
    'How is business in this weather?',
    'What is happening around the city?',
    'Tell me about the orbital tether & bikes.',
  ];

  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = (customPrompt || inputText).trim();
    if (!textToSend || isLoading) return;

    soundEngine.playInteractBlip();

    const playerMsg: ChatHistoryItem = {
      sender: 'player',
      text: textToSend,
      time: world.environment.timeClock,
    };
    const withPlayer = [...messages, playerMsg];
    setMessages(withPlayer);
    setInputText('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/ai/npc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          npc,
          playerMessage: textToSend,
          context: {
            worldName: world.worldName,
            biome: world.environment.biome,
            weather: world.environment.weather,
            timeOfDay: world.environment.timeOfDay,
            timeClock: world.environment.timeClock,
          },
        }),
      });

      const data = await res.json();
      const reply = data.response || "I hear the ocean calling... let's talk more soon.";
      const deltaRel = typeof data.relationshipChange === 'number' ? data.relationshipChange : 1;
      const newRel = Math.max(-100, Math.min(100, relationship + deltaRel));
      setRelationship(newRel);

      soundEngine.playInteractBlip();

      const npcReply: ChatHistoryItem = {
        sender: 'npc',
        text: reply,
        time: world.environment.timeClock,
      };
      const updatedChat = [...withPlayer, npcReply].slice(-20);
      setMessages(updatedChat);

      if (data.grantedMission && onGrantMission) {
        setNewlyGrantedMission(data.grantedMission);
        soundEngine.playBeaconScanSound();
        onGrantMission(data.grantedMission);
      }

      const updatedMemories = [...(npc.memories || [])];
      if (data.newMemorySummary) {
        updatedMemories.unshift({
          id: `mem-${Date.now()}`,
          timestamp: world.environment.timeClock,
          importance: data.grantedMission ? 'high' : 'medium',
          summary: data.newMemorySummary,
        });
      }

      onUpdateNPC({
        ...npc,
        relationshipScore: newRel,
        memories: updatedMemories.slice(0, 6),
        chatHistory: updatedChat,
      });
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'npc',
          text: 'The communication link suffered atmospheric static. Could you repeat that?',
          time: world.environment.timeClock,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-in">
      <div className="relative w-full max-w-2xl bg-slate-950/95 border border-cyan-500/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[86vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/10 bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900">
          <div className="flex items-center space-x-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-950 font-black text-lg shadow-lg border border-white/20"
              style={{ backgroundColor: npc.color || '#f59e0b' }}
            >
              {npc.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-white tracking-wide">{npc.name}</h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-950 text-cyan-300 border border-cyan-800">
                  {npc.occupation}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{npc.personality}</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-slate-900 border border-pink-500/30 text-pink-400 text-xs font-mono">
              <Heart className="w-3.5 h-3.5 fill-pink-500/20" />
              <span>Affinity: {relationship}</span>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Goal & Activity */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 bg-slate-900/60 border-b border-white/5 text-[11px] font-mono text-slate-300">
          <div className="flex items-center space-x-1.5">
            <Target className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            <span className="text-slate-400">Goal:</span>
            <span className="truncate">{npc.goal}</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Briefcase className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
            <span className="text-slate-400">Activity:</span>
            <span className="truncate">{npc.currentActivity}</span>
          </div>
        </div>

        {/* Persistent Memory Recall */}
        {npc.memories && npc.memories.length > 0 && (
          <div className="px-4 py-1.5 bg-cyan-950/30 border-b border-cyan-900/40 flex items-center space-x-2 text-[11px] font-mono text-cyan-300">
            <History className="w-3 h-3 text-cyan-400 flex-shrink-0" />
            <span className="text-cyan-400/70 font-semibold">Latest Memory:</span>
            <span className="truncate">{npc.memories[0].summary}</span>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[220px]">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${m.sender === 'player' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed ${
                  m.sender === 'player'
                    ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-br-none shadow-lg'
                    : 'bg-slate-900 border border-white/10 text-slate-200 rounded-bl-none shadow-md'
                }`}
              >
                {m.text}
              </div>
              <span className="text-[10px] font-mono text-slate-500 mt-1 px-1">
                {m.sender === 'player' ? 'YOU' : npc.name.toUpperCase()} • {m.time}
              </span>
            </div>
          ))}

          {newlyGrantedMission && (
            <div className="p-3 rounded-xl bg-cyan-950/50 border border-cyan-400/50 flex items-center justify-between text-xs font-mono text-cyan-200 animate-in">
              <div className="flex items-center space-x-2.5">
                <Compass className="w-4 h-4 text-cyan-400 animate-spin" style={{ animationDuration: '6s' }} />
                <div>
                  <div className="font-bold text-white">
                    NEW 3D BEACON DEPLOYED: {newlyGrantedMission.title}
                  </div>
                  <div className="text-[11px] text-cyan-300">
                    Reward: +{newlyGrantedMission.rewardCredits} CR • Follow the glowing pillar on your radar!
                  </div>
                </div>
              </div>
            </div>
          )}

          {isLoading && (
            <div className="flex items-center space-x-2 text-cyan-400 text-xs font-mono py-2">
              <Bot className="w-4 h-4 animate-spin" />
              <span>{npc.name} is thinking...</span>
            </div>
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* Quick Chips */}
        <div className="px-4 py-2 border-t border-white/5 bg-slate-950/70 flex flex-wrap gap-1.5">
          {quickPrompts.map((qp, i) => (
            <button
              key={i}
              onClick={() => handleSendMessage(qp)}
              disabled={isLoading}
              className="text-[11px] px-2.5 py-1 rounded-full bg-slate-900 hover:bg-cyan-950 border border-white/10 hover:border-cyan-500/40 text-slate-300 hover:text-cyan-200 transition-colors"
            >
              &ldquo;{qp}&rdquo;
            </button>
          ))}
        </div>

        {/* Input */}
        <div className="p-3 bg-slate-900 border-t border-white/10 flex items-center space-x-2">
          <input
            autoFocus
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder={`Speak to ${npc.name}... (ask for a mission to unlock a 3D contract!)`}
            className="flex-1 bg-slate-950 border border-white/10 focus:border-cyan-400 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 outline-none font-sans"
            disabled={isLoading}
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={!inputText.trim() || isLoading}
            className="p-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-slate-950 font-bold transition-all shadow-md"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
