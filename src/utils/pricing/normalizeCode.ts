// REQ-02: matching is case-insensitive and ignores leading/trailing spaces.
export const normalizeCode = (raw: string): string => raw.trim().toUpperCase();
