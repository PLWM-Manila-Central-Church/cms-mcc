"use strict";

const { createHash, randomBytes } = require("node:crypto");
const bcrypt = require("bcrypt");
const { Op, fn, col } = require("sequelize");
const sequelize = require("../config/db");
const { User, Member, Role, AuditLog } = require("../models");
const { MemberActivationContact: Contact, MemberActivationRequest: Request } = require("../models/MemberActivation.model");
const { claimMemberLink } = require("../helpers/resolveAccountMember");
const AppError = require("../helpers/AppError");
const logger = require("../helpers/logger");
const mailer = require("../utils/mailer");

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();
const hashToken = (token) => createHash("sha256").update(token).digest("hex");
const locked = (transaction) => ({ transaction, lock: transaction.LOCK.UPDATE });
const expiresAfter = 60 * 60 * 1000;
const cooldown = 2 * 60 * 1000;
const requestMessage = "If this address can be used, an activation link will arrive by email. Check your spam folder if needed.";

const rosterMatches = (email, transaction) => Member.unscoped().findAll({
  where: sequelize.where(fn("LOWER", fn("TRIM", col("email"))), email),
  attributes: ["id", "is_deleted", "status"], limit: 2, transaction,
});

function isUniqueActiveMatch(matches, memberId) {
  return matches.length === 1 && Number(matches[0].id) === Number(memberId)
    && !Number(matches[0].is_deleted) && matches[0].status === "Active";
}

async function setActivationToken(request, transaction) {
  const token = randomBytes(32).toString("hex");
  await request.update({
    token_hash: hashToken(token), expires_at: new Date(Date.now() + expiresAfter), last_requested_at: new Date(),
  }, { transaction });
  return token;
}

async function deliver(email, token) {
  try {
    const url = new URL("/activate-member", process.env.FRONTEND_URL || "http://localhost:3000");
    url.hash = new URLSearchParams({ token }).toString();
    await mailer.sendMemberActivation({ to: email, activationUrl: url.toString() });
    return true;
  } catch (err) {
    logger.warn({ type: err?.name }, "Member activation email delivery failed");
    // Only clear the link created by this attempt. Another request may already have replaced it.
    await Request.update({ token_hash: null, expires_at: null, last_requested_at: null }, {
      where: { email, token_hash: hashToken(token) },
    });
    return false;
  }
}

exports.requestActivation = async ({ email: rawEmail, name }) => {
  const email = normalizeEmail(rawEmail);
  const token = await sequelize.transaction(async (transaction) => {
    const [row] = await Request.findOrCreate({
      where: { email }, defaults: { requested_name: name, status: "pending_email" }, ...locked(transaction),
    });
    if (row.status === "completed" || row.status === "awaiting_review") return null;
    if (row.last_requested_at && Date.now() - new Date(row.last_requested_at).getTime() < cooldown) return null;
    if (await User.findOne({ where: { email, is_deleted: 0 }, attributes: ["id"], transaction })) return null;
    await row.update({
      requested_name: name,
      ...(row.status === "declined" && { status: "pending_email", email_verified_at: null, review_reason: null }),
    }, { transaction });
    return setActivationToken(row, transaction);
  });
  if (token) await deliver(email, token);
  return { message: requestMessage };
};

async function eligibleContact(contact, email, transaction) {
  if (!contact) return null;
  try {
    const member = await claimMemberLink(contact.member_id, transaction, { activeOnly: true });
    if (normalizeEmail(member.email) !== normalizeEmail(contact.roster_email_at_approval)) return null;
    if (contact.source === "roster" && !isUniqueActiveMatch(await rosterMatches(email, transaction), member.id)) return null;
    return member;
  } catch (err) {
    if (["MEMBER_LOGIN_EXISTS", "MEMBER_NOT_FOUND"].includes(err.code)) return null;
    throw err;
  }
}

