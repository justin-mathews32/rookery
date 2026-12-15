/** "Search GothamChess on YouTube" link, used where no verified video exists. Never a guessed video id. */
export function gothamSearchUrl(openingName: string): string {
  const q = openingName
    .replace(/[:()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(encodeURIComponent)
    .join('+');
  return `https://www.youtube.com/results?search_query=gothamchess+${q}`;
}
