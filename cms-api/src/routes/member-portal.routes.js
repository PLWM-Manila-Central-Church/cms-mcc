"use strict";

const router = require("express").Router();
const ctrl   = require("../controllers/member-portal.controller");
const engSvc = require("../services/ministryEngagement.service");
const auth   = require("../middlewares/verifyToken");
const { profileUpload, readingProofUpload, requireDurableUploadStorage } = require("../middlewares/upload-s3");
const validate = require("../middlewares/validate");
const { updateProfileSchema, getMyFinanceQuerySchema, submitServiceResponseSchema, registerForEventSchema, updateEventReservationSchema, changePasswordSchema, respondToInviteSchema } = require("../validators/member-portal.validator");
const validateQuery = require("../middlewares/validateQuery");

router.get   ("/profile",                                    auth, ctrl.getMyProfile);
router.put   ("/profile",                                    auth, validate(updateProfileSchema), ctrl.updateMyProfile);
router.post  ("/profile/photo",                              auth, requireDurableUploadStorage, profileUpload.single("photo"), ctrl.uploadProfilePhoto);

router.get   ("/attendance",                                 auth, ctrl.getMyAttendance);
router.get   ("/finance",                                    auth, validateQuery(getMyFinanceQuerySchema), ctrl.getMyFinance);

router.get   ("/events",                                     auth, ctrl.getMyEvents);
router.post  ("/events/:eventId/register",                   auth, validate(registerForEventSchema), ctrl.registerForEvent);
router.patch ("/events/:eventId/reservation",                auth, validate(updateEventReservationSchema), ctrl.updateEventReservation);
router.post("/events/:eventId/register/cancel",               auth, ctrl.cancelEventRegistration);

router.get   ("/services",                                   auth, ctrl.getUpcomingServices);
router.get   ("/services/:serviceId",                        auth, ctrl.getServiceDetails);
router.post  ("/services/:serviceId/respond",                auth, validate(submitServiceResponseSchema), ctrl.submitServiceResponse);

router.post  ("/change-password",                            auth, validate(changePasswordSchema), ctrl.changeMyPassword);

router.get   ("/ministry-assignments",                       auth, ctrl.getMyAssignments);
router.post  ("/ministry-assignments/:assignmentId/confirm", auth, ctrl.confirmMinistryAssignment);

router.get   ("/ministry-invites",                           auth, ctrl.getMyMinistryInvites);

router.get   ("/schedule",                                   auth, ctrl.getMySchedule);
router.get   ("/bible-reading",                              auth, ctrl.getMyBibleReading);
router.put   ("/bible-reading/:date",                         auth, ctrl.setMyBibleReading);
router.post  ("/bible-reading/:date",                         auth, ctrl.toggleMyBibleReading);
router.post  ("/bible-reading/proofs/:year",                   auth, requireDurableUploadStorage, (req, res, next) => {
  readingProofUpload.single("evidence")(req, res, (error) => {
    if (error) return res.status(400).json({ message: "Choose one supported image or PDF up to 10 MB." });
    return next();
  });
}, ctrl.submitMyReadingProof);
router.get   ("/bible-reading/proofs/:id/file",                auth, ctrl.downloadMyReadingProof);
router.get   ("/memory-verse",                               auth, ctrl.getMyMemoryVerse);

// ── Phase 5: Calm Member Engagement (RSVP, Announcements, Leader Messages, Prayer Requests)
router.get   ("/engagement",                                 auth, async (req, res, next) => {
  try {
    const data = await engSvc.getPortalEngagement(req.user);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});
router.post  ("/activities/:activityId/rsvp",                auth, async (req, res, next) => {
  try {
    const data = await engSvc.submitPortalRsvp(req.params.activityId, req.body, req.user);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});
router.post  ("/messages",                                   auth, async (req, res, next) => {
  try {
    const data = await engSvc.sendMessage({ ...req.body, member_id: req.user.memberId, direction: "member_to_leader" }, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});
router.post  ("/feedback",                                   auth, async (req, res, next) => {
  try {
    const data = await engSvc.submitPortalFeedback(req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});

module.exports = router;
