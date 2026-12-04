"use strict";

const { Op } = require("sequelize");
const sequelize = require("../config/db");
const { AuditLog, BibleReadingProgress, Member, User } = require("../models");
const BibleReadingPlan = require("../models/BibleReadingPlan.model");
const BibleReadingProof = require("../models/BibleReadingProof.model");
const AppError = require("../helpers/AppError");
const { getTodayReading, readingDateOnly } = require("../helpers/bibleReading.helper");
const notifications = require("./notifications.service");

const manilaToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
const yearValue = (value) => {
  const year = Number(value);
  if (!/^20\d{2}$/.test(String(value)) || !Number.isInteger(year)) {
    throw AppError.badRequest("INVALID_READING_YEAR", "Select a year between 2000 and 2099.");
  }
  return year;
};

const readStatus = (proof) => proof && ({
  id: proof.id,
  year: proof.year,
  attempt: proof.attempt,
  status: proof.status,
  review_reason: proof.review_reason,
  submitted_at: proof.submitted_at,
  reviewed_at: proof.reviewed_at,
});

const validatePlan = (payload) => {
  const year = yearValue(payload?.year);
  const input = payload.months;
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw AppError.badRequest("INVALID_READING_PLAN", "Use the year and months format from the published plan template.");
  }
  const months = {};
  let days = 0;
  for (const [month, dates] of Object.entries(input)) {
    if (!new RegExp(`^${year}-(0[1-9]|1[0-2])$`).test(month) || !dates || typeof dates !== "object" || Array.isArray(dates)) {
      throw AppError.badRequest("INVALID_READING_PLAN", `Invalid month ${month} for the selected year.`);
    }
    months[month] = {};
    for (const [date, entry] of Object.entries(dates)) {
      const parsed = new Date(`${date}T00:00:00Z`);
      if (!date.startsWith(`${month}-`) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
        throw AppError.badRequest("INVALID_READING_PLAN", `Invalid reading date ${date}.`);
      }
      const readings = {};
      for (const category of ["ot", "nt", "ps"]) {
        const value = entry?.[category];
        if (value != null && (typeof value !== "string" || value.trim().length > 120)) {
          throw AppError.badRequest("INVALID_READING_PLAN", `Reading references for ${date} must be text up to 120 characters.`);
        }
        readings[category] = value?.trim() || null;
      }
      if (!readings.ot && !readings.nt && !readings.ps) {
        throw AppError.badRequest("INVALID_READING_PLAN", `Add at least one reading reference for ${date}.`);
      }
      months[month][date] = { day: parsed.toLocaleDateString("en-PH", { weekday: "short", timeZone: "UTC" }), ...readings };
      days += 1;
    }
  }
  if (!days) throw AppError.badRequest("INVALID_READING_PLAN", "Add at least one dated reading before publishing.");
  return { year, months, days };
};

const getPlan = (year) => BibleReadingPlan.findByPk(yearValue(year));

const getLatestProof = (memberId, year, transaction) => BibleReadingProof.findOne({
  where: { member_id: memberId, year },
  order: [["attempt", "DESC"]],
  transaction,
});

const getYearProgress = async (memberId, plan, transaction) => {
  if (!plan) return { year_target: 0, year_completed: 0, proof: null };
  const year = Number(plan.year);
  const yearTarget = Object.values(plan.months).reduce((count, dates) => count + Object.keys(dates).length, 0);
  const entries = await BibleReadingProgress.findAll({
    where: { member_id: memberId, reading_date: { [Op.between]: [`${year}-01-01`, `${year}-12-31`] } },
    attributes: ["reading_date"],
    transaction,
  });
  const completed = new Set(entries.map((row) => readingDateOnly(row.reading_date)).filter((date) => getTodayReading(date, plan)));
  const proof = await getLatestProof(memberId, year, transaction);
  return { year_target: yearTarget, year_completed: completed.size, proof: readStatus(proof) };
};

const lockMember = async (memberId, transaction) => {
  const member = await Member.findOne({ where: { id: memberId, is_deleted: 0 }, transaction, lock: transaction.LOCK.UPDATE });
  if (!member) throw AppError.notFound("MEMBER_NOT_FOUND", "Member profile not found.");
  return member;
};

const log = (action, table, id, actor, values, transaction) => AuditLog.create({
  action, target_table: table, target_id: id, user_id: actor, new_values: values,
}, { transaction });

exports.manilaToday = manilaToday;
exports.validatePlan = validatePlan;
exports.yearValue = yearValue;
exports.getPlan = getPlan;
exports.getYearProgress = getYearProgress;
exports.lockMember = lockMember;

