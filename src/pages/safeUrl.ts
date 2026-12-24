/** Les liens viennent du CMS : on refuse tout schéma dangereux (javascript:, data:…). */
export const safeUrl = (url: string) =>
  /^(https:\/\/|mailto:|tel:|#|\/(?![/\\]))/i.test(url.trim()) ? url.trim() : '#';
