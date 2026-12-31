export type GitHubConnection = {
  /** False if the server has no access to GitHub */
  isAvailable: boolean;
  account: { username: string } | null;
};

/** GitHub account that is connected to the account of the user */
export const useGitHubAccount = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('github-account', () => $api<GitHubConnection>('/auth/github'));
};
