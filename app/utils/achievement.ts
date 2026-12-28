/** On the profile of a user, only the highest goal of each achievement */
export type UserAchievement = {
  key: string;
  goal: number;
  /** Null after the last one */
  nextGoal: number | null;
  /** Null if it was reached before there were achievements */
  earnedAt: string | null;
};

type AchievementLook = {
  name: string;
  icon: string;
  color: string;
  describe: (goal: string, isSingle: boolean) => string;
  /** For achievements with several goals */
  nextLabel?: (goal: string) => string;
};

/** The keys and goals come from the API */
const achievementLooks: Record<string, AchievementLook> = {
  legend: { name: 'Legend', icon: 'fas:crown', color: '#facc15', describe: () => 'Won Map of the Year' },
  champion: { name: 'Champion', icon: 'fas:trophy', color: '#fbbf24', describe: () => 'Won Map of the Month' },
  spotlight: { name: 'In the Spotlight', icon: 'fas:star', color: '#f0abfc', describe: () => 'Had a map featured on the Discover page' },
  hit: { name: 'Hit', icon: 'fas:fire', color: '#f87171', describe: (goal) => `Reached ${goal} downloads on a single upload` },
  toolbox: { name: 'Toolbox', icon: 'fas:toolbox', color: '#94a3b8', describe: () => 'Published a map, a model and a resource' },
  'better-together': { name: 'Better Together', icon: 'fas:user-group', color: '#60a5fa', describe: () => 'Published a map with another author' },
  'still-improving': { name: 'Still Improving', icon: 'fas:arrow-trend-up', color: '#a3e635', describe: (goal) => `Released ${goal} updates for one upload` },
  'well-said': { name: 'Well Said', icon: 'fas:comment', color: '#5eead4', describe: (goal) => `Received ${goal} likes on comments`, nextLabel: (goal) => `${goal} likes` },
  curator: { name: 'Curator', icon: 'fas:bookmark', color: '#c4b5fd', describe: (goal) => `Liked ${goal} maps by others`, nextLabel: (goal) => `${goal} maps` },
  'first-upload': { name: 'First Upload', icon: 'fas:cloud-arrow-up', color: '#38bdf8', describe: () => 'Published a first map' },
  mapper: { name: 'Mapper', icon: 'fas:map', color: '#34d399', describe: (goal) => `Published ${goal} maps`, nextLabel: (goal) => `${goal} maps` },
  'all-rounder': { name: 'All-Rounder', icon: 'fas:shapes', color: '#a78bfa', describe: () => 'Published a map in every gamemode' },
  'full-range': { name: 'Full Range', icon: 'fas:stairs', color: '#fb923c', describe: () => 'Published a map in every difficulty' },
  'crowd-puller': { name: 'Crowd Puller', icon: 'fas:download', color: '#22d3ee', describe: (goal) => `Reached ${goal} downloads across all uploads`, nextLabel: (goal) => `${goal} downloads` },
  'fan-favorite': { name: 'Fan Favorite', icon: 'fas:heart', color: '#fb7185', describe: (goal) => `Received ${goal} likes from other users`, nextLabel: (goal) => `${goal} likes` },
  veteran: { name: 'Veteran', icon: 'fas:hourglass', color: '#fbbf24', describe: (goal, isSingle) => `Member for ${goal} ${isSingle ? 'year' : 'years'}`, nextLabel: (goal) => `${goal} years` },
};

const formatGoal = (goal: number) => goal.toLocaleString('en-US');

/** Skips achievements this version of the website doesn't know yet */
export const getAchievementCards = (achievements: UserAchievement[]) =>
  achievements.flatMap(({ key, goal, nextGoal, earnedAt }) => {
    const look = achievementLooks[key];
    if (!look) return [];

    const { name, icon, color, describe, nextLabel } = look;

    return [
      {
        key,
        name,
        icon,
        color,
        description: describe(formatGoal(goal), goal === 1),
        level: nextLabel && Intl.NumberFormat('en-US', { notation: 'compact' }).format(goal),
        next: nextLabel && nextGoal ? nextLabel(formatGoal(nextGoal)) : undefined,
        earnedAt,
      },
    ];
  });

export type AchievementCard = ReturnType<typeof getAchievementCards>[number];
