"use strict";

const { Op } = require("sequelize");

jest.mock("../src/models", () => ({
  CellGroup: { count: jest.fn(async () => 8) },
  Event: { findAll: jest.fn(async () => []) },
  EventCategory: {},
}));

const { Event } = require("../src/models");
const controller = require("../src/controllers/public.controller");

describe("public event visibility", () => {
  test("does not expose private drafts through the public landing page", async () => {
    const json = jest.fn();
    await controller.getPublicStats({}, { json }, jest.fn());

    expect(json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.objectContaining({ cellGroups: 8, upcomingEvents: [] }),
    }));
    const query = Event.findAll.mock.calls[0][0];
    expect(query.where.is_deleted).toBe(0);
    expect(query.where.status).toEqual({ [Op.in]: ["Upcoming", "Ongoing"] });
    expect(query.where.lifecycle_status[Op.in]).not.toContain("draft");
    expect(query.where[Op.or]).toHaveLength(2);
  });
});
