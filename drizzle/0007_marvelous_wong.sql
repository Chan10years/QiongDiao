CREATE TABLE `virtual_images` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`object_key` text NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `virtual_sessions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `virtual_requests` (
	`request_id` text PRIMARY KEY NOT NULL,
	`fingerprint` text NOT NULL,
	`owner` text NOT NULL,
	`expires_at` integer NOT NULL,
	`response_json` text
);
--> statement-breakpoint
CREATE TABLE `virtual_results` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`snapshot_json` text NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `virtual_sessions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `virtual_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`version` integer NOT NULL,
	`snapshot_json` text NOT NULL
);
