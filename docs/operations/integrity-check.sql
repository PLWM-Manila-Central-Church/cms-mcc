-- Read-only checks. Run on the isolated restored instance, not the live cluster.
-- Each count is capped at 10,000 matching rows. Counts at the cap need review.
SELECT 'user_member' AS check_name, COUNT(*) AS issues FROM (SELECT u.id FROM church_cms.users u LEFT JOIN church_cms.members m ON m.id=u.member_id WHERE u.member_id IS NOT NULL AND m.id IS NULL LIMIT 10000) t;
SELECT 'user_role' AS check_name, COUNT(*) AS issues FROM (SELECT u.id FROM church_cms.users u LEFT JOIN church_cms.roles r ON r.id=u.role_id WHERE r.id IS NULL LIMIT 10000) t;
SELECT 'member_status' AS check_name, COUNT(*) AS issues FROM (SELECT id FROM church_cms.members WHERE status NOT IN ('Active','Inactive') OR status IS NULL LIMIT 10000) t;
SELECT 'history_member' AS check_name, COUNT(*) AS issues FROM (SELECT h.id FROM church_cms.member_status_history h LEFT JOIN church_cms.members m ON m.id=h.member_id WHERE m.id IS NULL LIMIT 10000) t;
SELECT 'attendance_member' AS check_name, COUNT(*) AS issues FROM (SELECT a.id FROM church_cms.attendances a LEFT JOIN church_cms.members m ON m.id=a.member_id WHERE m.id IS NULL LIMIT 10000) t;
SELECT 'attendance_service' AS check_name, COUNT(*) AS issues FROM (SELECT a.id FROM church_cms.attendances a LEFT JOIN church_cms.services s ON s.id=a.service_id WHERE s.id IS NULL LIMIT 10000) t;
SELECT 'registration_event' AS check_name, COUNT(*) AS issues FROM (SELECT r.id FROM church_cms.event_registrations r LEFT JOIN church_cms.events e ON e.id=r.event_id WHERE e.id IS NULL LIMIT 10000) t;
SELECT 'registration_member' AS check_name, COUNT(*) AS issues FROM (SELECT r.id FROM church_cms.event_registrations r LEFT JOIN church_cms.members m ON m.id=r.member_id WHERE m.id IS NULL LIMIT 10000) t;
SELECT 'reading_member' AS check_name, COUNT(*) AS issues FROM (SELECT r.id FROM church_cms.bible_reading_progress r LEFT JOIN church_cms.members m ON m.id=r.member_id WHERE m.id IS NULL LIMIT 10000) t;
SELECT 'inventory_quantity' AS check_name, COUNT(*) AS issues FROM (SELECT id FROM church_cms.inventory_items WHERE reserved_quantity > quantity LIMIT 10000) t;
SELECT 'expense_amount' AS check_name, COUNT(*) AS issues FROM (SELECT id FROM church_cms.expenses WHERE amount < 0 OR amount IS NULL LIMIT 10000) t;
SELECT 'assignment_member' AS check_name, COUNT(*) AS issues FROM (SELECT a.id FROM church_cms.ministry_assignments a LEFT JOIN church_cms.members m ON m.id=a.member_id WHERE m.id IS NULL LIMIT 10000) t;
