CREATE TABLE `leader_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`email` text NOT NULL,
	`display_name` text NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`ministry` text DEFAULT 'Liderança' NOT NULL,
	`bio` text DEFAULT '' NOT NULL,
	`access_role` text DEFAULT 'lider' NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT `leader_profiles_user_id_unique` UNIQUE(`user_id`),
	CONSTRAINT `leader_profiles_email_unique` UNIQUE(`email`)
);
