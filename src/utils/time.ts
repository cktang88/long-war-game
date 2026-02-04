// Time formatting utilities

/**
 * Format game time (in milliseconds) to human readable string
 * @param ms Time in milliseconds
 * @returns Formatted string like "30m" or "1h 15m"
 */
export function formatGameTime(ms: number): string {
  const totalMinutes = Math.floor(ms / (60 * 1000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}
