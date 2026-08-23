import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { GDGLoadingAnimation } from '../../components/common/GDGLoadingAnimation';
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
  Info,
  Brain,
  Code,
  Puzzle,
  Zap,
  Trophy,
  Flame,
  Target,
  Rocket,
  Lock,
  ShieldAlert,
  Users,
  Disc,
  Clock,
  ChevronRight,
  Dices,
  Image,
  Camera,
  PenTool,
  Pencil,
  BookOpen,
  Scroll
} from 'lucide-react';

const GDG_COLORS = [
  { name: 'Google Blue', hex: '#4285F4' },
  { name: 'Google Red', hex: '#EA4335' },
  { name: 'Google Yellow', hex: '#FBBC04' },
  { name: 'Google Green', hex: '#34A853' }
];

export const PREDEFINED_ICONS = [
  { id: 'dice', name: 'Dice', Icon: Dices },
  { id: 'photo', name: 'Photo', Icon: Image },
  { id: 'camera', name: 'Camera', Icon: Camera },
  { id: 'pen', name: 'Pen', Icon: PenTool },
  { id: 'pencil', name: 'Pencil', Icon: Pencil },
  { id: 'story', name: 'Story', Icon: BookOpen },
  { id: 'scroll', name: 'Scroll', Icon: Scroll },
  { id: 'brain', name: 'Brain', Icon: Brain },
  { id: 'code', name: 'Code', Icon: Code },
  { id: 'puzzle', name: 'Puzzle', Icon: Puzzle },
  { id: 'zap', name: 'Lightning', Icon: Zap },
  { id: 'gamepad', name: 'Gamepad', Icon: Gamepad2 },
  { id: 'trophy', name: 'Trophy', Icon: Trophy },
  { id: 'flame', name: 'Flame', Icon: Flame },
  { id: 'target', name: 'Target', Icon: Target },
  { id: 'sparkles', name: 'Sparkles', Icon: Sparkles },
  { id: 'rocket', name: 'Rocket', Icon: Rocket }
];

