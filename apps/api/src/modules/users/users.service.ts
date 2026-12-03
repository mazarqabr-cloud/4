import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, Repository } from "typeorm";
import { User } from "./entities/user.entity";
import { UserCredential } from "./entities/user-credential.entity";
import { PasswordService } from "../../common/password.service";

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(UserCredential)
    private readonly credentials: Repository<UserCredential>,
    private readonly passwords: PasswordService,
    private readonly dataSource: DataSource,
  ) {}

  findById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  findByUsername(username: string): Promise<User | null> {
    return this.users.findOne({
      where: { usernameNormalized: normalizeUsername(username) },
    });
  }

  async getProfile(id: string) {
    const user = await this.findById(id);
    if (!user || user.deletedAt) throw new NotFoundException("user_not_found");
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      preferredLanguage: user.preferredLanguage,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
    };
  }

  async createWithPassword(
    username: string,
    password: string,
    preferredLanguage = "en",
  ): Promise<User> {
    const normalized = normalizeUsername(username);
    const existing = await this.users.findOne({
      where: { usernameNormalized: normalized },
    });
    if (existing) throw new ConflictException("username_taken");

    const passwordHash = await this.passwords.hash(password);

    return this.dataSource.transaction(async (manager) => {
      const user = manager.create(User, {
        username,
        usernameNormalized: normalized,
        displayName: username,
        preferredLanguage,
        role: "user" as const,
        status: "active" as const,
      });
      const saved = await manager.save(User, user);

      await manager.save(
        UserCredential,
        manager.create(UserCredential, {
          userId: saved.id,
          type: "password" as const,
          passwordHash,
        }),
      );

      return saved;
    });
  }

  async verifyPassword(user: User, password: string): Promise<boolean> {
    const credential = await this.credentials.findOne({
      where: { userId: user.id, type: "password" },
    });
    if (!credential) return false;
    return this.passwords.verify(password, credential.passwordHash);
  }
}
