CREATE TABLE `virtual_ai_leases` (
	`session_id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `virtual_sessions`(`id`) ON UPDATE no action ON DELETE no action
);
