"use strict";

const { CellGroup, Event, EventCategory } = require("../models");
const { Op } = require("sequelize");
const { getPublicMedia } = require("../services/public-media.service");
const { publishedEventWhere, eventTiming } = require("../helpers/eventVisibility.helper");
const dateOnlyInTimezone = require("../helpers/dateOnlyInTimezone");

// ── Public Stats (no auth — used by the public landing page) ─
exports.getPublicStats = async (req, res, next) => {
  try {
    const totalCellGroups = await CellGroup.count();
    const now = new Date();
    const today = dateOnlyInTimezone(now);

    const eventRows = await Event.findAll({
      where: {
        ...publishedEventWhere,
        is_deleted: 0,
        status: { [Op.in]: ["Upcoming", "Ongoing"] },
        [Op.or]: [
          { start_date: { [Op.gte]: today } },
          { end_date: { [Op.gte]: today } },
        ],
      },
      attributes: ["id", "title", "start_date", "end_date", "start_time", "end_time", "status", "location", "category_id", "description"],
      include: [
        {
          model: EventCategory,
          as: "category",
          attributes: ["id", "name"],
          required: false,
        },
      ],
      order: [["start_date", "ASC"]],
      limit: 32,
    });
    const upcomingEvents = eventRows.map((event) => ({ ...(event.toJSON?.() || event), timing: eventTiming(event, now) }))
      .filter(({ timing }) => timing === "current" || timing === "upcoming").slice(0, 12);

    res.json({
      success: true,
      data: {
        cellGroups: totalCellGroups,
        upcomingEvents,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getPublicMedia = async (req, res, next) => {
  try {
    const data = await getPublicMedia();
    res.set("Cache-Control", "no-store").json({ success: true, data });
  } catch (err) {
    next(err);
  }
};
