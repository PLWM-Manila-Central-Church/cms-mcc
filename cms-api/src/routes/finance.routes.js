"use strict";

const router    = require("express").Router();
const ctrl      = require("../controllers/finance.controller");
const upgradeSvc = require("../services/financeUpgrade.service");
const auth      = require("../middlewares/verifyToken");
const authorize = require("../middlewares/authorize");
const { leaderRoles } = require("../helpers/eventWorkspaceAccess.helper");

const authorizeFinance = (action) => (req, res, next) => {
  if (req.user.roleName === "Member" || leaderRoles.has(req.user.roleName)) {
    return res.status(403).json({ message: "This account does not have access to church-wide Finance." });
  }
  return authorize("finance", action)(req, res, next);
};
const validate  = require("../middlewares/validate");
const validateQuery = require("../middlewares/validateQuery");
const { receiptUpload, requireDurableUploadStorage } = require("../middlewares/upload-s3");

const {
  createRecordSchema, updateRecordSchema,
  createCategorySchema, updateCategorySchema,
  getRecordsQuerySchema, searchGivingMembersQuerySchema,
  createFundSchema, updateFundSchema,
  createAccountSchema, updateAccountSchema,
  createExpenseCategorySchema, updateExpenseCategorySchema,
  createExpenseSchema, updateExpenseSchema,
} = require("../validators/finance.validator");

// ── Financial Records (Income / Tithes / Offerings) ──────────
router.get("/my-giving",    auth, authorize("finance", "read"), ctrl.getMyGiving);
router.get("/members/search", auth, authorizeFinance("create"), validateQuery(searchGivingMembersQuerySchema), ctrl.searchGivingMembers);
router.get("/summary",      auth, authorizeFinance("read"), validateQuery(getRecordsQuerySchema), ctrl.getSummary);
router.get("/records",      auth, authorizeFinance("read"), validateQuery(getRecordsQuerySchema), ctrl.getAllRecords);
router.get("/records/:id",  auth, authorizeFinance("read"),   ctrl.getRecordById);
router.post("/records",     auth, authorizeFinance("create"), validate(createRecordSchema), ctrl.createRecord);
router.put("/records/:id",  auth, authorizeFinance("update"), validate(updateRecordSchema), ctrl.updateRecord);
router.patch("/records/:id/archive", auth, authorizeFinance("archive"), ctrl.archiveRecord);

// ── Financial Categories ─────────────────────────────────────
router.get("/categories",        auth, authorizeFinance("read"),   ctrl.getAllCategories);
router.get("/categories/:id",    auth, authorizeFinance("read"),   ctrl.getCategoryById);
router.post("/categories",       auth, authorizeFinance("create"), validate(createCategorySchema), ctrl.createCategory);
router.put("/categories/:id",    auth, authorizeFinance("update"), validate(updateCategorySchema), ctrl.updateCategory);