export const AdminGamesPage: React.FC = () => {
  const [games, setGames] = useState<Game[]>([]);
  const [eventStatus, setEventStatus] = useState<string>('READY');
  const [editingGameId, setEditingGameId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingColor, setEditingColor] = useState('#4285F4');
  const [editingIcon, setEditingIcon] = useState('brain');

  // Assigned Teams Modal State
  const [selectedGameForTeams, setSelectedGameForTeams] = useState<Game | null>(null);
  const [gameTeamsData, setGameTeamsData] = useState<any | null>(null);
  const [loadingGameTeams, setLoadingGameTeams] = useState<boolean>(false);
  const [selectedRoundFilter, setSelectedRoundFilter] = useState<number | 'ALL'>('ALL');

  const [showAddModal, setShowAddModal] = useState(false);
  const [newGameName, setNewGameName] = useState('');
  const [newGameColor, setNewGameColor] = useState('#4285F4');
  const [newGameIcon, setNewGameIcon] = useState('brain');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchGamesAndStatus = async () => {
    try {
      setLoading(true);
      const [gamesData, statusData] = await Promise.all([
        api.getGames(),
        api.getEventStatus()
      ]);
      setGames(gamesData);
      setEventStatus(statusData.event?.status || 'READY');
    } catch (e) {
      console.error('Failed to load games:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenGameTeams = async (game: Game) => {
    setSelectedGameForTeams(game);
    setSelectedRoundFilter('ALL');
    setLoadingGameTeams(true);
    try {
      const data = await api.getGameTeams(game.id);
      setGameTeamsData(data);
    } catch (err: any) {
      setErrorMsg('Failed to load teams for this game.');
    } finally {
      setLoadingGameTeams(false);
    }
  };

  useEffect(() => {
    fetchGamesAndStatus();
  }, []);

  const activeGames = games.filter(g => (g as any).is_active !== 0);
  const isLocked = eventStatus !== 'READY';

  const handleCreateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) {
      setErrorMsg('Cannot add games after the competition has started. Reset event in Settings to modify.');
      return;
    }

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
      setNewGameIcon('brain');
      setShowAddModal(false);
      setSuccessMsg('Game added successfully.');
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchGamesAndStatus();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to add game.');
    }
  };

  const handleUpdateGame = async (id: number) => {
    if (isLocked) {
      setErrorMsg('Cannot edit games after the competition has started.');
      return;
    }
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
      fetchGamesAndStatus();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update game.');
    }
  };

  const handleToggleActive = async (game: any) => {
    if (isLocked) {
      setErrorMsg('Cannot change active games after the competition has started.');
      return;
    }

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
      fetchGamesAndStatus();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to toggle game.');
    }
  };

  const handleDeleteGame = async (id: number, name: string) => {
    if (isLocked) {
      setErrorMsg('Cannot delete games after the competition has started.');
      return;
    }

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
      fetchGamesAndStatus();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to remove game.');
    }
  };

  const getGameIconComponent = (iconId?: string) => {
    if (!iconId) return Gamepad2;
    const lower = iconId.toLowerCase().trim();
    if (lower === 'dice' || lower === 'dices') return Dices;
    if (lower === 'photo' || lower === 'picture' || lower === 'image') return Image;
    if (lower === 'camera') return Camera;
    if (lower === 'pen' || lower === 'pentool') return PenTool;
    if (lower === 'pencil') return Pencil;
    if (lower === 'story' || lower === 'book' || lower === 'bookopen') return BookOpen;
    if (lower === 'scroll') return Scroll;
    const found = PREDEFINED_ICONS.find(i => i.id === lower);
    return found ? found.Icon : Gamepad2;
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar />

      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row">
        <AdminSidebar />

        <main className="flex-1 p-4 sm:p-6 space-y-6">
          {loading ? (
            <GDGLoadingAnimation
              message="LOADING COMPETITION GAMES..."
              subMessage="Fetching challenge types, wheel configs and team allocations..."
              fullScreen={false}
              size={130}
            />
          ) : (
            <>
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-4 gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono uppercase tracking-widest text-[#4285F4] font-bold">
                      GAME CONFIGURATION
                    </span>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#4285F4] border border-blue-200 text-xs font-mono font-black">
                  {activeGames.length} / 4 MAX ACTIVE
                </span>
                {isLocked && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 text-xs font-mono font-bold flex items-center gap-1">
                    <Lock className="w-3 h-3 text-amber-600" /> LOCKED (LIVE EVENT)
                  </span>
                )}
              </div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight mt-1">
                COMPETITION CHALLENGES
              </h1>
              <p className="text-slate-500 text-sm font-sans mt-1">
                Configure between 2 and 4 active games for the competition spin wheel with custom icons and theme colors.
              </p>
            </div>

            {/* Add Game Button */}
            {!isLocked ? (
              activeGames.length < 4 ? (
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
              )
            ) : (
              <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-mono font-bold flex items-center gap-2 shadow-sm">
                <Lock className="w-4 h-4 text-amber-600" /> GAMES LOCKED (EVENT ACTIVE)
              </div>
            )}
          </div>

          {/* Locked Event Notice Banner */}
          {isLocked && (
            <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold flex-shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-amber-900 text-sm">
                    Game Configurations Are Locked
                  </h4>
                  <p className="text-xs text-amber-800 font-sans mt-0.5">
                    The event is currently in progress (Status: <strong>{eventStatus}</strong>). Games cannot be added, edited, or removed once the competition starts. To modify games, reset the competition in Settings.
                  </p>
                </div>
              </div>
            </div>
          )}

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
                <strong>Wheel Flexibility:</strong> Choose from <strong>{PREDEFINED_ICONS.length} visual icons</strong> (Dice, Photo, Pen, Story, Brain, Code, Puzzle, etc.). The spin wheel automatically balances slices for 2, 3, or 4 active challenges.
              </span>
            </div>
          </div>

          {/* Games Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {games.map((game, index) => {
              const isActive = (game as any).is_active !== 0;
              const GameIcon = getGameIconComponent(game.icon);

              return (
                <div
                  key={game.id}
                  className={`p-4 sm:p-6 rounded-2xl bg-white border-2 shadow-sm flex flex-col justify-between gap-4 transition-all hover:shadow-md ${
                    isActive ? 'border-slate-200' : 'border-dashed border-slate-300 opacity-60'
                  }`}
                >
                  {editingGameId === game.id ? (
                    <div className="space-y-4 flex-1">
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

                      {/* Visual Predefined Icons Picker (Edit Mode) */}
                      <div>
                        <label className="text-[11px] font-mono uppercase font-bold text-slate-400 block mb-1.5">
                          Select Visual Icon ({PREDEFINED_ICONS.length} Options)
                        </label>
                        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-48 overflow-y-auto p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                          {PREDEFINED_ICONS.map(({ id, name, Icon }) => {
                            const isSelected = editingIcon === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => setEditingIcon(id)}
                                className={`p-2 rounded-xl border-2 flex flex-col items-center justify-center gap-1 transition-all ${
                                  isSelected
                                    ? 'border-[#4285F4] bg-blue-50 text-[#4285F4] ring-2 ring-[#4285F4]/30 scale-105 shadow-sm'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100'
                                }`}
                                title={name}
                              >
                                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                                <span className="text-[9px] font-mono font-bold truncate max-w-full">
                                  {name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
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
                    <div className="space-y-3">
                      <div className="flex items-start sm:items-center justify-between gap-2.5 sm:gap-4">
                        <div
                          onClick={() => handleOpenGameTeams(game)}
                          className="flex items-center gap-3 sm:gap-4 cursor-pointer flex-1 min-w-0 group"
                          title="Click to view teams assigned across rounds"
                        >
                          <div
                            className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl flex items-center justify-center text-white shadow-md p-2.5 sm:p-3 group-hover:scale-105 transition-transform flex-shrink-0"
                            style={{ backgroundColor: game.color || '#4285F4' }}
                          >
                            <GameIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                              <h3 className="font-extrabold text-base sm:text-xl text-slate-900 group-hover:text-[#4285F4] transition-colors truncate">
                                {game.game_name}
                              </h3>
                              {!isActive && (
                                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-mono font-bold whitespace-nowrap">
                                  Inactive
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-mono font-bold text-slate-400 mt-0.5 flex-wrap">
                              <span className="flex items-center gap-1">
                                <GameIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5" style={{ color: game.color }} />
                                {PREDEFINED_ICONS.find(i => i.id === game.icon)?.name || game.icon || 'Gamepad'}
                              </span>
                              <span>·</span>
                              <span className="flex items-center gap-1">
                                <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: game.color }} />
                                {game.color}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Action Buttons (Disabled when locked) */}
                        {!isLocked ? (
                          <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
                            {/* Edit Button */}
                            <button
                              onClick={() => {
                                setEditingGameId(game.id);
                                setEditingName(game.game_name);
                                setEditingColor(game.color || '#4285F4');
                                setEditingIcon(game.icon || 'brain');
                              }}
                              className="p-1.5 sm:p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all"
                              title="Edit Game"
                            >
                              <Edit2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </button>

                            {/* Toggle Active / Inactive */}
                            <button
                              onClick={() => handleToggleActive(game)}
                              className={`p-1.5 sm:p-2 rounded-xl transition-all ${
                                isActive
                                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                              }`}
                              title={isActive ? 'Deactivate from Wheel' : 'Activate on Wheel'}
                            >
                              <Power className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </button>

                            {/* Delete Button */}
                            <button
                              onClick={() => handleDeleteGame(game.id, game.game_name)}
                              className="p-1.5 sm:p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-all"
                              title="Delete / Remove Game"
                            >
                              <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="px-2 sm:px-2.5 py-1 rounded-xl bg-slate-100 text-slate-400 text-[10px] sm:text-xs font-mono font-bold flex items-center gap-1 flex-shrink-0">
                            <Lock className="w-3 h-3" /> Locked
                          </span>
                        )}
                      </div>

                      {/* View Assigned Teams Quick Link */}
                      <button
                        type="button"
                        onClick={() => handleOpenGameTeams(game)}
                        className="w-full pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 text-xs font-mono font-bold text-[#4285F4] hover:text-[#3367d6] transition-colors group text-left"
                      >
                        <span className="flex items-center gap-1.5 text-[11px] sm:text-xs truncate">
                          <Users className="w-3.5 h-3.5 text-[#4285F4] flex-shrink-0" />
                          <span className="truncate">View Assigned Teams & Round Scores</span>
                        </span>
                        <span className="self-end sm:self-auto px-2.5 py-1 rounded-lg bg-blue-50 group-hover:bg-blue-100 text-[#4285F4] text-[10px] sm:text-[11px] font-mono font-extrabold flex items-center gap-1 transition-colors whitespace-nowrap">
                          Rounds View <ChevronRight className="w-3.5 h-3.5 flex-shrink-0" />
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add Game Modal with Visual Predefined Icons */}
          {showAddModal && !isLocked && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-xs font-mono uppercase text-[#4285F4] font-bold">WHEEL CUSTOMIZATION</span>
                    <h3 className="text-xl sm:text-2xl font-black text-slate-900">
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
                  {/* Game Name */}
                  <div>
                    <label className="block text-xs font-mono font-bold uppercase text-slate-500 mb-1.5">
                      CHALLENGE TITLE
                    </label>
                    <input
                      type="text"
                      value={newGameName}
                      onChange={(e) => setNewGameName(e.target.value)}
                      placeholder="e.g. Code Debugging Relay"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-[#4285F4]/30"
                      autoFocus
                    />
                  </div>

                  {/* Predefined Visual Icons Selection Grid */}
                  <div>
                    <label className="block text-xs font-mono font-bold uppercase text-slate-500 mb-1.5">
                      SELECT CHALLENGE ICON ({PREDEFINED_ICONS.length} VISUAL OPTIONS)
                    </label>
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-48 overflow-y-auto p-3 bg-slate-50 rounded-2xl border border-slate-200">
                      {PREDEFINED_ICONS.map(({ id, name, Icon }) => {
                        const isSelected = newGameIcon === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setNewGameIcon(id)}
                            className={`p-2 sm:p-2.5 rounded-xl border-2 flex flex-col items-center justify-center gap-1 transition-all ${
                              isSelected
                                ? 'border-[#4285F4] bg-white text-[#4285F4] ring-2 ring-[#4285F4]/30 scale-105 shadow-md'
                                : 'border-transparent bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100/80'
                            }`}
                            title={name}
                          >
                            <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                            <span className="text-[9px] sm:text-[10px] font-mono font-bold truncate max-w-full">
                              {name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Color Selection */}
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
                      className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 btn-gdg-blue py-3 rounded-xl text-sm font-black shadow-md"
                    >
                      Add Challenge
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Assigned Teams by Round Breakdown Modal */}
          {selectedGameForTeams && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
              <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
                
                {/* Modal Header */}
                <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-13 h-13 rounded-2xl flex items-center justify-center text-white shadow-md p-3 flex-shrink-0"
                      style={{ backgroundColor: selectedGameForTeams.color || '#4285F4' }}
                    >
                      {React.createElement(getGameIconComponent(selectedGameForTeams.icon), { className: "w-6 h-6 text-white" })}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] sm:text-xs font-mono uppercase text-[#4285F4] font-bold">
                          GAME ROUND ASSIGNMENTS
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-full text-white text-[10px] font-mono font-bold"
                          style={{ backgroundColor: selectedGameForTeams.color || '#4285F4' }}
                        >
                          {selectedGameForTeams.game_name}
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                        Assigned Teams & Round Scores
                      </h3>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedGameForTeams(null);
                      setGameTeamsData(null);
                    }}
                    className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Round Filter Tabs */}
                {gameTeamsData?.rounds && gameTeamsData.rounds.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b border-slate-100">
                    <button
                      type="button"
                      onClick={() => setSelectedRoundFilter('ALL')}
                      className={`px-3.5 py-1.5 rounded-xl font-bold text-xs font-mono transition-all flex-shrink-0 ${
                        selectedRoundFilter === 'ALL'
                          ? 'bg-[#4285F4] text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      All Rounds ({gameTeamsData.totalAssignedCount} Teams)
                    </button>
                    {gameTeamsData.rounds.map((r: any) => (
                      <button
                        key={r.roundId}
                        type="button"
                        onClick={() => setSelectedRoundFilter(r.roundNumber)}
                        className={`px-3.5 py-1.5 rounded-xl font-bold text-xs font-mono transition-all flex-shrink-0 ${
                          selectedRoundFilter === r.roundNumber
                            ? 'bg-[#4285F4] text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        Round {r.roundNumber} ({r.teams.length})
                      </button>
                    ))}
                  </div>
                )}

                {/* Modal Content / Round Groups */}
                <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                  {loadingGameTeams ? (
                    <div className="p-12 text-center space-y-3">
                      <Disc className="w-8 h-8 text-[#4285F4] animate-spin-slow mx-auto" />
                      <p className="text-sm font-mono text-slate-500">Loading round allocation history...</p>
                    </div>
                  ) : !gameTeamsData || gameTeamsData.rounds.length === 0 || gameTeamsData.totalAssignedCount === 0 ? (
                    <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
                      <Users className="w-8 h-8 text-slate-400 mx-auto" />
                      <h4 className="font-bold text-slate-700">No teams assigned yet</h4>
                      <p className="text-xs text-slate-400 font-sans">
                        Teams will appear here once allocated to this challenge during live wheel spins in each round.
                      </p>
                    </div>
                  ) : (
                    gameTeamsData.rounds
                      .filter((r: any) => selectedRoundFilter === 'ALL' || selectedRoundFilter === r.roundNumber)
                      .map((r: any) => (
                        <div key={r.roundId} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-[#4285F4]" />
                              <h4 className="font-black text-sm font-mono text-slate-900">
                                ROUND {r.roundNumber}
                              </h4>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                                r.roundStatus === 'COMPLETED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-blue-100 text-blue-800'
                              }`}>
                                {r.roundStatus}
                              </span>
                            </div>
                            <span className="text-xs font-mono text-slate-500 font-bold">
                              {r.teams.length} {r.teams.length === 1 ? 'Team Allocated' : 'Teams Allocated'}
                            </span>
                          </div>

                          {r.teams.length === 0 ? (
                            <p className="text-xs text-slate-400 italic py-1 pl-2">
                              No teams allocated to this challenge in Round {r.roundNumber}.
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {r.teams.map((t: any) => (
                                <div
                                  key={t.teamId}
                                  className="p-3 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-between gap-2"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span
                                      className="w-3 h-3 rounded-full flex-shrink-0"
                                      style={{ backgroundColor: t.teamColor || '#4285F4' }}
                                    />
                                    <span className="font-bold text-sm text-slate-900 truncate">
                                      {t.teamName}
                                    </span>
                                  </div>

                                  <div>
                                    {t.isScored ? (
                                      <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-mono font-black whitespace-nowrap">
                                        +{t.points} PTS
                                      </span>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-mono font-bold whitespace-nowrap">
                                        ⏳ In Progress
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                  )}
                </div>

                {/* Footer */}
                <div className="pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGameForTeams(null);
                      setGameTeamsData(null);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                  >
                    Close
                  </button>
                </div>

              </div>
            </div>
          )}
            </>
          )}

        </main>
      </div>
    </div>
  );
};
