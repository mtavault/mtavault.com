/** Without a user, so it only gets what everyone can see */
export const fetchApi = <T>(path: string) => $fetch<T>(path, { baseURL: useRuntimeConfig().api });
