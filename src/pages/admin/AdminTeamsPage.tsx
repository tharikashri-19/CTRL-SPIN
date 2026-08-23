import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { GDGLoadingAnimation } from '../../components/common/GDGLoadingAnimation';
import { api } from '../../services/api';
import { Team } from '../../types';
import { Users, Plus, Edit2, Trash2, History, Search, X, Check, Award, Target } from 'lucide-react';

export const AdminTeamsPage: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [newTeamName, setNewTeamName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  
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
    const name = newTeamName.trim();
    if (!name) return;

    // Check if team name already exists (case-insensitive)
    const isDuplicate = teams.some(t => t.team_name.trim().toLowerCase() === name.toLowerCase());
    if (isDuplicate) {
      setErrorMsg('team name already registered choose new');
      return;
    }

    try {
      setErrorMsg(null);
      await api.createTeam(name);
      setNewTeamName('');
      setSuccessMsg(`Team "${name}" registered successfully!`);
      setTimeout(() => setSuccessMsg(null), 3500);
      fetchTeams();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to add team.');
    }
  };

  const handleUpdateTeam = async (id: number) => {
    const name = editingName.trim();
    if (!name) return;

    // Check duplicate
    const isDuplicate = teams.some(t => t.id !== id && t.team_name.trim().toLowerCase() === name.toLowerCase());
    if (isDuplicate) {
      setErrorMsg('team name already registered choose new');
      return;
    }

    try {
      setErrorMsg(null);
      await api.updateTeam(id, name);
      setEditingTeamId(null);
      setSuccessMsg(`Team updated to "${name}" successfully!`);
      setTimeout(() => setSuccessMsg(null), 3500);
      fetchTeams();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update team.');
    }
  };

  const handleDeleteTeam = async (id: number, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      return;
    }
    try {
      await api.deleteTeam(id);
      fetchTeams();
    } catch (err: any) {
      alert(err.message || 'Failed to delete team.');
    }
  };

  const handleViewHistory = async (teamId: number) => {
    try {
      const data = await api.getTeamHistory(teamId);
      setHistoryModalData(data);
    } catch (err: any) {
      alert(err.message || 'Failed to fetch team history.');
    }
  };

  const filteredTeams = teams.filter(t => 
    t.team_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar />

      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row">
        <AdminSidebar />

        <main className="flex-1 p-4 sm:p-6 space-y-6">
          {loading ? (
            <GDGLoadingAnimation
              message="LOADING TEAMS..."
              subMessage="Fetching registered teams, rankings & performance history..."
              fullScreen={false}
              size={130}
            />
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div>
                  <span className="text-xs font-mono uppercase tracking-widest text-[#4285F4] font-bold">
                    TEAM MANAGEMENT
                  </span>
                  <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                    REGISTERED TEAMS ({teams.length})
                  </h1>
                  <p className="text-slate-500 text-sm font-sans mt-1">
                    Add, manage, and inspect performance history for participating competition teams.
                  </p>
                </div>
              </div>

          {/* Error and Success Notifications */}
          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold flex items-center justify-between gap-2 animate-in fade-in duration-200">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <span>{errorMsg}</span>
              </div>
              <button onClick={() => setErrorMsg(null)} className="text-rose-500 hover:text-rose-700">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {successMsg && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold flex items-center justify-between gap-2 animate-in fade-in duration-200">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
              <button onClick={() => setSuccessMsg(null)} className="text-emerald-600 hover:text-emerald-800">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Add Team Form */}
          <form onSubmit={handleAddTeam} className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              placeholder="Enter new team name (e.g. Alpha Coders)"
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-[#4285F4]/30"
            />
            <button type="submit" className="btn-gdg-blue flex items-center justify-center gap-2">
              <Plus className="w-4 h-4" />
              ADD TEAM
            </button>
          </form>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search teams by name..."
              className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#4285F4]/30"
            />
          </div>

          {/* Teams Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTeams.map((team, idx) => (
              <div
                key={team.id}
                className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between gap-4 transition-all hover:shadow-md"
              >
                {editingTeamId === team.id ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-[#4285F4] text-slate-900 font-bold focus:outline-none"
                      autoFocus
                    />
                    <button
                      onClick={() => handleUpdateTeam(team.id)}
                      className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-100"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setEditingTeamId(null)}
                      className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: team.color || '#4285F4' }} />
                      <h3 className="font-extrabold text-lg text-slate-900">
                        {team.team_name}
                      </h3>
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-400 block mt-0.5">
                      Total Points: <strong className="text-[#4285F4]">{team.totalScore || 0} PTS</strong> · Played: {team.roundsPlayed || 0} rounds
                    </span>
                  </div>
                )}

                {editingTeamId !== team.id && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleViewHistory(team.id)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all"
                      title="View Round History"
                    >
                      <History className="w-4 h-4 text-[#4285F4]" />
                    </button>
                    <button
                      onClick={() => {
                        setEditingTeamId(team.id);
                        setEditingName(team.team_name);
                      }}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all"
                      title="Edit Team Name"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteTeam(team.id, team.team_name)}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-all"
                      title="Delete Team"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Team History Modal */}
          {historyModalData && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <span className="text-xs font-mono uppercase text-[#4285F4] font-bold">PERFORMANCE TIMELINE</span>
                    <h2 className="text-2xl font-black text-slate-900">
                      {historyModalData.team.team_name}
                    </h2>
                  </div>
                  <button
                    onClick={() => setHistoryModalData(null)}
                    className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {historyModalData.history && historyModalData.history.length > 0 ? (
                    historyModalData.history.map((h: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                      >
                        <div>
                          <span className="text-xs font-mono uppercase text-slate-400 font-bold block">
                            ROUND {h.roundNumber}
                          </span>
                          <span className="font-bold text-slate-800 flex items-center gap-1.5">
                            <Target className="w-3.5 h-3.5 text-[#4285F4]" /> {h.gameName || 'Unassigned'}
                          </span>
                        </div>
                        <span className="font-mono font-extrabold text-[#34A853] bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg">
                          +{h.points || 0} PTS
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6 text-sm text-slate-400">
                      No rounds recorded for this team yet.
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
                  <span className="text-xs font-mono uppercase font-bold text-slate-500">AGGREGATE SCORE</span>
                  <span className="text-2xl font-black font-mono text-[#4285F4]">
                    {historyModalData.totalScore} PTS
                  </span>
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
