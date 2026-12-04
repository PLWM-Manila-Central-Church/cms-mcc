"use strict";

const router = require("express").Router();
const ctrl   = require("../controllers/public.controller");
const auth = require("../middlewares/verifyToken");
const requireAdmin = require("../middlewares/requireSystemAdministrator");
const content = require("../services/websiteContent.service");

// ── No auth required — public landing page stats ──────────────
router.get("/stats", ctrl.getPublicStats);
router.get("/media", ctrl.getPublicMedia);
router.get("/content", async (_req, res, next) => {
  try {
    res.set("Cache-Control", "public, max-age=0, must-revalidate");
    res.json({ success: true, data: await content.getPublishedContent() });
  } catch (error) { next(error); }
});
router.get("/content/manage", auth, requireAdmin, async (_req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");
    res.json({ success: true, data: await content.listSections() });
  } catch (error) { next(error); }
});
router.put("/content/manage/:key", auth, requireAdmin, async (req, res, next) => {
  try {
    const data = await content.updateSection(req.params.key, req.body, req.user.userId);
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

module.exports = router;
