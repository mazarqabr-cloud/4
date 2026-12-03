import { IsOptional, IsString, Matches, MaxLength, MinLength } from "class-validator";

export class RegisterDto {
  @IsString()
  @Matches(/^[A-Za-z0-9_.-]{3,32}$/, {
    message: "username must be 3-32 chars of A-Z a-z 0-9 _ . -",
  })
  username!: string;

  @IsString()
  @MinLength(10, { message: "password must be at least 10 characters" })
  @MaxLength(128)
  password!: string;

  @IsOptional()
  @IsString()
  @MaxLength(35)
  preferredLanguage?: string;
}
