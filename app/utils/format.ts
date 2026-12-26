export const formatFileSize = (bytes: number) => {
  const mb = bytes / (1024 * 1024);

  return mb < 0.1 ? `${Math.ceil(bytes / 1024)} KB` : `${mb.toFixed(1)} MB`;
};