exports.publishPlan = async (payload, actorId) => {
  const { year, months, days } = validatePlan(payload);
  return sequelize.transaction(async (transaction) => {
    try {
      await BibleReadingPlan.create({ year, months, published_at: new Date(), published_by: actorId }, { transaction });
    } catch (error) {
      if (error.name === "SequelizeUniqueConstraintError") {
        throw AppError.conflict("READING_PLAN_EXISTS", `The ${year} plan is already published.`);
      }
      throw error;
    }
    await log("PUBLISH_BIBLE_READING_PLAN", "bible_reading_plans", year, actorId, { year, target_days: days }, transaction);
    return { year, target_days: days };
  });
};

exports.submitProof = async (value, user, storageKey) => {
  const year = yearValue(value);
  return sequelize.transaction(async (transaction) => {
    const member = await lockMember(user.memberId, transaction);
    if (member.status !== "Active") throw AppError.forbidden("Only active members can submit evidence.");
    const plan = await getPlan(year);
    const progress = await getYearProgress(member.id, plan, transaction);
    if (!progress.year_target || progress.year_completed < progress.year_target) {
      throw AppError.conflict("READING_PLAN_INCOMPLETE", "Finish the published readings for this year before submitting evidence.");
    }
    if (progress.proof && progress.proof.status !== "returned") {
      throw AppError.conflict("READING_PROOF_EXISTS", "You already have a pending or approved submission for this year.");
    }
    const proof = await BibleReadingProof.create({
      member_id: member.id, year, attempt: (progress.proof?.attempt || 0) + 1,
      target_days: progress.year_target, storage_key: storageKey, status: "pending", submitted_at: new Date(),
    }, { transaction });
    await log("SUBMIT_BIBLE_READING_PROOF", "bible_reading_proofs", proof.id, user.userId, { year, member_id: member.id }, transaction);
    return readStatus(proof);
  });
};

exports.listProofs = async (value) => {
  const year = yearValue(value);
  const proofs = await BibleReadingProof.findAll({ where: { year }, order: [["attempt", "DESC"], ["id", "DESC"]] });
  const latest = [...new Map(proofs.reverse().map((proof) => [proof.member_id, proof])).values()];
  const members = latest.length ? await Member.findAll({
    attributes: ["id", "first_name", "last_name"], where: { id: latest.map((proof) => proof.member_id), is_deleted: 0 },
  }) : [];
  const names = new Map(members.map((member) => [member.id, `${member.first_name} ${member.last_name}`.trim()]));
  return latest.filter((proof) => names.has(proof.member_id)).map((proof) => ({
    ...readStatus(proof), member_id: proof.member_id, member_name: names.get(proof.member_id),
  })).sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending") || b.id - a.id);
};

const getProof = async (id, ownerId) => {
  const proof = await BibleReadingProof.findOne({ where: { id, ...(ownerId ? { member_id: ownerId } : {}) } });
  if (!proof) throw AppError.notFound("READING_PROOF_NOT_FOUND", "Reading evidence not found.");
  return proof;
};

exports.getProof = getProof;

exports.reviewProof = async (id, decision, rawReason, actorId) => {
  const reason = typeof rawReason === "string" ? rawReason.trim() : "";
  if (!["approved", "returned"].includes(decision) || reason.length > 500 || (decision === "returned" && !reason)) {
    throw AppError.badRequest("INVALID_PROOF_REVIEW", "Choose an outcome and include a reason up to 500 characters when returning evidence.");
  }
  const initial = await getProof(id);
  return sequelize.transaction(async (transaction) => {
    await lockMember(initial.member_id, transaction);
    const proof = await BibleReadingProof.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    if (proof.status === decision) return readStatus(proof);
    if (proof.status !== "pending" && !(proof.status === "approved" && decision === "returned")) {
      throw AppError.conflict("READING_PROOF_REVIEWED", "This submission has already been returned.");
    }
    await proof.update({ status: decision, review_reason: reason || null, reviewed_by: actorId, reviewed_at: new Date() }, { transaction });
    await log("REVIEW_BIBLE_READING_PROOF", "bible_reading_proofs", proof.id, actorId, { status: decision, reason: reason || null }, transaction);
    const accounts = await User.findAll({ attributes: ["id"], where: { member_id: proof.member_id, is_active: 1, is_deleted: 0 }, transaction });
    await notifications.notifyActivity({
      userIds: accounts.map((account) => account.id), type: "bible_reading_proof_reviewed", reference_type: "bible_reading_proof",
      reference_id: proof.id, message: `Your ${proof.year} Bible Reading evidence was ${decision}.`,
      transitionKey: `bible-reading-proof:${proof.id}:${decision}`, transaction,
    });
    return readStatus(proof);
  });
};

exports.assertReadingCanBeCleared = async (memberId, year, transaction) => {
  const proof = await getLatestProof(memberId, year, transaction);
  if (proof && proof.status !== "returned") {
    throw AppError.conflict("READING_PROOF_LOCKS_COMPLETION", "This reading is part of a pending or approved annual submission. Ask Registration to return it before changing your completed readings.");
  }
};
