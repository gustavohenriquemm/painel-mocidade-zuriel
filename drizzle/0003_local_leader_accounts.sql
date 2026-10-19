CREATE TABLE `leader_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`password_hash` text NOT NULL,
	`password_salt` text NOT NULL,
	`display_name` text NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`ministry` text DEFAULT 'Liderança' NOT NULL,
	`bio` text DEFAULT '' NOT NULL,
	`access_role` text DEFAULT 'lider' NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `leader_accounts_username_unique` ON `leader_accounts` (`username`);
--> statement-breakpoint
INSERT INTO `leader_accounts` (`id`, `username`, `password_hash`, `password_salt`, `display_name`, `phone`, `ministry`, `bio`, `access_role`, `active`, `created_at`, `updated_at`) VALUES
('admin-zuriel', 'admin', '483a9599a28864fc4ef8f052f9435487e36b996063f248708552a3d95bc9c546', 'f4bbe69106730a58718c01804075e0f4', 'Administrador Zuriel', '', 'Liderança', '', 'administrador', true, 1, 1);
