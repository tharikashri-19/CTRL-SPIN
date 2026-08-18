import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { api } from '../../services/api';
import { Game } from '../../types';
import { Gamepad2, Edit2, Check, X, Brain, Code, Puzzle, Zap } from 'lucide-react';

export const AdminGamesPage: React.FC = () => {
  const [games, setGames] = useState<Game[]>([]);
  const [editingGameId, setEditingGameId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchGames = async () => {
    try {
      setLoading(true);
      const data = await api.getGames();
      setGames(data);
    } catch (e) {
      console.error('Failed to load games:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGames();
  }, []);

  const handleUpdateGame = async (id: number) => {
    if (!editingName.trim()) return;
    try {
      await api.updateGame(id, { gameName: editingName.trim() });
      setEditingGameId(null);
      fetchGames();
    } catch (err: any) {
      alert(err.message || 'Failed to update game.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar />

      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        <AdminSidebar />

        <main className="flex-1 p-6 space-y-6">
          
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-pink-400 font-bold">
                GAME MANAGEMENT
              </span>
              <h1 className="text-3xl font-black text-white">
                COMPETITION GAMES (4 GAMES)
              </h1>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {games.map((game, index) => (
              <div
                key={game.id}
                className="p-6 rounded-2xl glass-panel border-cyan-500/20 flex items-center justify-between gap-4"
              >
                {editingGameId === game.id ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-cyan-400 text-white font-bold"
                      autoFocus
                    />
                    <button
                      onClick={() => handleUpdateGame(game.id)}
                      className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400"
                    >
                      <Check className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setEditingGameId(null)}
                      className="p-2 rounded-xl bg-slate-800 text-slate-400"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-4">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-slate-950 font-mono text-lg shadow-[0_0_15px_rgba(0,240,255,0.4)]"
                      style={{ backgroundColor: game.color || '#00f0ff' }}
                    >
                      #{index + 1}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-xl text-white">
                        {game.game_name}
                      </h3>
                      <span className="text-xs font-mono text-slate-400">
                        Icon: {game.icon || 'gamepad'}
                      </span>
                    </div>
                  </div>
                )}

                {editingGameId !== game.id && (
                  <button
                    onClick={() => {
                      setEditingGameId(game.id);
                      setEditingName(game.game_name);
                    }}
                    className="btn-neon-outline text-xs flex items-center gap-1.5"
                  >
                    <Edit2 className="w-4 h-4" /> EDIT
                  </button>
                )}
              </div>
            ))}
          </div>

        </main>
      </div>
    </div>
  );
};
