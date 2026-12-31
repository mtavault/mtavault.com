import type { AwardLook, AwardWinner } from './award';
import type { UploadSummary } from './resource';

/** For the Discover page */
export type OpenVoting = AwardLook & { slug: string; period: string; closesAt: string };

/** `picks` are the ids of the maps the user voted for, also on Discord */
export type Voting = {
  id: string;
  period: string;
  closesAt: string;
  maxVotes: number;
  voterCount: number;
  isOnDiscord: boolean;
  candidates: (AwardWinner['resource'] & Record<string, any>)[];
  picks: string[];
};

/** `hasChannel` is about Discord, where the team posts the winners when they are ready */
export type VotingResult = {
  id: string;
  period: string;
  closesAt: string;
  isOpen: boolean;
  voterCount: number;
  hasChannel: boolean;
  isResultPosted: boolean;
  standings: { votes: number; resource: UploadSummary }[];
};

/** `obstacle` is the reason why the next vote can't start */
export type VotingStatus = { votingDays: number | null; votingStart: string | null; next: { period: string; obstacle: string | null }; latest: VotingResult | null };

/** `group` is the category it's in */
export type DiscordChannel = { id: string; name: string; group: string | null };

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Like "5 days left" */
export const formatTimeLeft = (date: string) => {
  const left = new Date(date).getTime() - Date.now();

  if (left < HOUR) return 'Ends soon';

  if (left < 2 * DAY) {
    const hours = Math.floor(left / HOUR);

    return `${hours} ${hours === 1 ? 'hour' : 'hours'} left`;
  }

  return `${Math.floor(left / DAY)} days left`;
};

const formatCount = (count: number, label: string) => `${count.toLocaleString('en-US')} ${count === 1 ? label : `${label}s`}`;

export const formatVoterCount = (count: number) => formatCount(count, 'voter');

export const formatVoteCount = (count: number) => formatCount(count, 'vote');
