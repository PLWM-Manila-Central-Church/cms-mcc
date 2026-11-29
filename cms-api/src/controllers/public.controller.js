"use strict";

const { CellGroup, Event, EventCategory } = require("../models");
const { Op } = require("sequelize");
const { getPublicMedia } = require("../services/public-media.service");

// ── Public Stats (no auth — used by the public landing page) ─
exports.getPublicStats = async (req, res, next) => {
  try {
    const totalCellGroups = await CellGroup.count();

    const upcomingEvents = await Event.findAll({
      where: {
        start_date: { [Op.gte]: new Date() },
        status: "Upcoming",
        is_deleted: 0,
      },
      attributes: ["id", "title", "start_date", "end_date", "start_time", "location", "category_id", "description"],
      include: [
        {
          model: EventCategory,
          as: "category",
          attributes: ["id", "name"],
          required: false,
        },
      ],
      order: [["start_date", "ASC"]],
      limit: 12,
    });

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
