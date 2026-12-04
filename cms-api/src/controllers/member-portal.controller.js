"use strict";

const portalService = require("../services/member-portal.service");
const ministryScheduleService = require("../services/ministrySchedule.service");
const bibleReadingService = require("../services/bibleReading.service");
const annualReading = require("../services/bibleReadingYear.service");
const { storeReadingProof, deleteStoredFile, sendStoredUpload } = require("../middlewares/upload-s3");
const logger = require("../helpers/logger");

const requireMember = (req, res) => {
  if (!req.user.memberId) {
    res.status(400).json({ message: "No member profile linked to this account" });
    return null;
  }
  return req.user.memberId;
};

// ── Profile ──────────────────────────────────────────────────
exports.getMyProfile = async (req, res, next) => {
  try {
    if (!req.user.memberId)
      return res.status(400).json({ message: "No member profile linked to this account" });
    const data = await portalService.getMyProfile(req.user.memberId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.updateMyProfile = async (req, res, next) => {
  try {
    if (!req.user.memberId)
      return res.status(400).json({ message: "No member profile linked to this account" });
    const data = await portalService.updateMyProfile(req.user.memberId, req.body);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

// ── Attendance ───────────────────────────────────────────────
exports.getMyAttendance = async (req, res, next) => {
  try {
    if (!req.user.memberId)
      return res.status(400).json({ message: "No member profile linked to this account" });
    const data = await portalService.getMyAttendance(req.user.memberId, req.query);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

// ── Finance ──────────────────────────────────────────────────
exports.getMyFinance = async (req, res, next) => {
  try {
    if (!req.user.memberId)
      return res.status(400).json({ message: "No member profile linked to this account" });
    const data = await portalService.getMyFinance(req.user.memberId, req.query);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

// ── Events ───────────────────────────────────────────────────
exports.getMyEvents = async (req, res, next) => {
  try {
    if (!req.user.memberId)
      return res.status(400).json({ message: "No member profile linked to this account" });
    const data = await portalService.getMyEvents(req.user.memberId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.registerForEvent = async (req, res, next) => {
  try {
    if (!req.user.memberId)
      return res.status(400).json({ message: "No member profile linked to this account" });
    const data = await portalService.registerForEvent(req.user.memberId, req.params.eventId, req.body || {});
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
};

exports.updateEventReservation = async (req, res, next) => {
  try {
    if (!req.user.memberId)
      return res.status(400).json({ message: "No member profile linked to this account" });
    const data = await portalService.updateEventRegistrationReservation(
      req.user.memberId,
      req.params.eventId,
      req.body,
      req.user.userId,
    );
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.cancelEventRegistration = async (req, res, next) => {
  try {
    if (!req.user.memberId)
      return res.status(400).json({ message: "No member profile linked to this account" });
    const data = await portalService.cancelEventRegistration(req.user.memberId, req.params.eventId, req.user.userId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

// ── Password ─────────────────────────────────────────────────
exports.changeMyPassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body;
    const data = await portalService.changeMyPassword(
      req.user.userId, current_password, new_password
    );
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.getUpcomingServices = async (req, res, next) => {
  try {
    const data = await portalService.getUpcomingServices();
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.uploadProfilePhoto = async (req, res, next) => {
  try {
    if (!req.user.memberId)
      return res.status(400).json({ message: "No member profile linked to this account" });
    if (!req.file)
      return res.status(400).json({ message: "No file uploaded" });
    // Store a stable storage key. The client resolves it through the authenticated
    // /uploads route for both local disk and object storage.
    const storageKey = req.file.key || `profiles/${req.file.filename}`;
    const filePath = `/${storageKey}`;
    const data = await portalService.uploadProfilePhoto(req.user.memberId, filePath);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.getServiceDetails = async (req, res, next) => {
  try {
    if (!req.user.memberId)
      return res.status(400).json({ message: "No member profile linked to this account" });
    const data = await portalService.getServiceDetails(req.params.serviceId, req.user.memberId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.submitServiceResponse = async (req, res, next) => {
  try {
    if (!req.user.memberId)
      return res.status(400).json({ message: "No member profile linked to this account" });
    const data = await portalService.submitServiceResponse(
      req.user.memberId, req.params.serviceId, req.body
    );
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

// ── Ministry ─────────────────────────────────────────────────
exports.getMyAssignments = async (req, res, next) => {
  try {
    if (!req.user.memberId)
      return res.status(400).json({ message: "No member profile linked to this account" });
    const data = await portalService.getMyAssignments(req.user.memberId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.confirmMinistryAssignment = async (req, res, next) => {
  try {
    if (!req.user.memberId)
      return res.status(400).json({ message: "No member profile linked to this account" });
    const data = await portalService.confirmMinistryAssignment(
      req.user.memberId, req.params.assignmentId
    );
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.getMyMinistryInvites = async (req, res, next) => {
  try {
    if (!req.user.memberId)
      return res.status(400).json({ message: "No member profile linked to this account" });
    const data = await portalService.getMyMinistryInvites(req.user.memberId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

// ── Ministry schedule (portal) ───────────────────────────────
exports.getMySchedule = async (req, res, next) => {
  const memberId = requireMember(req, res);
  if (!memberId) return;
  try {
    const [assignments, schedules, invites] = await Promise.all([
      portalService.getMyAssignments(memberId),
      ministryScheduleService.listForMember(memberId),
      portalService.getMyMinistryInvites(memberId),
    ]);
    res.json({ success: true, data: { assignments, schedules, invites } });
  } catch (err) { next(err); }
};

// ── Bible reading (portal) ───────────────────────────────────
exports.getMyBibleReading = async (req, res, next) => {
  const memberId = requireMember(req, res);
  if (!memberId) return;
  try {
    const month = req.query.month
      || new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }).slice(0, 7);
    const data = await bibleReadingService.getMyMonth(memberId, month);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.toggleMyBibleReading = async (req, res, next) => {
  const memberId = requireMember(req, res);
  if (!memberId) return;
  try {
    const data = await bibleReadingService.toggleDay(memberId, req.params.date);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.setMyBibleReading = async (req, res, next) => {
  const memberId = requireMember(req, res);
  if (!memberId) return;
  try {
    const data = await bibleReadingService.setDay(memberId, req.params.date, req.body.completed);
    res.json({ success: true, data });
  } catch (error) { next(error); }
};

exports.submitMyReadingProof = async (req, res, next) => {
  if (!requireMember(req, res)) return;
  let key;
  try {
    annualReading.yearValue(req.params.year);
    key = await storeReadingProof(req.file);
    if (!key) return res.status(400).json({ message: "Upload a valid JPEG, PNG, WebP image or PDF." });
    const data = await annualReading.submitProof(req.params.year, req.user, key);
    return res.status(201).json({ success: true, data });
  } catch (error) {
    if (key) await deleteStoredFile(key).catch((failure) => logger.error(failure, "Reading evidence upload cleanup failed"));
    return next(error);
  }
};

exports.downloadMyReadingProof = async (req, res, next) => {
  const memberId = requireMember(req, res);
  if (!memberId) return;
  try {
    const proof = await annualReading.getProof(req.params.id, memberId);
    return await sendStoredUpload(proof.storage_key, res, { cacheControl: "private, no-store" });
  } catch (error) { return next(error); }
};

exports.getMyMemoryVerse = async (req, res, next) => {
  const memberId = requireMember(req, res);
  if (!memberId) return;
  try {
    const data = await bibleReadingService.getMemoryVerse(memberId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};
