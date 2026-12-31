export type ReportReason = 'malicious' | 'stolen' | 'broken' | 'inappropriate';

/** The hints are shown to whoever reports something, the questions tell them what helps the team */
export const reportReasons: Record<ReportReason, { label: string; icon: string; hint: string; question: string }> = {
  malicious: { label: 'Malicious', icon: 'fas:bug', hint: 'It has a backdoor or harms servers or players.', question: 'Which file is it, and what does it do?' },
  stolen: { label: 'Stolen', icon: 'fas:user-secret', hint: 'Someone else made it and did not agree to the upload.', question: 'Who made it? A link to the original helps a lot.' },
  broken: { label: 'Broken', icon: 'fas:screwdriver-wrench', hint: 'It can not be downloaded or does not work.', question: 'What happens when you try it?' },
  inappropriate: { label: 'Inappropriate', icon: 'fas:ban', hint: 'The page or the file has offensive content.', question: 'Where did you see it?' },
};

export const MAX_REPORT_LENGTH = 500;
