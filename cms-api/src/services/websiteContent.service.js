"use strict";

const Joi = require("joi");
const WebsiteContent = require("../models/WebsiteContent.model");
const sequelize = require("../config/db");
const AppError = require("../helpers/AppError");
const auditLog = require("../helpers/auditLog.helper");
const defaults = require("../data/public-content.defaults.json");

const text = (max) => Joi.string().trim().max(max).required();
const optional = (max) => Joi.string().trim().max(max).allow("").default("");
const videoId = Joi.string().pattern(/^[A-Za-z0-9_-]{11}$/).required();
const schemas = {
  copy: text(4000),
  video: videoId,
  playlist: Joi.string().pattern(/^[A-Za-z0-9_-]{12,100}$/).required(),
  videos: Joi.array().max(60).items(Joi.object({
    id: videoId, title: text(160), verse: optional(120),
  })).unique("id").required(),
  topics: Joi.array().max(60).items(Joi.object({
    title: text(200), verse: optional(120), body: optional(4000),
  })).required(),
  gatherings: Joi.array().max(20).items(Joi.object({
    title: text(180), lang: text(120), time: text(120), pastor: optional(150), loc: optional(150),
  })).required(),
  beliefs: Joi.array().max(30).items(Joi.object({
    title: text(180),
    image: Joi.string().valid("/bible.webp", "/god.webp", "/jesus.webp", "/hs.webp", "/humans.webp",
      "/salvation.webp", "/church.webp", "/mk.png").default("/bible.webp"),
    body: text(4000),
  })).required(),
  directory: Joi.array().max(350).items(Joi.object({
    name: text(200), address: optional(300), phone: optional(80),
    url: Joi.string().uri({ scheme: ["https"] }).max(500).allow("").default(""),
  })).required(),
};

exports.validateSection = (key, value) => {
  const definition = Object.hasOwn(defaults, key) && defaults[key];
  if (!definition) throw AppError.notFound("WEBSITE_SECTION_NOT_FOUND", "Website section not found.");
  const result = schemas[definition.kind].validate(value);
  if (result.error) throw AppError.badRequest("WEBSITE_CONTENT_INVALID", result.error.message);
  return result.value;
};

exports.getPublishedContent = async () => {
  const rows = await WebsiteContent.findAll({ attributes: ["section_key", "published"] });
  const overrides = new Map(rows.map((row) => [row.section_key, row.published]));
  return Object.fromEntries(Object.entries(defaults).map(([key, { value }]) => [
    key, overrides.get(key) ?? value,
  ]));
};

exports.listSections = async () => {
  const rows = await WebsiteContent.findAll();
  const byKey = new Map(rows.map((row) => [row.section_key, row]));
  return Object.entries(defaults).map(([key, { value, ...metadata }]) => {
    const current = byKey.get(key);
    return {
      key, ...metadata, revision: current?.revision ?? 0,
      draft: current?.draft ?? value, published: current?.published ?? value,
      published_at: current?.published_at ?? null,
    };
  });
};

exports.updateSection = async (key, { value, revision, publish }, userId) => {
  const content = exports.validateSection(key, value);
  if (!Number.isInteger(revision) || revision < 0 || typeof publish !== "boolean") {
    throw AppError.badRequest("WEBSITE_CONTENT_INVALID", "A revision number and publish choice are required.");
  }
  try {
    return await sequelize.transaction(async (transaction) => {
      const current = await WebsiteContent.findOne({
        where: { section_key: key }, transaction, lock: transaction.LOCK.UPDATE,
      });
      if ((current?.revision ?? 0) !== revision) {
        throw AppError.conflict("WEBSITE_CONTENT_CHANGED", "Someone edited this section. Reload it before saving.");
      }
      const changes = {
        draft: content, revision: revision + 1, updated_by: userId,
        ...(publish ? { published: content, published_at: new Date() } : {}),
      };
      const section = current
        ? await current.update(changes, { transaction })
        : await WebsiteContent.create({ section_key: key, ...changes }, { transaction });
      await auditLog.log({
        userId, action: publish ? "PUBLISH_WEBSITE_CONTENT" : "SAVE_WEBSITE_DRAFT",
        targetTable: "website_content", targetId: section.id, newValues: { key, revision: section.revision },
      }, { transaction });
      return {
        key, revision: section.revision, draft: section.draft,
        published: section.published ?? defaults[key].value, published_at: section.published_at,
      };
    });
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      throw AppError.conflict("WEBSITE_CONTENT_CHANGED", "Someone edited this section. Reload it before saving.");
    }
    throw error;
  }
};