exports.confirmActivation = async ({ token, new_password: password }) => {
  if (Buffer.byteLength(password, "utf8") > 72) throw AppError.badRequest("PASSWORD_TOO_LONG", "Use a password of at most 72 bytes.");
  const tokenHash = hashToken(token);
  const existing = await Request.findOne({ where: { token_hash: tokenHash }, attributes: ["id", "expires_at"] });
  const invalid = () => AppError.badRequest("ACTIVATION_LINK_EXPIRED", "This link has expired or was already used. Request a new activation link.");
  if (!existing || new Date(existing.expires_at) <= new Date()) throw invalid();
  const passwordHash = await bcrypt.hash(password, Number(process.env.BCRYPT_ROUNDS) || 10);

  return sequelize.transaction(async (transaction) => {
    const request = await Request.findOne({ where: { id: existing.id, token_hash: tokenHash }, ...locked(transaction) });
    if (!request?.expires_at || new Date(request.expires_at) <= new Date()) throw invalid();
    const email = request.email;
    const contact = await Contact.findOne({ where: { email }, ...locked(transaction) });
    const member = await eligibleContact(contact, email, transaction);
    const account = await User.findOne({ where: { email }, attributes: ["id", "is_deleted"], ...locked(transaction) });
    const verified = { token_hash: null, expires_at: null, email_verified_at: new Date() };
    if (!member || account) {
      await request.update({ ...verified, status: "awaiting_review" }, { transaction });
      return { status: "awaiting_review", message: "Email verified. A System Admin will review your membership before you can sign in." };
    }

    const role = await Role.findOne({ where: { role_name: "Member" }, transaction });
    if (!role) throw new Error("Member account role is unavailable");
    const user = await User.create({
      email, password_hash: passwordHash, member_id: member.id, role_id: role.id, is_active: 1, force_password_change: 0,
    }, { transaction });
    await request.update({ ...verified, status: "completed" }, { transaction });
    await AuditLog.create({
      user_id: user.id, action: "ACTIVATE_MEMBER_LOGIN", target_table: "users", target_id: user.id,
      new_values: { member_id: member.id, activation_request_id: request.id },
    }, { transaction });
    return { status: "completed", message: "Your member account is active. Sign in to open the Member Portal." };
  });
};

exports.getReview = async () => {
  const [requests, duplicateLinks] = await Promise.all([
    Request.findAll({
      where: { status: ["awaiting_review", "approved"] },
      attributes: ["id", "email", "requested_name", "status", "email_verified_at", "last_requested_at"],
      order: [["updatedAt", "DESC"]], limit: 100,
    }),
    User.findAll({
      where: { member_id: { [Op.ne]: null }, is_deleted: 0 },
      attributes: ["member_id", [fn("COUNT", col("id")), "account_count"]],
      group: ["member_id"], having: sequelize.where(fn("COUNT", col("id")), { [Op.gt]: 1 }), raw: true,
    }),
  ]);
  return { requests, duplicate_links: duplicateLinks };
};

async function approveContact(memberId, email, source, reason, actorId, transaction) {
  // Every route that creates or changes a member link first reserves the same member row.
  const member = await claimMemberLink(memberId, transaction, { activeOnly: true });
  if (await User.findOne({ where: { email }, attributes: ["id"], ...locked(transaction) })) {
    throw AppError.conflict("EMAIL_ALREADY_IN_USE", "This email belongs to an existing or archived account.");
  }
  const other = await Contact.findOne({ where: { email }, ...locked(transaction) });
  if (other && Number(other.member_id) !== Number(member.id)) {
    throw AppError.conflict("ACTIVATION_EMAIL_SHARED", "This email is approved for another member.");
  }
  const previous = await Contact.findByPk(member.id, locked(transaction));
  const values = { email, source, approved_by: actorId, roster_email_at_approval: normalizeEmail(member.email) || null };
  if (previous) await previous.update(values, { transaction });
  else await Contact.create({ member_id: member.id, ...values }, { transaction });
  await AuditLog.create({
    user_id: actorId, action: "APPROVE_MEMBER_ACTIVATION_CONTACT", target_table: "members", target_id: member.id,
    new_values: { source, reason },
  }, { transaction });
}

