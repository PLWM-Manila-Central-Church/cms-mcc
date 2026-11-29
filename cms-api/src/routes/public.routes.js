"use strict";

const router = require("express").Router();
const ctrl   = require("../controllers/public.controller");

// ── No auth required — public landing page stats ──────────────
router.get("/stats", ctrl.getPublicStats);
router.get("/media", ctrl.getPublicMedia);

module.exports = router;
