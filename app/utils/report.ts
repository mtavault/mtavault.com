export type ReportReason = 'malicious' | 'stolen' | 'broken' | 'inappropriate';

/** The hints are shown to whoever reports something, the questions tell them what helps the team */
export const reportReasons: Record<ReportReason, { label: string; icon: string; hint: string; question: string }> = {
  malicious: { label: 'Malicious', icon: 'fas:bug', hint: 'Contains a backdoor or harms servers or players.', question: 'Which file is affected, and what does it do?' },
  stolen: {
    label: 'Stolen',
    icon: 'fas:user-secret',
    hint: 'The work of another person, published without permission.',
    question: 'Who is the original author? Please include a link to the original if possible.',
  },
  broken: { label: 'Broken', icon: 'fas:screwdriver-wrench', hint: 'Cannot be downloaded or does not work.', question: 'What happens when you use it?' },
  inappropriate: { label: 'Inappropriate', icon: 'fas:ban', hint: 'The page or the file contains offensive content.', question: 'Where is the content located?' },
};

export const MAX_REPORT_LENGTH = 500;
