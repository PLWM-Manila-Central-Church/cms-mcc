-- Run on the isolated MCC restore. Compare with the snapshot's release record.
-- Account linkage covers at most the first 10,000 linked accounts.
SELECT (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='church_cms') AS tables_found,
  (SELECT COUNT(DISTINCT name) FROM church_cms.SequelizeMeta) AS migrations,
  (SELECT COUNT(*) FROM church_cms.SequelizeMeta WHERE name IN ('20261001000001-align-inventory-request-schema.js','20261001000002-align-member-status-history-enum.js')) AS historical,
  (SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema='church_cms' AND table_name='inventory_requests' AND index_name='idx_ir_requester_status' AND ((seq_in_index=1 AND column_name='requested_by') OR (seq_in_index=2 AND column_name='status'))) AS index_parts,
  (SELECT COUNT(*) FROM (SELECT member_id FROM church_cms.users WHERE member_id IS NOT NULL ORDER BY id LIMIT 10000) u LEFT JOIN church_cms.members m ON m.id=u.member_id WHERE m.id IS NULL) AS orphan_links;
