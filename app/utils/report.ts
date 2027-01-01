export type ReasonLook = { label: string; icon: string; hint: string; question: string };

/** The hints are shown to whoever reports something, the questions tell them what helps the team */
export const reportReasons: Record<string, ReasonLook> = {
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

export const commentReportReasons: Record<string, ReasonLook> = {
  spam: { label: 'Spam', icon: 'fas:envelopes-bulk', hint: 'Advertising, or the same text again and again.', question: 'What is being advertised or repeated?' },
  insulting: { label: 'Insulting', icon: 'fas:comment-slash', hint: 'Insults, threatens or harasses someone.', question: 'Who is affected?' },
  inappropriate: { label: 'Inappropriate', icon: 'fas:ban', hint: 'Contains offensive content or links to it.', question: 'What is offensive about it?' },
  other: { label: 'Other', icon: 'fas:flag', hint: 'Another reason why the comment should be removed.', question: 'What is the problem?' },
};

export const MAX_REPORT_LENGTH = 500;
