-- 001_seed_defaults.sql
USE three_two_one_os;

-- Sample habits
INSERT INTO habits (name, kind, active_from, active_until, reminder_time) VALUES
('Morning Deep Revision', 'permanent', '2026-01-01', NULL, '08:00:00'),
('Algorithmic Problem Solving (DPP)', 'permanent', '2026-01-01', NULL, '16:00:00'),
('System Architecture Review', 'occasional', '2026-01-01', NULL, '19:00:00')
ON DUPLICATE KEY UPDATE name=name;
