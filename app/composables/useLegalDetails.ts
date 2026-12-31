/** What the legal pages say about whoever runs the site. All of it comes from the .env file. */
export const useLegalDetails = () => {
  const details: Record<string, string | number> = useRuntimeConfig().public.legal;

  /** With a gap, the pages only exist during development */
  const isAvailable = import.meta.dev || Object.values(details).every(Boolean);

  /** Replaces placeholders like {{email}}, the ones without a value stay visible */
  const fill = (text: string) => text.replace(/\{\{(\w+)\}\}/g, (placeholder, name) => String(details[name] || placeholder));

  return { email: String(details.email), isAvailable, fill };
};
