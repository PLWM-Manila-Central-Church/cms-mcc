"use strict";

module.exports = function previewApiFallback(_request, response) {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.status(404).end(JSON.stringify({
    success: false,
    code: "PREVIEW_API_ROUTE_UNAVAILABLE",
    message: "This preview uses synthetic data. No production API route is available.",
  }));
};
