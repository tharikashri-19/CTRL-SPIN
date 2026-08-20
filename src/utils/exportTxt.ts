import { LeaderboardEntry } from '../types';

/**
 * Formats leaderboard entries in the format:
 * {rank}-{team_name}-{total_score}=>{round1_score}+{round2_score}+{round3_score}...
 * 
 * Example:
 * 1-Alpha coder-220=>70+80+70
 * 2-Beta Builders-190=>60+70+60
 */
export function formatLeaderboardToTxt(leaderboard: LeaderboardEntry[]): string {
  // Sort by totalScore descending
  const sorted = [...leaderboard].sort((a, b) => b.totalScore - a.totalScore);

  return sorted
    .map((entry, index) => {
      const rank = entry.rank ?? (index + 1);
      const roundScores = (entry.rounds || []).map((r) => r.points);
      const breakdown = roundScores.length > 0 ? roundScores.join('+') : `${entry.totalScore}`;
      return `${rank}-${entry.teamName}-${entry.totalScore}=>${breakdown}`;
    })
    .join('\n');
}

/**
 * Triggers a browser download of the leaderboard text file
 */
export function downloadLeaderboardTxt(
  leaderboard: LeaderboardEntry[],
  filename = 'CTRL_SPIN_FINAL_LEADERBOARD.txt'
) {
  const content = formatLeaderboardToTxt(leaderboard);
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
