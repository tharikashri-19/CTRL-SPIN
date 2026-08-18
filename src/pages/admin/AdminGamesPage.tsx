import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { api } from '../../services/api';
import { Game } from '../../types';
import {
  Gamepad2,
  Edit2,
  Check,
  X,
  Plus,
  Trash2,
  Power,
  AlertCircle,
  Sparkles,
  Info
} from 'lucide-react';

const GDG_COLORS = [
  { name: 'Google Blue', hex: '#4285F4' },
  { name: 'Google Red', hex: '#EA4335' },
  { name: 'Google Yellow', hex: '#FBBC04' },
  { name: 'Google Green', hex: '#34A853' }
];

const ICONS = ['brain', 'code', 'puzzle', 'zap', 'gamepad', 'trophy'];

export const AdminGamesPage: React.FC = () => {
  const [games, setGames] = useState<Game[]>([]);
  const [editingGameId, setEditingGameId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingColor, setEditingColor] = useState('#4285F4');
  const [editingIcon, setEditingIcon] = useState('brain');

  const [showAddModal, setShowAddModal] = useState(false);
  const [newGameName, setNewGameName] = useState('');
  const [newGameColor, setNewGameColor] = useState('#4285F4');
  const [newGameIcon, setNewGameIcon] = useState('brain');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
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

  const activeGames = games.filter(g => (g as any).is_active !== 0);

  const handleCreateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGameName.trim()) return;

    if (activeGames.length >= 4) {
      setErrorMsg('Maximum 4 games allowed for the competition wheel.');
      return;
    }

    try {
      setErrorMsg(null);
      await api.createGame({
        gameName: newGameName.trim(),
        color: newGameColor,
        icon: newGameIcon
      });
      setNewGameName('');
      setShowAddModal(false);
      setSuccessMsg('Game added successfully.');
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchGames();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to add game.');
    }
  };

  const handleUpdateGame = async (id: number) => {
    if (!editingName.trim()) return;
    try {
      setErrorMsg(null);
      await api.updateGame(id, {
        gameName: editingName.trim(),
        color: editingColor,
        icon: editingIcon
      });
      setEditingGameId(null);
      setSuccessMsg('Game updated successfully.');
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchGames();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update game.');
    }
  };

  const handleToggleActive = async (game: any) => {
    const nextState = game.is_active === 0 ? 1 : 0;
    if (nextState === 0 && activeGames.length <= 2) {
      setErrorMsg('Cannot reduce below 2 active games. The competition wheel requires at least 2 challenges.');
      return;
    }
    if (nextState === 1 && activeGames.length >= 4) {
      setErrorMsg('Maximum 4 active games allowed.');
      return;
    }

    try {
      setErrorMsg(null);
      await api.updateGame(game.id, { isActive: nextState });
      setSuccessMsg(nextState === 1 ? `"${game.game_name}" activated on wheel.` : `"${game.game_name}" deactivated from wheel.`);
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchGames();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to toggle game.');
    }
  };

  const handleDeleteGame = async (id: number, name: string) => {
    if (activeGames.length <= 2) {
      setErrorMsg('Cannot reduce games below 2. At least 2 challenges are required for the competition wheel.');
      return;
    }

    if (!window.confirm(`Are you sure you want to remove "${name}" from the competition wheel?`)) {
      return;
    }

    try {
      setErrorMsg(null);
      await api.deleteGame(id);
      setSuccessMsg(`"${name}" removed successfully.`);
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchGames();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to remove game.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar />

      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row">
        <AdminSidebar />

        <main className="flex-1 p-4 sm:p-6 space-y-6">
          
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-4 gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-widest text-[#4285F4] font-bold">
                  GAME MANAGEMENT
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#4285F4] border border-blue-200 text-xs font-mono font-black">
                  {activeGames.length} / 4 MAX ACTIVE
                </span>
              </div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight mt-1">
                COMPETITION CHALLENGES
              </h1>
              <p className="text-slate-500 text-sm font-sans mt-1">
                Configure between 2 and 4 active games for the competition spin wheel.
              </p>
            </div>

            {/* Add Game Button */}
            {activeGames.length < 4 ? (
              <button
                onClick={() => {
                  setNewGameColor(GDG_COLORS[activeGames.length % GDG_COLORS.length].hex);
                  setShowAddModal(true);
                }}
                className="btn-gdg-blue flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                ADD GAME ({activeGames.length}/4)
              </button>
            ) : (
              <div className="px-4 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-xs font-mono font-bold flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[#34A853]" /> 4 OF 4 MAX GAMES REACHED
              </div>
            )}
          </div>

          {/* Alerts */}
          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2 font-bold">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2 font-bold">
              <Check className="w-5 h-5 flex-shrink-0 text-[#34A853]" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Quick Rules Callout */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between text-xs text-slate-600 gap-3">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-[#4285F4] flex-shrink-0" />
              <span>
                <strong>Wheel Flexibility:</strong> You can reduce games down to <strong>2 minimum</strong> or add up to <strong>4 maximum</strong>. The spin wheel automatically adapts its slices.
              </span>
            </div>
          </div>

          {/* Games Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {games.map((game, index) => {
              const isActive = (game as any).is_active !== 0;

              return (
                <div
                  key={game.id}
                  className={`p-6 rounded-2xl bg-white border-2 shadow-sm flex flex-col justify-between gap-4 transition-all hover:shadow-md ${
                    isActive ? 'border-slate-200' : 'border-dashed border-slate-300 opacity-60'
                  }`}
                >
                  {editingGameId === game.id ? (
                    <div className="space-y-3 flex-1">
                      <div>
                        <label className="text-[11px] font-mono uppercase font-bold text-slate-400 block mb-1">
                          Game Title
                        </label>
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-[#4285F4] text-slate-900 font-bold focus:outline-none"
                          autoFocus
                        />
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <label className="text-[11px] font-mono uppercase font-bold text-slate-400 block mb-1">
                            Theme Color
                          </label>
                          <div className="flex gap-1.5">
                            {GDG_COLORS.map(c => (
                              <button
                                key={c.hex}
                                type="button"
                                onClick={() => setEditingColor(c.hex)}
                                className={`w-7 h-7 rounded-lg border-2 ${
                                  editingColor === c.hex ? 'border-slate-900 scale-110' : 'border-transparent'
                                }`}
                                style={{ backgroundColor: c.hex }}
                                title={c.name}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="flex gap-1.5 pt-4">
                          <button
                            onClick={() => handleUpdateGame(game.id)}
                            className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 font-bold text-xs flex items-center gap-1"
                          >
                            <Check className="w-4 h-4" /> Save
                          </button>
                          <button
                            onClick={() => setEditingGameId(null)}
                            className="p-2.5 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200 text-xs"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-white font-mono text-lg shadow-sm"
                          style={{ backgroundColor: game.color || '#4285F4' }}
                        >
                          #{index + 1}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-extrabold text-xl text-slate-900">
                              {game.game_name}
                            </h3>
                            {!isActive && (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-mono font-bold">
                                Inactive
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-mono font-bold text-slate-400 block mt-0.5">
                            Icon: {game.icon || 'gamepad'} · Color: <span style={{ color: game.color }}>{game.color}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {/* Edit Button */}
                        <button
                          onClick={() => {
                            setEditingGameId(game.id);
                            setEditingName(game.game_name);
                            setEditingColor(game.color || '#4285F4');
                            setEditingIcon(game.icon || 'brain');
                          }}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all"
                          title="Edit Game"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>

                        {/* Toggle Active / Inactive */}
                        <button
                          onClick={() => handleToggleActive(game)}
                          className={`p-2 rounded-xl transition-all ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                          }`}
                          title={isActive ? 'Deactivate from Wheel' : 'Activate on Wheel'}
                        >
                          <Power className="w-4 h-4" />
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => handleDeleteGame(game.id, game.game_name)}
                          className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-all"
                          title="Delete / Remove Game"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add Game Modal */}
          {showAddModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-xs font-mono uppercase text-[#4285F4] font-bold">WHEEL CUSTOMIZATION</span>
                    <h3 className="text-xl font-black text-slate-900">
                      ADD CHALLENGE ({activeGames.length + 1}/4)
                    </h3>
                  </div>
                  <button
                    onClick={() => setShowAddModal(false)}
                    className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleCreateGame} className="space-y-4">
                  <div>
                    <label className="block text-xs font-mono font-bold uppercase text-slate-500 mb-1.5">
                      CHALLENGE TITLE
                    </label>
                    <input
                      type="text"
                      value={newGameName}
                      onChange={(e) => setNewGameName(e.target.value)}
                      placeholder="e.g. Debugging Relay"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-[#4285F4]/30"
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono font-bold uppercase text-slate-500 mb-1.5">
                      GDG THEME COLOR
                    </label>
                    <div className="flex gap-2">
                      {GDG_COLORS.map(c => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setNewGameColor(c.hex)}
                          className={`flex-1 py-2.5 rounded-xl border-2 font-bold text-xs flex items-center justify-center text-white shadow-sm transition-all ${
                            newGameColor === c.hex ? 'border-slate-900 ring-2 ring-slate-900/20 scale-105' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        >
                          {c.name.split(' ')[1]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 flex gap-3">
                    <button
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 btn-gdg-blue py-2.5 rounded-xl text-sm"
                    >
                      Add Challenge
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
};