exports.reviewRequest = async (id, { member_id: memberId, reason, decision }, actorId) => {
  const result = await sequelize.transaction(async (transaction) => {
    const request = await Request.findByPk(id, locked(transaction));
    if (!request?.email_verified_at || !["awaiting_review", "approved"].includes(request.status)) {
      throw AppError.conflict("ACTIVATION_REVIEW_UNAVAILABLE", "This request is no longer available for review.");
    }
    if (decision === "decline") {
      await Contact.destroy({ where: { email: request.email }, transaction });
      await request.update({ status: "declined", review_reason: reason, token_hash: null, expires_at: null }, { transaction });
      await AuditLog.create({ user_id: actorId, action: "DECLINE_MEMBER_ACTIVATION", target_table: "member_activation_requests", target_id: request.id, new_values: { reason } }, { transaction });
      return { status: "declined" };
    }
    await approveContact(memberId, request.email, "review", reason, actorId, transaction);
    await request.update({ status: "approved", review_reason: reason }, { transaction });
    return { status: "approved", email: request.email, token: await setActivationToken(request, transaction) };
  });
  return result.token
    ? { status: result.status, email_sent: await deliver(result.email, result.token) }
    : result;
};

async function inspectInvitation(memberId, transaction) {
  const member = await Member.findByPk(memberId, {
    attributes: ["id", "first_name", "last_name", "email", "status"], transaction,
  });
  const name = [member?.first_name, member?.last_name].filter(Boolean).join(" ");
  const email = normalizeEmail(member?.email);
  const result = { member_id: memberId, name, email };
  if (!member || member.status !== "Active") return { ...result, eligible: false, reason: "Active member record required." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ...result, eligible: false, reason: "A valid roster email is required." };
  const [matches, account, linked, contact, request] = await Promise.all([
    rosterMatches(email, transaction),
    User.findOne({ where: { email }, attributes: ["id"], transaction }),
    User.findOne({ where: { member_id: memberId, is_deleted: 0 }, attributes: ["id"], transaction }),
    Contact.findByPk(memberId, { transaction }),
    Request.findOne({ where: { email }, attributes: ["status", "last_requested_at"], transaction }),
  ]);
  if (!isUniqueActiveMatch(matches, memberId)) return { ...result, eligible: false, reason: "Shared roster email requires review." };
  if (account || linked || request?.status === "completed") return { ...result, eligible: false, reason: "This member or email already has a login." };
  if ((contact && contact.email !== email) || request?.status === "awaiting_review" || request?.status === "declined") {
    return { ...result, eligible: false, reason: "Activation contact requires review." };
  }
  if (request?.last_requested_at && Date.now() - new Date(request.last_requested_at).getTime() < cooldown) {
    return { ...result, eligible: false, reason: "Activation link sent recently." };
  }
  return { ...result, eligible: true };
}

exports.previewInvitations = async (memberIds) => {
  const rows = [];
  for (const memberId of memberIds) rows.push(await inspectInvitation(memberId));
  return rows;
};

exports.sendInvitations = async (memberIds, actorId) => {
  const rows = [];
  for (const memberId of memberIds) {
    try {
      const result = await sequelize.transaction(async (transaction) => {
        const preview = await inspectInvitation(memberId, transaction);
        if (!preview.eligible) return preview;
        const [request] = await Request.findOrCreate({
          where: { email: preview.email }, defaults: { requested_name: preview.name, status: "approved" }, ...locked(transaction),
        });
        if (request.last_requested_at && Date.now() - new Date(request.last_requested_at).getTime() < cooldown) {
          return { ...preview, eligible: false, reason: "Activation link sent recently." };
        }
        await approveContact(memberId, preview.email, "roster", "Roster email approved for bulk activation invitation", actorId, transaction);
        await request.update({ status: "approved" }, { transaction });
        return { ...preview, token: await setActivationToken(request, transaction) };
      });
      const { token, ...row } = result;
      rows.push({ ...row, email_sent: token ? await deliver(row.email, token) : false });
    } catch (err) {
      logger.warn({ memberId, type: err?.name }, "Member invitation failed");
      rows.push({ member_id: memberId, eligible: false, email_sent: false, reason: err instanceof AppError ? err.message : "Could not send this invitation. Retry individually." });
    }
  }
  return rows;
};
