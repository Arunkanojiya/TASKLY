/**
 * Normalizes backend task completion values across boolean, string, and numeric formats.
 */
export const isTaskCompleted = (completed) => {
  if (typeof completed === "boolean") return completed;
  if (typeof completed === "string") {
    return ["completed", "true", "yes"].includes(completed.trim().toLowerCase());
  }
  if (typeof completed === "number") return completed === 1;
  return false;
};
