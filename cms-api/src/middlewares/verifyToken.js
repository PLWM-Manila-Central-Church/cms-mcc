"use strict";

const jwt = require("jsonwebtoken");
const { User, Role, Member, MinistryRole, CellGroup, MinistryGroup, UserLeaderAssignment } = require("../models");
const { effectiveCellGroup } = require("../services/leaderAssignments.service");

module.exports = async (req, res, next) => {
  // Read token from cookie first, then fall back to Authorization header
  const token = req.cookies?.accessToken || (() => {
    const authHeader = req.headers["authorization"];
    return authHeader && authHeader.split(" ")[1];
  })();

  if (!token) return res.status(401).json({ message: "No token provided" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });

    let user;
    try {
      user = await User.findByPk(decoded.userId, {
      attributes: ["id", "email", "role_id", "member_id", "is_active", "is_deleted", "force_password_change", "leads_cell_group_id", "leads_group_id", "leads_ministry_id", "leadership_revision"],
      include: [
        { model: Role, as: "role", attributes: ["id", "role_name", "is_system"] },
        { model: Member, as: "member", attributes: ["id", "cell_group_id", "group_id"], required: false },
        { model: MinistryRole, as: "leadsMinistry", attributes: ["id", "name"], required: false },
        { model: CellGroup, as: "leadsCellGroup", attributes: ["id", "name"], required: false },
        { model: MinistryGroup, as: "leadsGroup", attributes: ["id", "name"], required: false },
      ],
      });
    } catch (databaseError) {
      return next(databaseError);
    }

    if (!user) return res.status(401).json({ message: "User not found" });
    if (Number(user.is_deleted) === 1) return res.status(401).json({ message: "Account deleted" });
    if (!user.is_active) return res.status(401).json({ message: "Account deactivated" });

    let leaderAssignments = [];
    if (["Leader", "Cell Group Leader"].includes(user.role.role_name)) {
      try {
        const rows = await UserLeaderAssignment.findAll({
          where: { user_id: user.id },
          attributes: ["id", "scope_type", "scope_id", "legacy_column", "assigned_by", "is_active", "version", "revoked_by", "revoked_at", "revocation_reason"],
          order: [["scope_type", "ASC"], ["scope_id", "ASC"], ["id", "ASC"]],
        });
        leaderAssignments = rows.map((row) => row.get({ plain: true }));
      } catch (databaseError) {
        return next(databaseError);
      }
    }

    const cellGroupId = effectiveCellGroup(user, leaderAssignments);

    // ── Force password change: block all endpoints except change-password and logout ──
    if (user.force_password_change === 1) {
      const requestPath = `${req.baseUrl}${req.path}`.split("?")[0];
      const allowedPaths = new Set([
        "/api/auth/change-password",
        "/api/auth/logout",
        "/api/auth/session",
      ]);
      const isAllowed = allowedPaths.has(requestPath);
      if (!isAllowed) {
        return res.status(403).json({
          success: false,
          message: "You must change your password before continuing",
          code: "FORCE_PASSWORD_CHANGE",
        });
      }
    }

    req.user = {
      userId:             user.id,
      userSessionId:      Number(decoded.userSessionId) || null,
      email:              user.email,
      roleId:             user.role_id,
      roleName:           user.role.role_name,
      isSystem:           user.role.is_system,
      memberId:           user.member_id || null,
      cellGroupId:        user.member?.cell_group_id || null,
      groupId:            user.member?.group_id || null,
      forcePasswordChange: user.force_password_change,
      leadsCellGroupId:   cellGroupId,
      leadsGroupId:       user.leads_group_id      || null,
      leadsMinistryId:    user.leads_ministry_id    || null,
      leadsCellGroupName: cellGroupId === Number(user.leadsCellGroup?.id) ? user.leadsCellGroup.name : null,
      leadsGroupName:     user.leadsGroup?.name     || null,
      leadsMinistryName:  user.leadsMinistry?.name  || null,
      leadershipRevision: Number(user.leadership_revision || 0),
      leaderAssignments,
      leaderAssignmentsLoaded: user.role.role_name === "Leader",
      leaderScopeKey: typeof req.headers["x-mcc-leader-scope"] === "string"
        ? req.headers["x-mcc-leader-scope"].slice(0, 80)
        : null,
    };

    // ── Set Sentry user context for error correlation ──────────
    try {
      const Sentry = require("@sentry/node");
      Sentry.setUser({
        id: user.id,
        email: user.email,
        role: user.role.role_name,
        memberId: user.member_id || undefined,
      });
    } catch (_) { /* Sentry not installed — skip */ }

    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
