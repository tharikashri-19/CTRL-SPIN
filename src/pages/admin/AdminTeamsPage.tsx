import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { api } from '../../services/api';
import { Team } from '../../types';
import { Users, Plus, Edit2, Trash2, History, Search, X, Check, Award } from 'lucide-react';

export const AdminTeamsPage: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [newTeamName, setNewTeamName] = useState('');
  
  const [editingTeamId, setEditingTeamId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  
  const [historyModalData, setHistoryModalData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchTeams = async () => {
    try {
      setLoading(true);
      const data = await api.getTeams();
      setTeams(data);
    } catch (e) {
      console.error('Failed to load teams:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, []);

  const handleAddTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;

    try {
      await api.createTeam(newTeamName.trim());
      setNewTeamName('');
      fetchTeams();
    } catch (err: any) {
      alert(err.message || 'Failed to add team.');
    }
  };

  const handleUpdateTeam = async (id: number) => {
    if (!editingName.trim()) return;
    try {
      await api.updateTeam(id, editingName.trim());
      setEditingTeamId(null);
      fetchTeams();
    } catch (err: any) {
      alert(err.message || 'Failed to update team.');
    }
  };

  const handleDeleteTeam = async (id: number, teamName: string) => {
    if (!confirm(`Are you sure you want to delete "${teamName}"? This will remove all their round scores.`)) return;

    try {
      await api.deleteTeam(id);
      fetchTeams();
    } catch (err: any) {
      alert(err.message || 'Failed to delete team.');
    }
  };

  const handleViewHistory = async (id: number) => {
    try {
      const data = await api.getTeamHistory(id);
      setHistoryModalData(data);
    } catch (err: any) {
      alert(err.message || 'Failed to load team history.');
    }
  };

  const filteredTeams = teams.filter(t => 
    t.team_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar />

      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        <AdminSidebar />

        <main className="flex-1 p-6 space-y-6">
          
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-pink-400 font-bold">
                TEAM MANAGEMENT
              </span>
              <h1 className="text-3xl font-black text-white">
                REGISTERED TEAMS ({teams.length})
              </h1>
            </div>
          </div>

          {/* Add Team Form */}
          <form onSubmit={handleAddTeam} className="p-4 rounded-2xl glass-panel flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              placeholder="Enter new team name (e.g. Team Phoenix)"
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-medium focus:border-cyan-400 focus:outline-none"
            />
            <button type="submit" className="btn-neon-cyan flex items-center gap-2">
              <Plus className="w-4 h-4" />
              ADD TEAM
            </button>
          </form>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-5 h-5 text-slate-500 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search teams by name..."
              className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          {/* Teams Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTeams.map((team) => (
              <div
                key={team.id}
                className="p-5 rounded-2xl glass-panel flex items-center justify-between gap-4"
              >
                {editingTeamId === team.id ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-cyan-400 text-white"
                      autoFocus
                    />
                    <button
                      onClick={() => handleUpdateTeam(team.id)}
                      className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setEditingTeamId(null)}
                      className="p-2 rounded-lg bg-slate-800 text-slate-400"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div>
                    <h3 className="font-extrabold text-lg text-white">
                      {team.team_name}
                    </h3>
                    <div className="flex items-center gap-3 text-xs font-mono text-slate-400 mt-1">
                      <span>Played: {team.roundsPlayed || 0} rounds</span>
                      <span>Total: <strong className="text-cyan-400">{team.totalScore || 0} pts</strong></span>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleViewHistory(team.id)}
                    className="p-2 rounded-xl bg-slate-800 text-cyan-400 hover:bg-cyan-500/20 transition-all text-xs font-bold flex items-center gap-1"
                    title="View History"
                  >
                    <History className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => {
                      setEditingTeamId(team.id);
                      setEditingName(team.team_name);
                    }}
                    className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition-all text-xs"
                    title="Edit Name"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDeleteTeam(team.id, team.team_name)}
                    className="p-2 rounded-xl bg-slate-800 text-rose-400 hover:bg-rose-500/20 transition-all text-xs"
                    title="Delete Team"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* History Modal */}
          {historyModalData && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
              <div className="w-full max-w-xl glass-panel border border-cyan-500/40 rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <span className="text-xs font-mono uppercase text-cyan-400 font-bold">TEAM HISTORY</span>
                    <h2 className="text-2xl font-black text-white">{historyModalData.team.team_name}</h2>
                  </div>
                  <button
                    onClick={() => setHistoryModalData(null)}
                    className="p-2 rounded-xl bg-slate-800 text-slate-400"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                  {historyModalData.history.map((item: any, idx: number) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-sm">
                      <div>
                        <span className="text-xs font-mono uppercase text-slate-400 block">Round {item.roundNumber}</span>
                        <span className="font-bold text-white">🎯 {item.gameName}</span>
                      </div>
                      <span className="font-mono font-extrabold text-cyan-400">+{item.points} pts</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-800 flex justify-between font-mono text-sm font-bold">
                  <span>TOTAL EVENT SCORE:</span>
                  <span className="text-cyan-400">{historyModalData.totalScore} POINTS</span>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
};
