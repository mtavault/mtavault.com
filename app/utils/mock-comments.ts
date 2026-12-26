export type Comment = {
  id: string;
  name: string;
  /** Made the map, model or resource */
  isAuthor?: boolean;
  text: string;
  createdAt: string;
  likes: number;
  isLiked?: boolean;
  replies?: Comment[];
};

const DAY = 24 * 60 * 60 * 1000;
/** Full days, so the server and the browser get the same result */
const daysAgo = (days: number) => new Date((Math.floor(Date.now() / DAY) - days) * DAY).toISOString();

/** Placeholder until the API has comments, none of these people exist */
export const createMockComments = (): Comment[] => [
  {
    id: '1',
    name: 'DRIFTER',
    text: "my father is a local gangster bro u can't scare him",
    createdAt: daysAgo(2),
    likes: 24,
  },
  { id: '2', name: 'Darude', text: 'Does anyone know the name of the song?', createdAt: daysAgo(5), likes: 2 },
];
