import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

export type UserStatus =
  | "active"
  | "suspended"
  | "banned"
  | "pending_deletion"
  | "deleted";

export type UserRole = "user" | "admin";

@Entity("user")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 32, nullable: true })
  username!: string | null;

  @Column({ name: "username_normalized", type: "varchar", length: 32, nullable: true })
  usernameNormalized!: string | null;

  @Column({ name: "display_name", type: "varchar", length: 64, nullable: true })
  displayName!: string | null;

  @Column({ name: "avatar_key", type: "varchar", length: 255, nullable: true })
  avatarKey!: string | null;

  @Column({ name: "preferred_language", type: "varchar", length: 35, default: "en" })
  preferredLanguage!: string;

  @Column({ type: "varchar", length: 16, default: "user" })
  role!: UserRole;

  @Column({ type: "varchar", length: 16, default: "active" })
  status!: UserStatus;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;

  @Column({ name: "pending_deletion_at", type: "timestamptz", nullable: true })
  pendingDeletionAt!: Date | null;

  @Column({ name: "deleted_at", type: "timestamptz", nullable: true })
  deletedAt!: Date | null;
}