// Expense records are intentionally account-free. Legacy account links remain
// in stored history only and are not required for new categories or expenses.
router.get("/funds", auth, authorizeFinance("read"), ctrl.getAllFunds);
router.get("/funds/balances", auth, authorizeFinance("read"), async (req, res, next) => {
  try {
    const data = await upgradeSvc.listFundsWithBalances();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});
router.get("/funds/:id", auth, authorizeFinance("read"), ctrl.getFundById);
router.post("/funds", auth, authorizeFinance("create"), validate(createFundSchema), ctrl.createFund);
router.put("/funds/:id", auth, authorizeFinance("update"), validate(updateFundSchema), ctrl.updateFund);
router.patch("/funds/:id/archive", auth, authorizeFinance("archive"), ctrl.archiveFund);

router.get("/accounts", auth, authorizeFinance("read"), ctrl.getAllAccounts);
router.get("/accounts/balances", auth, authorizeFinance("read"), async (req, res, next) => {
  try {
    const data = await upgradeSvc.listAccountsWithBalances();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});
router.get("/accounts/:id", auth, authorizeFinance("read"), ctrl.getAccountById);
router.post("/accounts", auth, authorizeFinance("create"), validate(createAccountSchema), ctrl.createAccount);
router.put("/accounts/:id", auth, authorizeFinance("update"), validate(updateAccountSchema), ctrl.updateAccount);
router.patch("/accounts/:id/archive", auth, authorizeFinance("archive"), ctrl.archiveAccount);

router.get("/expense-categories", auth, authorizeFinance("read"), ctrl.getAllExpenseCategories);
router.get("/expense-categories/:id", auth, authorizeFinance("read"), ctrl.getExpenseCategoryById);
router.post("/expense-categories", auth, authorizeFinance("create"), validate(createExpenseCategorySchema), ctrl.createExpenseCategory);
router.put("/expense-categories/:id", auth, authorizeFinance("update"), validate(updateExpenseCategorySchema), ctrl.updateExpenseCategory);
router.patch("/expense-categories/:id/archive", auth, authorizeFinance("archive"), ctrl.archiveExpenseCategory);

router.get("/balance", auth, authorizeFinance("read"), validateQuery(getRecordsQuerySchema), ctrl.getBalance);
router.get("/expenses/summary", auth, authorizeFinance("read"), validateQuery(getRecordsQuerySchema), ctrl.getExpenseSummary);
router.get("/expenses/workflow", auth, authorizeFinance("read"), async (req, res, next) => {
  try {
    const data = await upgradeSvc.listWorkflowExpenses(req.query);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});
router.post("/expenses/workflow", auth, authorizeFinance("create"), async (req, res, next) => {
  try {
    const data = await upgradeSvc.createExpenseRequest(req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});
router.get("/expenses", auth, authorizeFinance("read"), validateQuery(getRecordsQuerySchema), ctrl.getAllExpenses);
router.get("/expenses/:id", auth, authorizeFinance("read"), ctrl.getExpenseById);
router.post("/expenses", auth, authorizeFinance("create"), validate(createExpenseSchema), ctrl.createExpense);
router.put("/expenses/:id", auth, authorizeFinance("update"), validate(updateExpenseSchema), ctrl.updateExpense);
router.patch("/expenses/:id/archive", auth, authorizeFinance("archive"), ctrl.archiveExpense);

// ── Payment Methods Endpoints ────────────────────────────────
router.get("/payment-methods", auth, authorizeFinance("read"), ctrl.getAllPaymentMethods);

// ── Attachments Endpoints ────────────────────────────────────
const authorizeAttachmentDownload = (req, res, next) => {
  if (req.user?.roleName === "Member" || (leaderRoles.has(req.user?.roleName) && req.user.memberId)) return next();
  return authorizeFinance("read")(req, res, next);
};

router.post("/attachments/upload", auth, authorizeFinance("create"), requireDurableUploadStorage, receiptUpload.single("file"), ctrl.uploadAttachment);
router.get("/attachments/:id/download", auth, authorizeAttachmentDownload, ctrl.downloadAttachment);
router.patch("/attachments/:id/archive", auth, authorizeFinance("archive"), ctrl.archiveAttachment);

// ── Phase 3 Finance Upgrade (Overview, Transfers, Approvals, Reports, Ledger) ──
router.get("/overview", auth, authorizeFinance("read"), async (req, res, next) => {
  try {
    const data = await upgradeSvc.getFinanceOverview(req.query);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

router.get("/transfers", auth, authorizeFinance("read"), async (req, res, next) => {
  try {
    const data = await upgradeSvc.listTransfers(req.query);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

router.post("/transfers", auth, authorizeFinance("create"), async (req, res, next) => {
  try {
    const data = await upgradeSvc.createTransfer(req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});

router.post("/transfers/:id/archive", auth, authorizeFinance("archive"), async (req, res, next) => {
  try {
    const data = await upgradeSvc.archiveTransfer(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

for (const action of ["submit", "approve", "reject", "mark-paid", "cancel"]) {
  const permAction = action === "submit" ? "create" : "update";
  router.post(`/expenses/:id/${action}`, auth, authorize("finance", permAction), async (req, res, next) => {
    try {
      const data = await upgradeSvc.transitionExpenseStatus(req.params.id, action, req.body, req.user);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  });
}

router.get("/reports/expenses", auth, authorizeFinance("read"), async (req, res, next) => {
  try {
    const data = await upgradeSvc.getExpenseReport(req.query);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

router.get("/reports/statement", auth, authorizeFinance("read"), async (req, res, next) => {
  try {
    const data = await upgradeSvc.getConsolidatedStatement(req.query);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

router.get("/ledger", auth, authorizeFinance("read"), async (req, res, next) => {
  try {
    const data = await upgradeSvc.getLedger(req.query);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// ── Root aliases (frontend compatibility) ────────────────────
router.get("/",    auth, authorizeFinance("read"),   ctrl.getAllRecords);
router.get("/:id", auth, authorizeFinance("read"),   ctrl.getRecordById);
router.post("/",   auth, authorizeFinance("create"), validate(createRecordSchema), ctrl.createRecord);
router.put("/:id", auth, authorizeFinance("update"), validate(updateRecordSchema), ctrl.updateRecord);

module.exports = router;
