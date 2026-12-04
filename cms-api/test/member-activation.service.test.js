"use strict";

const { createHash } = require("node:crypto");

jest.mock("bcrypt", () => ({ hash: jest.fn(async () => "password-hash") }));
jest.mock("../src/config/db", () => ({
  transaction: jest.fn(async (work) => work({ LOCK: { UPDATE: "UPDATE" } })),
  where: jest.fn(),
}));
jest.mock("../src/models", () => ({
  User: { findOne: jest.fn(), create: jest.fn(), findAll: jest.fn() },
  Role: { findOne: jest.fn() }, AuditLog: { create: jest.fn() },
  Member: { unscoped: jest.fn() },
}));
jest.mock("../src/models/MemberActivation.model", () => ({
  MemberActivationContact: { findOne: jest.fn(), findByPk: jest.fn(), create: jest.fn() },
  MemberActivationRequest: { findOne: jest.fn(), findOrCreate: jest.fn(), update: jest.fn() },
}));
jest.mock("../src/utils/mailer", () => ({ sendMemberActivation: jest.fn() }));
jest.mock("../src/helpers/resolveAccountMember", () => ({ claimMemberLink: jest.fn() }));

const { Member, User, Role, AuditLog } = require("../src/models");
const { MemberActivationContact: Contact, MemberActivationRequest: Request } = require("../src/models/MemberActivation.model");
const { claimMemberLink } = require("../src/helpers/resolveAccountMember");
const mailer = require("../src/utils/mailer");
const service = require("../src/services/memberActivation.service");
const email = "member@example.com";
const token = "a".repeat(64);
const digest = createHash("sha256").update(token).digest("hex");

describe("member account activation", () => {
  let application;
  beforeEach(() => {
    jest.resetAllMocks();
    require("../src/config/db").transaction.mockImplementation(async (work) => work({ LOCK: { UPDATE: "UPDATE" } }));
    application = { id: 5, email, status: "pending_email", expires_at: new Date(Date.now() + 60_000), update: jest.fn() };
    Request.findOne.mockResolvedValue(application);
    Request.findOrCreate.mockResolvedValue([application, true]);
    Contact.findOne.mockResolvedValue({ member_id: 42, source: "roster", roster_email_at_approval: email });
    Member.unscoped.mockReturnValue({ findAll: jest.fn(async () => [{ id: 42, is_deleted: 0, status: "Active" }]) });
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue({ id: 17 });
    Role.findOne.mockResolvedValue({ id: 3 });
    claimMemberLink.mockResolvedValue({ id: 42, email });
  });

  test("emails an opaque link, storing only its digest and expiry", async () => {
    await service.requestActivation({ email: " Member@Example.com ", name: "Church Member" });
    const [[message]] = mailer.sendMemberActivation.mock.calls;
    const url = new URL(message.activationUrl);
    const raw = new URLSearchParams(url.hash.slice(1)).get("token");
    expect(message.to).toBe(email);
    expect(url.pathname).toBe("/activate-member");
    expect(url.search).toBe("");
    expect(application.update).toHaveBeenLastCalledWith(expect.objectContaining({
      token_hash: createHash("sha256").update(raw).digest("hex"), expires_at: expect.any(Date),
    }), expect.any(Object));
  });

  test("activates the existing member without changing the profile", async () => {
    await expect(service.confirmActivation({ token, new_password: "Password9" })).resolves.toMatchObject({ status: "completed" });
    expect(Request.findOne).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 5, token_hash: digest }, lock: "UPDATE" }));
    expect(claimMemberLink).toHaveBeenCalledWith(42, expect.any(Object), { activeOnly: true });
    expect(User.create).toHaveBeenCalledWith(expect.objectContaining({ member_id: 42, role_id: 3, is_active: 1, force_password_change: 0 }), expect.any(Object));
    expect(application.update).toHaveBeenCalledWith(expect.objectContaining({ status: "completed", token_hash: null }), expect.any(Object));
    expect(AuditLog.create).toHaveBeenCalledTimes(1);
  });

  test.each(["missing", "changed", "ambiguous"])("sends a %s contact match to staff review after email verification", async (scenario) => {
    if (scenario === "missing") Contact.findOne.mockResolvedValue(null);
    if (scenario === "changed") claimMemberLink.mockResolvedValue({ id: 42, email: "changed@example.com" });
    if (scenario === "ambiguous") Member.unscoped.mockReturnValue({ findAll: jest.fn(async () => [{ id: 42 }, { id: 43 }]) });
    await expect(service.confirmActivation({ token, new_password: "Password9" })).resolves.toMatchObject({ status: "awaiting_review" });
    expect(User.create).not.toHaveBeenCalled();
    expect(application.update).toHaveBeenCalledWith(expect.objectContaining({ email_verified_at: expect.any(Date), token_hash: null }), expect.any(Object));
  });

  test("rejects an expired token and a token consumed before its locked lookup", async () => {
    Request.findOne.mockResolvedValueOnce({ expires_at: new Date(0) });
    await expect(service.confirmActivation({ token, new_password: "Password9" })).rejects.toMatchObject({ code: "ACTIVATION_LINK_EXPIRED" });
    Request.findOne.mockResolvedValueOnce(application).mockResolvedValueOnce(null);
    await expect(service.confirmActivation({ token, new_password: "Password9" })).rejects.toMatchObject({ code: "ACTIVATION_LINK_EXPIRED" });
    expect(User.create).not.toHaveBeenCalled();
  });
});
