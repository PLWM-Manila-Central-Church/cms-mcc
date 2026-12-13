"use strict";

const DEFAULT_MAX_FILE_SIZE_MB = 25;
const HARD_MAX_FILE_SIZE_MB = 25;

const getGlobalUploadCapMb = (value = process.env.MAX_FILE_SIZE_MB) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= HARD_MAX_FILE_SIZE_MB
    ? parsed
    : DEFAULT_MAX_FILE_SIZE_MB;
};

const getUploadLimitBytes = (routeLimitMb, globalLimitMb = getGlobalUploadCapMb()) => {
  const routeLimit = Number(routeLimitMb);
  const globalLimit = getGlobalUploadCapMb(globalLimitMb);
  if (!Number.isInteger(routeLimit) || routeLimit < 1) throw new TypeError("Upload route limit must be a positive integer in megabytes");
  return Math.min(routeLimit, globalLimit) * 1024 * 1024;
};

module.exports = { DEFAULT_MAX_FILE_SIZE_MB, getGlobalUploadCapMb, getUploadLimitBytes };
