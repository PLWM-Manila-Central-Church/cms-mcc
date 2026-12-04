"use strict";

const bibleReadingService = require("../services/bibleReading.service");
const annual = require("../services/bibleReadingYear.service");
const { sendStoredUpload } = require("../middlewares/upload-s3");
const planTemplate = require("../data/bible-reading-2026.json");

const currentMonth = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }).slice(0, 7);

exports.getSummary = async (req, res, next) => {
  try {
    const data = await bibleReadingService.getSummary(req.query.month || currentMonth(), {
      page: req.query.page,
      limit: req.query.limit,
      search: req.query.search,
      status: req.query.status,
      group_id: req.query.group_id,
      cell_group_id: req.query.cell_group_id,
    });
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.listVerses = async (req, res, next) => {
  try {
    const data = await bibleReadingService.listVerses(req.query.month || currentMonth());
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.createVerse = async (req, res, next) => {
  try {
    const data = await bibleReadingService.saveVerse({
      groupId: req.body.group_id,
      sundayDate: req.body.sunday_date,
      reference: req.body.reference,
      verseText: req.body.verse_text,
    }, req.user.userId);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
};

exports.deleteVerse = async (req, res, next) => {
  try {
    const data = await bibleReadingService.deleteVerse(req.params.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.downloadPlanTemplate = (_req, res) => res.json(planTemplate);

exports.previewPlan = (req, res, next) => {
  try {
    const { year, days } = annual.validatePlan(req.body);
    res.json({ success: true, data: { year, target_days: days } });
  } catch (error) { next(error); }
};

exports.publishPlan = async (req, res, next) => {
  try {
    const data = await annual.publishPlan(req.body, req.user.userId);
    res.status(201).json({ success: true, data });
  } catch (error) { next(error); }
};

exports.listProofs = async (req, res, next) => {
  try {
    const data = await annual.listProofs(req.query.year || currentMonth().slice(0, 4));
    res.json({ success: true, data });
  } catch (error) { next(error); }
};

exports.reviewProof = async (req, res, next) => {
  try {
    const data = await annual.reviewProof(req.params.id, req.body.decision, req.body.reason, req.user.userId);
    res.json({ success: true, data });
  } catch (error) { next(error); }
};

exports.downloadProof = async (req, res, next) => {
  try {
    const proof = await annual.getProof(req.params.id);
    return await sendStoredUpload(proof.storage_key, res, { cacheControl: "private, no-store" });
  } catch (error) { return next(error); }
};
