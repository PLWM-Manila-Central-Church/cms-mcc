const { getUploadLimitBytes } = require("../src/config/uploadLimits");

describe("global upload limit", () => {
  it("preserves route-specific limits under the configured global ceiling", () => {
    expect(getUploadLimitBytes(5, 25)).toBe(5 * 1024 * 1024);
    expect(getUploadLimitBytes(10, 25)).toBe(10 * 1024 * 1024);
  });

  it("caps every route when MAX_FILE_SIZE_MB is lower", () => {
    expect(getUploadLimitBytes(25, 4)).toBe(4 * 1024 * 1024);
    expect(getUploadLimitBytes(5, 4)).toBe(4 * 1024 * 1024);
  });

  it("falls back safely for invalid global limits", () => {
    expect(getUploadLimitBytes(25, "not-a-number")).toBe(25 * 1024 * 1024);
    expect(getUploadLimitBytes(25, 0)).toBe(25 * 1024 * 1024);
  });
});
