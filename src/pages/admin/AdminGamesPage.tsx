import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { api } from '../../services/api';
import { Game } from '../../types';
import { Gamepad2, Edit2, Check, X, Brain, Code, Puzzle, Zap, Sparkles } from 'lucide-react';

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
          
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-[#4285F4] font-bold">
                GAME MANAGEMENT
              </span>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                COMPETITION GAMES (4 GDG GAMES)
              </h1>
              <p className="text-slate-500 text-sm font-sans mt-1">
                Customize titles and icons for the four competition challenges displayed on the wheel and team pages.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {games.map((game, index) => (
              <div
                key={game.id}
                className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between gap-4 transition-all hover:shadow-md"
              >
                {editingGameId === game.id ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 border border-[#4285F4] text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-[#4285F4]/30"
                      autoFocus
                    />
                    <button
                      onClick={() => handleUpdateGame(game.id)}
                      className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-100"
                    >
                      <Check className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setEditingGameId(null)}
                      className="p-2.5 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-4">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-white font-mono text-lg shadow-sm"
                      style={{ backgroundColor: game.color || '#4285F4' }}
                    >
                      #{index + 1}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-xl text-slate-900">
                        {game.game_name}
                      </h3>
                      <span className="text-xs font-mono font-bold text-slate-400">
                        Icon: {game.icon || 'gamepad'} · Color: <span style={{ color: game.color }}>{game.color}</span>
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
                    className="btn-gdg-outline text-xs flex items-center gap-1.5 py-2 px-3"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> EDIT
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
